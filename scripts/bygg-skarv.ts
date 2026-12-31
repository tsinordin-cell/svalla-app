/**
 * Bygger src/lib/data/strackor/skarvar.json: var en rutt lämnas över mellan
 * två kuststräckor (2026-12-31).
 *
 * VARFÖR
 *
 * Varje kuststräcka har sin egen karta, och en sökning går i en karta. En
 * rutt som börjar i en sträcka och slutar i nästa söks därför i två delar,
 * som möts i en port: en punkt i överlappet som är fritt vatten i båda
 * kartorna (src/lib/skarv.ts). Här räknas portarna ut.
 *
 * SNITTET
 *
 * Portarna ligger längs ett snitt genom överlappet: en rak linje från
 * överlappets ena hörn till det motsatta. En rutt mellan sträckorna kommer in
 * i överlappet över de två kanter som vetter mot den ena sträckan och lämnar
 * det över de två andra, och linjen mellan hörnen skiljer de kanterna åt. Då
 * korsar varje rutt mellan sträckorna snittet, och det räcker att söka genom
 * portarna. Skriptet PRÖVAR dessutom snittet i båda rasterfilerna: med
 * snittets rutor stängda ska ingen väg genom vatten finnas från kanterna mot
 * den ena sträckan till kanterna mot den andra. Läcker det är snittet fel
 * ritat, och skriptet stannar.
 *
 * PORTARNA
 *
 * Längs snittet får varje sammanhängande stycke som är vatten i båda kartorna
 * minst en port: där avståndet till land är störst. Ett brett stycke får en
 * port var PORT_AVSTAND_M meter. Var rutten korsar stycket mellan två portar
 * avgör sökningen själv: skarv.ts söker om biten kring porten mellan vägens
 * egna brytpunkter, så att porten inte blir en krok i rutten. Var styckena
 * är vatten läses i de byggda kartorna, med strandmask, passager, förbud och
 * grund, inte i rasterfilerna.
 *
 * En port som någon av sträckorna inte når från sitt eget vatten tas bort (en
 * vik utan utlopp åt det hållet). Det prövas med sträckornas vägsökning mot en
 * provpunkt i öppet vatten på var sida (prov i listan SKARVAR). Sist gallras
 * portar som ligger intill en bredare port (PORT_NARA_M).
 *
 * KÖR
 *   npx tsx scripts/bygg-skarv.ts [--torr]
 * Efter en ändring i någon av de två sträckornas underlag (raster, masker,
 * passager, förbud, grund): kör om, och sedan scripts/bygg-skarvben.ts.
 * Testet src/lib/skarv.test.ts faller om kartornas avtryck inte stämmer.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { STOCKHOLMS_KUST, LANDSORT_VASTERVIK, tacker, type Kuststracka } from '../src/lib/kuststrackor'

const ROT = fileURLToPath(new URL('..', import.meta.url))
const UT = join(ROT, 'src/lib/data/strackor/skarvar.json')
const TORR = process.argv.includes('--torr')

/** Största avståndet mellan två portar i samma stycke vatten. */
const PORT_AVSTAND_M = 4000
/** En port så här nära en bredare port tas bort. Ska vara kortare än FONSTER_M i src/lib/skarv.ts (skarv.test.ts håller det). */
const PORT_NARA_M = 1000
/** Stegen längs snittet. Rutan är 25 m. */
const STEG_M = 10
/** Så många rutor fritt vatten runt om räknas som mest när portens läge väljs. */
const FRITT_TAK = 12

type Punkt = [number, number]
type Skarvdef = {
  id: string
  a: { stracka: Kuststracka; rasterfil: string; prov: Punkt }
  b: { stracka: Kuststracka; rasterfil: string; prov: Punkt }
  /** Snittet genom överlappet, från kant till kant. */
  snitt: Punkt[]
}

const SKARVAR: Skarvdef[] = [{
  id: 'stockholm--landsort-vastervik',
  a: { stracka: STOCKHOLMS_KUST, rasterfil: 'src/lib/data/land-raster.json', prov: [59.05, 18.45] },
  b: { stracka: LANDSORT_VASTERVIK, rasterfil: 'src/lib/data/strackor/landsort-vastervik/land-raster.json', prov: [58.55, 17.60] },
  // Från överlappets nordvästra hörn till det sydöstra: norr och öster om
  // linjen ligger Stockholms eget vatten, söder och väster om den den södra
  // sträckans.
  snitt: [[58.9502, 17.1998], [58.6998, 18.4506]],
}]

const meter = (a: Punkt, b: Punkt): number => Math.hypot((b[0] - a[0]) * 111_320, (b[1] - a[1]) * 111_320 * Math.cos((a[0] * Math.PI) / 180))

type Raster = { bbox: { s: number; w: number; n: number; e: number }; cellLat: number; cellLng: number; rows: number; cols: number; bits: string }

/** Bevisar att snittet skiljer sidorna åt i ett raster. Svarar med antalet vattenrutor på var sida, eller kastar. */
function bevisaSnitt(d: Skarvdef, fil: string, o: { s: number; w: number; n: number; e: number }): { norr: number; syd: number } {
  const R = JSON.parse(readFileSync(join(ROT, fil), 'utf8')) as Raster
  const bits = Buffer.from(R.bits, 'base64')
  const r0 = Math.max(0, Math.floor((o.s - R.bbox.s) / R.cellLat)), r1 = Math.min(R.rows - 1, Math.ceil((o.n - R.bbox.s) / R.cellLat) - 1)
  const c0 = Math.max(0, Math.floor((o.w - R.bbox.w) / R.cellLng)), c1 = Math.min(R.cols - 1, Math.ceil((o.e - R.bbox.w) / R.cellLng) - 1)
  const H = r1 - r0 + 1, W = c1 - c0 + 1
  // 0 = vatten, 1 = land, 2 = snittet, 3 = nått från norr och öster
  const yta = new Uint8Array(H * W)
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const i = (r + r0) * R.cols + (c + c0)
    yta[r * W + c] = (bits[i >> 3]! >> (i & 7)) & 1
  }
  // Snittet stängs en ruta brett åt alla håll, så att ingen väg slinker igenom diagonalt.
  for (let k = 0; k + 1 < d.snitt.length; k++) {
    const p = d.snitt[k]!, q = d.snitt[k + 1]!, n = Math.ceil(meter(p, q) / 5)
    for (let j = 0; j <= n; j++) {
      const lat = p[0] + ((q[0] - p[0]) * j) / n, lng = p[1] + ((q[1] - p[1]) * j) / n
      const r = Math.floor((lat - R.bbox.s) / R.cellLat) - r0, c = Math.floor((lng - R.bbox.w) / R.cellLng) - c0
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = c + dc
        if (rr >= 0 && rr < H && cc >= 0 && cc < W && yta[rr * W + cc] === 0) yta[rr * W + cc] = 2
      }
    }
  }
  // Fyll från norra och östra kanten (sidan mot a). Når fyllningen södra eller västra kanten läcker snittet.
  const ko = new Int32Array(H * W); let h = 0, t = 0
  const lagg = (i: number): void => { if (yta[i] === 0) { yta[i] = 3; ko[t++] = i } }
  for (let c = 0; c < W; c++) lagg((H - 1) * W + c)
  for (let r = 0; r < H; r++) lagg(r * W + W - 1)
  while (h < t) {
    const i = ko[h++]!, r = (i / W) | 0, c = i % W
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr, cc = c + dc
      if ((dr || dc) && rr >= 0 && rr < H && cc >= 0 && cc < W) lagg(rr * W + cc)
    }
  }
  let syd = 0
  for (let c = 0; c < W; c++) if (yta[c] === 3) throw new Error(`${d.id}: snittet läcker i ${fil}: vatten når södra kanten vid kolumn ${c + c0}`)
  for (let r = 0; r < H; r++) if (yta[r * W] === 3) throw new Error(`${d.id}: snittet läcker i ${fil}: vatten når västra kanten vid rad ${r + r0}`)
  for (let i = 0; i < H * W; i++) if (yta[i] === 0) syd++
  return { norr: t, syd }
}

const skarvar = []
for (const d of SKARVAR) {
  const A = d.a.stracka, B = d.b.stracka
  const o = { s: Math.max(A.omfang.s, B.omfang.s), w: Math.max(A.omfang.w, B.omfang.w), n: Math.min(A.omfang.n, B.omfang.n), e: Math.min(A.omfang.e, B.omfang.e) }
  if (!(o.n > o.s && o.e > o.w)) throw new Error(`${d.id}: sträckorna överlappar inte`)
  console.log(`${d.id}: överlapp ${o.s.toFixed(3)} till ${o.n.toFixed(3)}° N, ${o.w.toFixed(3)} till ${o.e.toFixed(3)}° O`)
  for (const sida of [d.a, d.b]) {
    const b = bevisaSnitt(d, sida.rasterfil, o)
    console.log(`  snittet håller i ${sida.rasterfil}: ${b.norr} vattenrutor norr och öster om det, ${b.syd} söder och väster`)
  }

  // Fritt vatten i båda kartorna längs snittet.
  const ka = A.karta, kb = B.karta
  const fritt = (lat: number, lng: number): number => {
    if (lat < o.s || lat >= o.n || lng < o.w || lng >= o.e) return 0
    if (ka.pointOnLand(lat, lng) || kb.pointOnLand(lat, lng)) return 0
    if (ka.iTilltradesforbud(lat, lng) || kb.iTilltradesforbud(lat, lng)) return 0
    if (ka.iGrundsparr(lat, lng) || kb.iGrundsparr(lat, lng)) return 0
    return Math.min(ka.landavstandRutor(lat, lng, FRITT_TAK), kb.landavstandRutor(lat, lng, FRITT_TAK))
  }
  type Prov = { p: Punkt; fritt: number; m: number }
  const prov: Prov[] = []
  let m0 = 0
  for (let k = 0; k + 1 < d.snitt.length; k++) {
    const p = d.snitt[k]!, q = d.snitt[k + 1]!, langd = meter(p, q), n = Math.ceil(langd / STEG_M)
    for (let j = 0; j <= n; j++) {
      const lat = p[0] + ((q[0] - p[0]) * j) / n, lng = p[1] + ((q[1] - p[1]) * j) / n
      prov.push({ p: [lat, lng], fritt: fritt(lat, lng), m: m0 + (langd * j) / n })
    }
    m0 += langd
  }
  const stycken: Prov[][] = []
  let nu: Prov[] = []
  for (const x of prov) {
    if (x.fritt > 0) nu.push(x)
    else if (nu.length) { stycken.push(nu); nu = [] }
  }
  if (nu.length) stycken.push(nu)
  console.log(`  snittet är ${(m0 / 1000).toFixed(1)} km, ${stycken.length} stycken vatten, sammanlagt ${(stycken.reduce((s, x) => s + x[x.length - 1]!.m - x[0]!.m, 0) / 1000).toFixed(1)} km`)

  const kandidater: Array<{ lat: number; lng: number; styckeM: number; frittRutor: number }> = []
  for (const st of stycken) {
    const langd = st[st.length - 1]!.m - st[0]!.m
    const antal = Math.max(1, Math.ceil(langd / PORT_AVSTAND_M))
    for (let j = 0; j < antal; j++) {
      // Portens del av stycket, och i den punkten med mest fritt vatten (vid lika: närmast delens mitt).
      const fran = st[0]!.m + (langd * j) / antal, till = st[0]!.m + (langd * (j + 1)) / antal, mitt = (fran + till) / 2
      let bast: Prov | null = null
      for (const x of st) {
        if (x.m < fran || x.m > till) continue
        if (!bast || x.fritt > bast.fritt || (x.fritt === bast.fritt && Math.abs(x.m - mitt) < Math.abs(bast.m - mitt))) bast = x
      }
      if (bast) kandidater.push({ lat: Number(bast.p[0].toFixed(5)), lng: Number(bast.p[1].toFixed(5)), styckeM: Math.round(langd), frittRutor: bast.fritt })
    }
  }
  console.log(`  kandidater: ${kandidater.length}`)

  // Portar som båda sträckorna når från sitt eget vatten.
  const portar = []
  for (const k of kandidater) {
    const fa = ka.findRasterPath(d.a.prov[0], d.a.prov[1], k.lat, k.lng, undefined, { exaktaAndar: true })
    ka.slappSokminne(0)
    const fb = fa ? kb.findRasterPath(k.lat, k.lng, d.b.prov[0], d.b.prov[1], undefined, { exaktaAndar: true }) : null
    kb.slappSokminne(0)
    const nar = !!fa && !!fb
    console.log(`    ${k.lat}, ${k.lng}  stycke ${k.styckeM} m, fritt ${k.frittRutor} rutor: ${nar ? 'nås från båda' : fa ? `nås inte från ${B.id}` : `nås inte från ${A.id}`}`)
    if (nar) portar.push(k)
  }
  if (portar.length === 0) throw new Error(`${d.id}: ingen port nås från båda sträckorna`)
  // Gallring: en port inom PORT_NARA_M från en port med mer fritt vatten tas
  // bort. Biten kring porten söks ändå om (FONSTER_M i skarv.ts är längre
  // än PORT_NARA_M), så rutten kan gå genom glipan intill fast porten är borta.
  const ordnade = [...portar].sort((x, y) => y.frittRutor - x.frittRutor || y.styckeM - x.styckeM)
  const kvar: typeof portar = []
  for (const k of ordnade) if (!kvar.some(x => meter([x.lat, x.lng], [k.lat, k.lng]) < PORT_NARA_M)) kvar.push(k)
  const gallrade = portar.filter(k => kvar.includes(k))
  console.log(`  gallrade: ${portar.length - gallrade.length} portar inom ${PORT_NARA_M} m från en bredare`)
  portar.length = 0
  portar.push(...gallrade)
  for (const p of [d.a.prov, d.b.prov]) if (tacker(A, p[0], p[1]) && tacker(B, p[0], p[1])) throw new Error(`${d.id}: provpunkten ${p} ligger i överlappet`)
  skarvar.push({
    id: d.id, a: A.id, b: B.id,
    overlapp: o,
    snitt: d.snitt,
    provpunkter: { a: d.a.prov, b: d.b.prov },
    kartor: { a: A.karta.tillstandsavtryck(), b: B.karta.tillstandsavtryck() },
    portar,
  })
  console.log(`  portar: ${portar.length} av ${kandidater.length}`)
}

const fil = {
  _meta: {
    beskrivning: 'Portarna där en rutt lämnas över mellan två kuststräckor. Se scripts/bygg-skarv.ts och src/lib/skarv.ts.',
    byggd: new Date().toISOString().slice(0, 10),
    portAvstandM: PORT_AVSTAND_M,
    portNaraM: PORT_NARA_M,
    kartor: 'kartor.a och kartor.b är de två kartornas avtryck (tillstandsavtryck i landMask.ts) när portarna räknades.',
  },
  skarvar,
}
if (TORR) console.log('--torr: inget skrivet')
else { writeFileSync(UT, JSON.stringify(fil, null, 1) + '\n'); console.log(`skrev ${UT}`) }
