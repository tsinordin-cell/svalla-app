/**
 * Bygger src/lib/data/strackor/skarvben.json: benet från varje hamn till
 * varje port i skarven mellan två kuststräckor (2026-12-31). Se
 * src/lib/skarvben.ts för varför.
 *
 * VILKA HAMNAR. Hamnarna i ruttplaneraren (DEPARTURES) som ligger i den ena
 * sträckan men inte i den andra, och i saltvatten. En hamn i överlappet
 * behöver inga ben: den ligger i samma karta som varje hamn i den andra
 * sträckan. Mälarens och insjöarnas hamnar når inte havet.
 *
 * Varje ben söks med samma sökning som en levande rutt (sokSkarvben i
 * seaPathfinder.ts). En hamn som inte når en port får inget ben till den.
 *
 * KÖR
 *   npx tsx scripts/bygg-skarvben.ts                 allt i en process (långsamt: en sökning per hamn och port)
 *   npx tsx scripts/bygg-skarvben.ts --del=0/3       en tredjedel, till node_modules/.cache/skarvben/
 *   npx tsx scripts/bygg-skarvben.ts --samla=3       lägger ihop delarna och skriver filen
 * Kör om när en sträckas raster, masker eller portar har ändrats.
 * src/lib/skarvben.test.ts faller annars på fingeravtrycket.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { kuststrackor, medStrackor, tacker, STOCKHOLMS_KUST, LANDSORT_VASTERVIK, type Kuststracka } from '../src/lib/kuststrackor'
import { sokSkarvben } from '../src/lib/seaPathfinder'
import { vagMeter, type Punkt } from '../src/lib/skarv'
import { DEPARTURES, waterOf } from '../src/lib/planner-client'
import skarvdata from '../src/lib/data/strackor/skarvar.json'

const ROT = fileURLToPath(new URL('..', import.meta.url))
const UT = join(ROT, 'src/lib/data/strackor/skarvben.json')
const CACHE = join(ROT, 'node_modules/.cache/skarvben')
const flagga = (namn: string): string | undefined => process.argv.find(a => a.startsWith(`--${namn}=`))?.slice(namn.length + 3)

/** Sträckorna skripten känner, också de som inte är med i produktionens lista än. */
const ALLA: Kuststracka[] = [STOCKHOLMS_KUST, LANDSORT_VASTERVIK]
const stracka = (id: string): Kuststracka => { const s = ALLA.find(x => x.id === id); if (!s) throw new Error(`okänd sträcka ${id}`); return s }

type Ben = { skarv: string; sida: 'a' | 'b'; hamn: string; lage: Punkt; port: Punkt; m: number; vag: Punkt[] }
type Uppgift = { skarv: string; sida: 'a' | 'b'; s: Kuststracka; hamn: string; lage: Punkt; port: Punkt }

const uppgifter: Uppgift[] = []
for (const sk of skarvdata.skarvar) {
  const a = stracka(sk.a), b = stracka(sk.b)
  for (const [sida, s, andra] of [['a', a, b], ['b', b, a]] as const) {
    for (const d of DEPARTURES) {
      if (waterOf(d) !== 'saltsjon') continue
      if (!tacker(s, d.lat, d.lng) || tacker(andra, d.lat, d.lng)) continue
      for (const p of sk.portar) uppgifter.push({ skarv: sk.id, sida, s, hamn: d.id, lage: [d.lat, d.lng], port: [p.lat, p.lng] })
    }
  }
}

const samla = flagga('samla')
if (samla) {
  const n = Number(samla)
  const ben: Ben[] = []
  const utan: string[] = []
  for (let i = 0; i < n; i++) {
    const del = JSON.parse(readFileSync(join(CACHE, `del-${i}-${n}.json`), 'utf8')) as { ben: Ben[]; utan: string[]; antal: number }
    // Längden räknas här, ur vägen, så att den alltid följer måttet i skarv.ts.
    ben.push(...del.ben.map(b => ({ ...b, m: Math.round(vagMeter(b.vag as Punkt[])) }))); utan.push(...del.utan)
  }
  if (ben.length + utan.length !== uppgifter.length) throw new Error(`delarna har ${ben.length + utan.length} ben, väntat ${uppgifter.length}`)
  const ordning = new Map(uppgifter.map((u, i) => [`${u.skarv}|${u.sida}|${u.hamn}|${u.port}`, i]))
  ben.sort((x, y) => ordning.get(`${x.skarv}|${x.sida}|${x.hamn}|${x.port}`)! - ordning.get(`${y.skarv}|${y.sida}|${y.hamn}|${y.port}`)!)
  const avtryck: Record<string, string> = {}
  for (const s of ALLA) avtryck[s.id] = s.karta.tillstandsavtryck()
  const rader = ben.map(b => ' ' + JSON.stringify(b))
  writeFileSync(UT, '{\n"_meta": ' + JSON.stringify({
    beskrivning: 'Färdigräknade ben från hamnarna till portarna i en skarv mellan två kuststräckor. Byggs av scripts/bygg-skarvben.ts, läses av src/lib/skarvben.ts.',
    byggd: new Date().toISOString().slice(0, 10),
    kartor: avtryck,
    utanBen: utan,
  }) + ',\n"ben": [\n' + rader.join(',\n') + '\n]\n}\n')
  console.log(`skrev ${UT}: ${ben.length} ben, ${utan.length} par utan väg`)
  process.exit(0)
}

const del = flagga('del')
const [nr, av] = del ? del.split('/').map(Number) as [number, number] : [0, 1]
const mina = uppgifter.filter((_, i) => i % av === nr)
console.log(`${mina.length} av ${uppgifter.length} ben (del ${nr} av ${av})`)
const ben: Ben[] = [], utan: string[] = []
const start = Date.now()
// Listan med båda sträckorna gäller medan benen söks: sökningen släpper då den andra kartans arbetsminne.
medStrackor(ALLA, () => {
  if (kuststrackor().length !== ALLA.length) throw new Error('listan gäller inte')
  mina.forEach((u, i) => {
    const vag = sokSkarvben(u.s, u.lage, u.port)
    if (vag && vag[vag.length - 1]![0] === u.port[0] && vag[vag.length - 1]![1] === u.port[1]) {
      ben.push({ skarv: u.skarv, sida: u.sida, hamn: u.hamn, lage: u.lage, port: u.port, m: Math.round(vagMeter(vag)), vag })
    } else utan.push(`${u.skarv}|${u.sida}|${u.hamn}|${u.port}`)
    if ((i + 1) % 25 === 0) console.log(`  ${i + 1} av ${mina.length}, ${Math.round((Date.now() - start) / 1000)} s`)
  })
})
mkdirSync(CACHE, { recursive: true })
writeFileSync(join(CACHE, `del-${nr}-${av}.json`), JSON.stringify({ ben, utan, antal: mina.length }))
console.log(`del ${nr} av ${av} klar: ${ben.length} ben, ${utan.length} utan väg, ${Math.round((Date.now() - start) / 1000)} s`)
if (!del) console.log('kör nu: npx tsx scripts/bygg-skarvben.ts --samla=1')
