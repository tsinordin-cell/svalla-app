/**
 * Ritar Svallas baskarta (OpenFreeMaps vektorrutor, samma källa och samma
 * lager som public/kartstil/svalla.json) på en vanlig canvas, utan WebGL.
 * Bara för förslagssidan /designforslag/utforska-lyft (2026-12-16): testwebbläsaren
 * saknar WebGL, så MapLibre kan inte rita där. Färgerna per förslag står i
 * paletterna. Ingen panorering, en fast vy.
 */

export type Palett = {
  land: string
  vatten: string
  kust: string
  kustBredd: number
  park: string
  skog: string
  bebyggelse: string
  vag: string
  batled: string
  reservat: string
  vattenText: string
  ortText: string
  halo: string
  font: string
  vattenFontStil: string
  ortVersaler: boolean
  ortKursiv: boolean
}

/** I dag: värdena ur public/kartstil/svalla.json. */
export const PALETT_IDAG: Palett = {
  land: '#f4efe6', vatten: '#aad3df', kust: '#6fa6bd', kustBredd: 0.8, park: '#dce8d0', skog: '#d3e2c4',
  bebyggelse: 'rgba(239,232,220,0.6)', vag: 'rgba(255,255,255,0.9)', batled: 'rgba(74,127,168,0.75)', reservat: 'rgba(95,143,76,0.8)',
  vattenText: '#2f6680', ortText: '#24404f', halo: 'rgba(244,239,230,0.92)', font: '"Noto Sans", Inter, system-ui, sans-serif',
  vattenFontStil: 'italic', ortVersaler: true, ortKursiv: true,
}

export type Vy = { lat: number; lng: number; zoom: number; w: number; h: number }

// ── Projektion (MapLibre: 512 px rutor) ─────────────────────────────────
export function varldPx(lat: number, lng: number, zoom: number): [number, number] {
  const W = 512 * Math.pow(2, zoom)
  const x = ((lng + 180) / 360) * W
  const s = Math.sin((lat * Math.PI) / 180)
  const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * W
  return [x, y]
}

export function tillSkarm(vy: Vy, lat: number, lng: number): [number, number] {
  const [cx, cy] = varldPx(vy.lat, vy.lng, vy.zoom)
  const [x, y] = varldPx(lat, lng, vy.zoom)
  return [x - cx + vy.w / 2, y - cy + vy.h / 2]
}

// ── Minimal läsare för Mapbox Vector Tiles (protobuf) ───────────────────
type Varde = string | number | boolean
type Feature = { typ: number; taggar: Record<string, Varde>; geometri: number[] }
type Lager = { namn: string; extent: number; features: Feature[] }

class Lasare {
  pos = 0
  buf: Uint8Array
  constructor(buf: Uint8Array) { this.buf = buf }
  get slut(): boolean { return this.pos >= this.buf.length }
  varint(): number {
    let resultat = 0
    let mult = 1
    for (;;) {
      const b = this.buf[this.pos++] ?? 0
      resultat += (b & 0x7f) * mult
      if (b < 0x80 || this.pos >= this.buf.length) return resultat
      mult *= 128
    }
  }
  bytes(): Uint8Array {
    const n = this.varint()
    const ut = this.buf.subarray(this.pos, this.pos + n)
    this.pos += n
    return ut
  }
  hoppa(typ: number): void {
    if (typ === 0) this.varint()
    else if (typ === 1) this.pos += 8
    else if (typ === 2) this.pos += this.varint()
    else if (typ === 5) this.pos += 4
    else this.pos = this.buf.length
  }
}

const avkodare = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null
const textAv = (b: Uint8Array): string => (avkodare ? avkodare.decode(b) : '')

function packade(b: Uint8Array): number[] {
  const l = new Lasare(b)
  const ut: number[] = []
  while (!l.slut) ut.push(l.varint())
  return ut
}

function lasVarde(b: Uint8Array): Varde {
  const l = new Lasare(b)
  let v: Varde = ''
  while (!l.slut) {
    const tag = l.varint()
    const falt = tag >> 3
    const typ = tag & 7
    if (falt === 1) v = textAv(l.bytes())
    else if (falt === 2) { v = new DataView(b.buffer, b.byteOffset + l.pos, 4).getFloat32(0, true); l.pos += 4 }
    else if (falt === 3) { v = new DataView(b.buffer, b.byteOffset + l.pos, 8).getFloat64(0, true); l.pos += 8 }
    else if (falt === 4 || falt === 5) v = l.varint()
    else if (falt === 6) { const n = l.varint(); v = n % 2 === 1 ? -(n + 1) / 2 : n / 2 }
    else if (falt === 7) v = l.varint() === 1
    else l.hoppa(typ)
  }
  return v
}

function lasLager(b: Uint8Array): Lager {
  const l = new Lasare(b)
  let namn = ''
  let extent = 4096
  const nycklar: string[] = []
  const varden: Varde[] = []
  const raa: Array<{ typ: number; taggar: number[]; geometri: number[] }> = []
  while (!l.slut) {
    const tag = l.varint()
    const falt = tag >> 3
    const typ = tag & 7
    if (falt === 1) namn = textAv(l.bytes())
    else if (falt === 2) {
      const f = new Lasare(l.bytes())
      let ft = 0
      let taggar: number[] = []
      let geometri: number[] = []
      while (!f.slut) {
        const t2 = f.varint()
        const f2 = t2 >> 3
        if (f2 === 2) taggar = packade(f.bytes())
        else if (f2 === 3) ft = f.varint()
        else if (f2 === 4) geometri = packade(f.bytes())
        else f.hoppa(t2 & 7)
      }
      raa.push({ typ: ft, taggar, geometri })
    } else if (falt === 3) nycklar.push(textAv(l.bytes()))
    else if (falt === 4) varden.push(lasVarde(l.bytes()))
    else if (falt === 5) extent = l.varint()
    else l.hoppa(typ)
  }
  const features: Feature[] = raa.map(r => {
    const taggar: Record<string, Varde> = {}
    for (let i = 0; i + 1 < r.taggar.length; i += 2) {
      const k = nycklar[r.taggar[i] ?? 0]
      const v = varden[r.taggar[i + 1] ?? 0]
      if (k !== undefined && v !== undefined) taggar[k] = v
    }
    return { typ: r.typ, taggar, geometri: r.geometri }
  })
  return { namn, extent, features }
}

function lasRuta(buf: ArrayBuffer): Map<string, Lager> {
  const l = new Lasare(new Uint8Array(buf))
  const ut = new Map<string, Lager>()
  while (!l.slut) {
    const tag = l.varint()
    if (tag >> 3 === 3) {
      const lager = lasLager(l.bytes())
      ut.set(lager.namn, lager)
    } else l.hoppa(tag & 7)
  }
  return ut
}

/** Geometrin som ringar eller linjer i rutans egna koordinater. */
function delar(g: number[]): Array<Array<[number, number]>> {
  const ut: Array<Array<[number, number]>> = []
  let x = 0
  let y = 0
  let nu: Array<[number, number]> | null = null
  let i = 0
  while (i < g.length) {
    const cmd = g[i++] ?? 0
    const id = cmd & 7
    const antal = cmd >> 3
    if (id === 7) continue
    for (let k = 0; k < antal; k++) {
      const dx = g[i++] ?? 0
      const dy = g[i++] ?? 0
      x += (dx >> 1) ^ -(dx & 1)
      y += (dy >> 1) ^ -(dy & 1)
      if (id === 1) { nu = [[x, y]]; ut.push(nu) } else if (nu) nu.push([x, y])
    }
  }
  return ut
}

// ── Hämtning ─────────────────────────────────────────────────────────────
let rutmall: Promise<string> | null = null
function hamtaRutmall(): Promise<string> {
  if (!rutmall) {
    rutmall = fetch('https://tiles.openfreemap.org/backup_planet')
      .then(r => r.json() as Promise<{ tiles?: string[] }>)
      .then(j => j.tiles?.[0] ?? '')
  }
  return rutmall
}

const rutCache = new Map<string, Promise<Map<string, Lager> | null>>()
function hamtaRuta(z: number, x: number, y: number): Promise<Map<string, Lager> | null> {
  const nyckel = `${z}/${x}/${y}`
  let p = rutCache.get(nyckel)
  if (!p) {
    p = hamtaRutmall()
      .then(mall => fetch(mall.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y))))
      .then(r => (r.ok ? r.arrayBuffer() : null))
      .then(b => (b ? lasRuta(b) : null))
      .catch(() => null)
    rutCache.set(nyckel, p)
  }
  return p
}

const namnPa = (t: Record<string, Varde>): string => String(t['name:sv'] ?? t['name:latin'] ?? t['name'] ?? '')

// ── Ritning ──────────────────────────────────────────────────────────────
export async function ritaKarta(canvas: HTMLCanvasElement, vy: Vy, p: Palett): Promise<void> {
  const dpr = Math.min(window.devicePixelRatio || 1, 3)
  const tz = Math.max(0, Math.min(14, Math.floor(vy.zoom)))
  const S = 512 * Math.pow(2, vy.zoom - tz)
  const [cx, cy] = varldPx(vy.lat, vy.lng, vy.zoom)
  const vx0 = cx - vy.w / 2
  const vy0 = cy - vy.h / 2
  const x0 = Math.floor(vx0 / S)
  const x1 = Math.floor((vx0 + vy.w) / S)
  const y0 = Math.floor(vy0 / S)
  const y1 = Math.floor((vy0 + vy.h) / S)
  const bredd = x1 - x0 + 1

  const rutor: Array<{ x: number; y: number; data: Map<string, Lager> | null }> = []
  await Promise.all(
    Array.from({ length: bredd * (y1 - y0 + 1) }, (_, i) => {
      const x = x0 + (i % bredd)
      const y = y0 + Math.floor(i / bredd)
      return hamtaRuta(tz, x, y).then(data => { rutor.push({ x, y, data }) })
    }),
  )

  canvas.width = Math.round(vy.w * dpr)
  canvas.height = Math.round(vy.h * dpr)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = p.land
  ctx.fillRect(0, 0, vy.w, vy.h)

  const lin = (a: number, b: number, za: number, zb: number) => a + (b - a) * Math.max(0, Math.min(1, (vy.zoom - za) / (zb - za)))
  type Etikett = { text: string; x: number; y: number; typ: 'vatten' | 'ort'; rang: number }
  const etiketter: Etikett[] = []

  for (const r of rutor) {
    const data = r.data
    if (!data) continue
    const ox = r.x * S - vx0
    const oy = r.y * S - vy0
    ctx.save()
    ctx.beginPath()
    ctx.rect(ox, oy, S, S)
    ctx.clip()
    const bana = (lager: string, filter: (f: Feature) => boolean, sluten: boolean): Path2D => {
      const L = data.get(lager)
      const path = new Path2D()
      if (!L) return path
      const k = S / L.extent
      for (const f of L.features) {
        if (!filter(f)) continue
        for (const ring of delar(f.geometri)) {
          ring.forEach(([gx, gy], i) => {
            const px = ox + gx * k
            const py = oy + gy * k
            if (i === 0) path.moveTo(px, py)
            else path.lineTo(px, py)
          })
          if (sluten) path.closePath()
        }
      }
      return path
    }
    const yta = (f: Feature) => f.typ === 3
    const linje = (f: Feature) => f.typ === 2

    const parker = bana('park', yta, true)
    ctx.fillStyle = p.park
    ctx.fill(parker)
    const vatten = bana('water', f => yta(f) && f.taggar['brunnel'] !== 'tunnel', true)
    ctx.fillStyle = p.vatten
    ctx.fill(vatten)
    ctx.strokeStyle = p.kust
    ctx.lineWidth = p.kustBredd
    ctx.stroke(vatten)
    if (vy.zoom >= 9) {
      ctx.fillStyle = p.bebyggelse
      ctx.fill(bana('landuse', f => yta(f) && f.taggar['class'] === 'residential', true))
    }
    if (vy.zoom >= 10) {
      ctx.globalAlpha = lin(0, 1, 8, 12)
      ctx.fillStyle = p.skog
      ctx.fill(bana('landcover', f => yta(f) && f.taggar['class'] === 'wood', true))
      ctx.globalAlpha = 1
    }
    ctx.strokeStyle = p.vatten
    ctx.lineWidth = 1
    ctx.stroke(bana('waterway', linje, false))
    ctx.strokeStyle = p.vag
    ctx.lineWidth = 1.2
    ctx.stroke(bana('transportation', f => linje(f) && ['minor', 'service', 'track'].includes(String(f.taggar['class'])), false))
    if (vy.zoom >= 11) {
      ctx.lineWidth = 2
      ctx.stroke(bana('transportation', f => linje(f) && ['primary', 'secondary', 'tertiary', 'trunk'].includes(String(f.taggar['class'])), false))
    }
    if (vy.zoom >= 9) {
      ctx.setLineDash([3.6, 2.4])
      ctx.strokeStyle = p.reservat
      ctx.lineWidth = lin(0.8, 1.6, 9, 13)
      ctx.stroke(parker)
    }
    ctx.setLineDash([4.8, 3.6])
    ctx.strokeStyle = p.batled
    ctx.lineWidth = lin(0.8, 1.6, 8, 13)
    ctx.stroke(bana('transportation', f => linje(f) && f.taggar['class'] === 'ferry', false))
    ctx.setLineDash([])
    ctx.restore()

    // Etiketter samlas och ritas sist, med enkel krockkontroll.
    const samla = (lager: string, typ: 'vatten' | 'ort') => {
      const L = data.get(lager)
      if (!L) return
      const k = S / L.extent
      for (const f of L.features) {
        const text = namnPa(f.taggar)
        if (!text) continue
        const klass = String(f.taggar['class'] ?? '')
        if (typ === 'ort' && ['city', 'continent', 'country', 'state', 'province'].includes(klass)) continue
        const forsta = delar(f.geometri)[0]
        if (!forsta || !forsta.length) continue
        const mitt = forsta[Math.floor(forsta.length / 2)] ?? forsta[0]
        if (!mitt) continue
        const px = ox + mitt[0] * k
        const py = oy + mitt[1] * k
        if (px < ox || px > ox + S || py < oy || py > oy + S) continue
        const rang = typ === 'ort' ? (klass === 'town' ? 0 : klass === 'village' ? 1 : 3) : 2
        etiketter.push({ text, x: px, y: py, typ, rang })
      }
    }
    samla('place', 'ort')
    samla('water_name', 'vatten')
  }

  const upptagna: Array<[number, number, number, number]> = []
  const sedda = new Set<string>()
  etiketter.sort((a, b) => a.rang - b.rang)
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  for (const e of etiketter) {
    if (sedda.has(e.text)) continue
    const arVatten = e.typ === 'vatten'
    const storlek = arVatten ? lin(11, 14, 8, 13) : lin(10.5, 13.5, 8, 13)
    const stil = arVatten ? p.vattenFontStil : p.ortKursiv ? 'italic' : 'normal'
    ctx.font = `${stil} ${arVatten ? 400 : 500} ${storlek}px ${p.font}`
    const text = !arVatten && p.ortVersaler ? e.text.toLocaleUpperCase('sv') : e.text
    const mellan = arVatten ? 0.2 * storlek : p.ortVersaler ? 0.1 * storlek : 0
    const tecken = Array.from(text)
    const textBredd = ctx.measureText(text).width + mellan * tecken.length
    const ruta: [number, number, number, number] = [e.x - textBredd / 2 - 4, e.y - storlek / 2 - 3, e.x + textBredd / 2 + 4, e.y + storlek / 2 + 3]
    if (ruta[0] < 4 || ruta[2] > vy.w - 4 || ruta[1] < 4 || ruta[3] > vy.h - 4) continue
    if (upptagna.some(u => !(ruta[2] < u[0] || ruta[0] > u[2] || ruta[3] < u[1] || ruta[1] > u[3]))) continue
    upptagna.push(ruta)
    sedda.add(e.text)
    const rita = (fn: (t: string, xx: number) => void) => {
      let xx = e.x - textBredd / 2
      if (mellan === 0) { fn(text, xx); return }
      for (const ch of tecken) { fn(ch, xx); xx += ctx.measureText(ch).width + mellan }
    }
    ctx.strokeStyle = p.halo
    ctx.lineWidth = 2.8
    rita((t, xx) => ctx.strokeText(t, xx, e.y))
    ctx.fillStyle = arVatten ? p.vattenText : p.ortText
    rita((t, xx) => ctx.fillText(t, xx, e.y))
  }
}
