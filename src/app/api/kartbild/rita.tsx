/**
 * Ritar en kartbild ur OpenFreeMaps vektorrutor: vatten, skog, vägar, bryggor och ortnamn i
 * Svallas färger. Ingen webbläsare och ingen karttjänst med nyckel. Se src/lib/kartbild.ts.
 *
 * OpenFreeMap är gratis även kommersiellt (openfreemap.org, läst 2026-11-29). OpenMapTiles och
 * OpenStreetMap måste anges; raden står i komponenterna som visar bilden.
 */
import { VectorTile, type VectorTileLayer } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { ImageResponse } from 'next/og'
import sharp, { type Sharp } from 'sharp'
import { ogTypsnitt } from '../og/_typsnitt/typsnitt'
import { KARTBILD_STORLEKAR, varldX, varldY, type KartbildStorlek, type KartbildTema, type Utsnitt } from '@/lib/kartbild'

/** Samma färger som public/kartstil/svalla.json och svalla-mork.json (kartbild.test.ts jämför). */
export const FARG = {
  ljus: { land: '#f4efe6', park: '#dce8d0', skog: '#d3e2c4', vatten: '#aad3df', kust: '#6fa6bd', hus: '#e7dfd2', brygga: '#d6cbb9', stig: '#e6dccb', vag: '#ffffff', vagkant: '#e9e1d3', rals: '#cfc8bc', namn: '#2b3f4c', vattennamn: '#2f6680', gloria: '#f4efe6' },
  mork: { land: '#2a333b', park: '#2a3a2f', skog: '#28382d', vatten: '#0c1f2c', kust: '#3f6f88', hus: '#384148', brygga: '#46505a', stig: '#3c464e', vag: '#3a444c', vagkant: '#30383f', rals: '#46505a', namn: '#d5dde2', vattennamn: '#8cbcd4', gloria: '#141c22' },
} as const

/** Delningsbilden: nattmörk, så att den orange rutten och den vita texten bär bilden. */
export const NATT = { land: '#0d1721', park: '#0e1b1f', skog: '#0f1d20', vatten: '#12344d', kust: '#3b7592', hus: '#15212c', brygga: '#2a3b49', stig: '#17232e', vag: '#1e2c39', vagkant: '#0d1721', rals: '#22313e', namn: '#b9c7d1', vattennamn: '#7fb0cb', gloria: '#0b1620' }
type Farger = Record<keyof typeof NATT, string>

const DYGN = 24 * 3600

/** Rutornas adress innehåller kartdatats datum och byts när OpenFreeMap släpper nytt. */
async function rutadress(): Promise<string> {
  const r = await fetch('https://tiles.openfreemap.org/planet', { next: { revalidate: DYGN }, signal: AbortSignal.timeout(4000) })
  const mall = r.ok ? (await r.json() as { tiles?: string[] }).tiles?.[0] : undefined
  if (!mall?.startsWith('https://tiles.openfreemap.org/')) throw new Error(`kartbild: ingen rutadress (${r.status})`)
  return mall
}

/** Ett nytt försök: en enda ruta som hakar upp sig ska inte fälla hela kartan. */
async function hamtaRuta(mall: string, z: number, x: number, y: number, sista = false): Promise<VectorTile> {
  const url = mall.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y))
  try {
    const r = await fetch(url, { next: { revalidate: 30 * DYGN }, signal: AbortSignal.timeout(4000) })
    // En saknad ruta skulle bli land mitt i havet. Hellre ingen bild alls.
    if (r.status !== 200) throw new Error(String(r.status))
    return new VectorTile(new Pbf(new Uint8Array(await r.arrayBuffer())))
  } catch (e) {
    if (!sista) return hamtaRuta(mall, z, x, y, true)
    // Inte vilken ruta: felet loggas, och rutan säger var någon varit.
    throw new Error(`kartbild: en kartruta gick inte att hämta (${e instanceof Error ? e.message.slice(0, 40) : 'okänt'})`)
  }
}

type Namn = { text: string; x: number; y: number; vatten: boolean; vikt: number }
const VIKT: Record<string, number> = { city: 0, town: 1, island: 2, village: 3, suburb: 4, islet: 5, hamlet: 6 }

/** Ortnamn utan krockar: viktigast först, hela namnet inom bilden och ovanför källraden, inte på rutten, högst åtta. */
function valjNamn(alla: Namn[], { w, h, namn: storlek, namnyta: [topp, botten] = [storlek, h - storlek * 2.4], undvik = [] }: Karta): Namn[] {
  const tagna: (Namn & { b: number })[] = []
  for (const n of [...alla].sort((a, b) => a.vikt - b.vikt)) {
    const b = n.text.length * storlek * 0.56 + 8
    if (n.x - b / 2 < 4 || n.x + b / 2 > w - 4 || n.y < topp || n.y > botten) continue
    if (undvik.some(([x, y]) => Math.abs(x - n.x) < b / 2 + 14 && Math.abs(y - n.y) < storlek + 14)) continue
    if (tagna.some(t => t.text === n.text || (Math.abs(t.x - n.x) < (t.b + b) / 2 + 12 && Math.abs(t.y - n.y) < storlek * 2))) continue
    tagna.push({ ...n, b })
    if (tagna.length === 8) break
  }
  return tagna
}

type Karta = {
  w: number; h: number; farg: Farger
  /** Bildpunkter per punkt: 2 är skarpt på en telefon. */
  skala: number
  /** Ortnamnens storlek. 0 = bara vatten och land. */
  namn: number
  /** Överst och nederst för ortnamnen, om något annat ligger ovanpå kartan. */
  namnyta?: [number, number]
  /** Punkter (ruttens) som ortnamnen inte får täcka. */
  undvik?: [number, number][]
}

/** Kortens bild. Servern vet inte var rutten går, bara vilket utsnitt kortet vill ha. */
export async function ritaKartbild(u: Utsnitt, storlek: KartbildStorlek, tema: KartbildTema): Promise<Buffer> {
  const [w, h] = storlek.split('x').map(Number) as [number, number]
  const namn = KARTBILD_STORLEKAR[storlek]
  // Den breda kartan visas i två tredjedelars storlek: skala 1 är 1,5 bildpunkter per punkt på en dator.
  const skala = w > 1000 ? 1 : namn ? 2 : 3
  return (await ritaKarta(u, { w, h, namn, farg: FARG[tema], skala })).webp({ quality: 82 }).toBuffer()
}

export async function ritaKarta(u: Utsnitt, karta: Karta): Promise<Sharp> {
  const { w, h, farg: f, skala } = karta
  // Vektorrutorna är ritade för 512 px, alltså ett steg grövre än zoomen. Finast är 14.
  const tz = Math.max(0, Math.min(14, Math.floor(u.z - 1)))
  const px = 256 * 2 ** (u.z - tz), antal = 2 ** tz
  const x0 = varldX(u.lng, u.z) - w / 2, y0 = varldY(u.lat, u.z) - h / 2
  const mall = await rutadress()

  const jobb: Promise<{ x: number; y: number; ruta: VectorTile }>[] = []
  for (let x = Math.floor(x0 / px); x <= Math.floor((x0 + w) / px); x++) {
    for (let y = Math.max(0, Math.floor(y0 / px)); y <= Math.min(antal - 1, Math.floor((y0 + h) / px)); y++) {
      jobb.push(hamtaRuta(mall, tz, ((x % antal) + antal) % antal, y).then(ruta => ({ x, y, ruta })))
    }
  }
  const rutor = await Promise.all(jobb)

  const klipp: string[] = [], namn: Namn[] = []
  const niva: Record<'park' | 'skog' | 'vatten' | 'hus' | 'stig' | 'rals' | 'vagkant' | 'vag' | 'brygga', string[]> =
    { park: [], skog: [], vatten: [], hus: [], stig: [], rals: [], vagkant: [], vag: [], brygga: [] }
  const grov = 1.45 ** Math.max(0, u.z - 14)

  for (const { x, y, ruta } of rutor) {
    const ox = x * px - x0, oy = y * px - y0, id = `k${x}_${y}`
    klipp.push(`<clipPath id="${id}"><rect x="${ox - 0.4}" y="${oy - 0.4}" width="${px + 0.8}" height="${px + 0.8}"/></clipPath>`)
    const lagg = (n: keyof typeof niva, d: string, stil: string) => { if (d) niva[n].push(`<path clip-path="url(#${id})" d="${d}" ${stil}/>`) }
    const bana = (lager: VectorTileLayer | undefined, typ: 2 | 3, med: (klass: string) => boolean) => {
      let d = ''
      if (!lager) return d
      for (let i = 0; i < lager.length; i++) {
        const v = lager.feature(i)
        if (v.type !== typ || !med(String(v.properties.class ?? ''))) continue
        for (const del of v.loadGeometry()) {
          d += 'M' + del.map(p => `${(ox + (p.x / lager.extent) * px).toFixed(1)} ${(oy + (p.y / lager.extent) * px).toFixed(1)}`).join('L') + (typ === 3 ? 'Z' : '')
        }
      }
      return d
    }
    const linje = (farg: string, bredd: number) => `fill="none" stroke="${farg}" stroke-width="${bredd.toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"`
    const L = ruta.layers, vag = L.transportation
    if (!karta.namn) { lagg('vatten', bana(L.water, 3, () => true), `fill="${f.vatten}"`); continue }
    lagg('park', bana(L.park, 3, () => true), `fill="${f.park}"`)
    lagg('skog', bana(L.landcover, 3, k => k === 'wood'), `fill="${f.skog}"`)
    lagg('vatten', bana(L.water, 3, () => true), `fill="${f.vatten}" stroke="${f.kust}" stroke-width="0.9"`)
    if (u.z >= 14) lagg('hus', bana(L.building, 3, () => true), `fill="${f.hus}"`)
    if (u.z >= 13.5) lagg('stig', bana(vag, 2, k => k === 'path' || k === 'track'), linje(f.stig, 1.2 * grov))
    // Rälsen behövs: annars ser en tur över en järnvägsbro ut att gå på öppet vatten.
    if (u.z >= 13) lagg('rals', bana(vag, 2, k => k === 'rail' || k === 'transit'), linje(f.rals, 1.2 * grov))
    const stor = bana(vag, 2, k => /^(motorway|trunk|primary|secondary|tertiary)$/.test(k))
    const liten = u.z >= 12.5 ? bana(vag, 2, k => k === 'minor' || k === 'service') : ''
    lagg('vagkant', liten, linje(f.vagkant, 1.8 * grov + 1.4)); lagg('vagkant', stor, linje(f.vagkant, 3.2 * grov + 1.6))
    lagg('vag', liten, linje(f.vag, 1.8 * grov)); lagg('vag', stor, linje(f.vag, 3.2 * grov))
    lagg('brygga', bana(vag, 3, k => k === 'pier'), `fill="${f.brygga}"`)
    if (u.z >= 13) lagg('brygga', bana(vag, 2, k => k === 'pier'), linje(f.brygga, 1.3 * grov))

    for (const [lager, vatten] of [[L.place, false], [L.water_name, true]] as const) {
      for (let i = 0; i < (lager?.length ?? 0); i++) {
        const v = lager!.feature(i), text = v.properties['name:sv'] ?? v.properties.name, klass = String(v.properties.class ?? '')
        const p = v.type === 1 ? v.loadGeometry()[0]?.[0] : undefined
        // Bara tecken som typsnittet har: annars hämtar next/og ett typsnitt från Google.
        if (!p || typeof text !== 'string' || !/^[ -~\u00a0-\u00ff’–]{1,28}$/.test(text) || (!vatten && !(klass in VIKT))) continue
        namn.push({ text, vatten, x: ox + (p.x / lager!.extent) * px, y: oy + (p.y / lager!.extent) * px, vikt: (vatten ? 3.5 : VIKT[klass]!) + Number(v.properties.rank ?? 50) / 1000 })
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * skala}" height="${h * skala}" viewBox="0 0 ${w} ${h}"><defs>${klipp.join('')}</defs><rect width="${w}" height="${h}" fill="${f.land}"/>${Object.values(niva).flat().join('')}</svg>`
  const valda = valjNamn(namn, karta)
  return sharp(Buffer.from(svg)).composite(valda.length ? [{ input: await namnlager(valda, karta) }] : [])
}

/** Namnen ritas med Svallas inbakade typsnitt: servern har inga egna. */
async function namnlager(valda: Namn[], { w, h, farg: f, skala, namn }: Karta): Promise<Buffer> {
  const px = namn * skala, r = 1.5 * skala
  const gloria = [[-r, 0], [r, 0], [0, -r], [0, r], [-r * 0.7, -r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, r * 0.7]].map(([x, y]) => `${x}px ${y}px 1px ${f.gloria}`).join(', ')
  const bild = new ImageResponse(
    (
      <div style={{ display: 'flex', position: 'relative', width: '100%', height: '100%' }}>
        {valda.map((n, i) => (
          <div key={i} style={{ position: 'absolute', display: 'flex', justifyContent: 'center', left: n.x * skala - 400, top: n.y * skala - px * 0.6, width: 800, fontFamily: 'Inter', fontWeight: 700, fontSize: px, lineHeight: 1.2, color: n.vatten ? f.vattennamn : f.namn, textShadow: gloria }}>{n.text}</div>
        ))}
      </div>
    ),
    { width: w * skala, height: h * skala, fonts: await ogTypsnitt() },
  )
  return Buffer.from(await bild.arrayBuffer())
}
