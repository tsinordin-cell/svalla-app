/**
 * Färdigräknade ben från hamnarna till portarna i en skarv (2026-12-31).
 *
 * VARFÖR. En rutt mellan två kuststräckor läggs ihop av två ben som möts i
 * en port (skarv.ts). Vilken port som ger kortast väg går inte att se på
 * fågelvägen: portarna närmast den ligger ofta innanför land. MÄTT
 * 2026-12-31 med portarna prövade i fågelvägens ordning och åtta sekunders
 * gräns: Strömkajen till Västervik blev 8,2 km längre än den bästa vägen och
 * Grisslehamn till Västervik 11,6 km längre (mätt med de tolv portar som
 * fanns då). Med alla 17 portar sökta på nytt tar samma rutter 57 och 107 s
 * (scripts/kontrollera-skarv.ts).
 *
 * Därför räknas benet från varje hamn till varje port i förväg
 * (scripts/bygg-skarvben.ts, filen data/strackor/skarvben.json). En rutt
 * mellan två hamnar som båda har ben behöver då ingen lång sökning alls. För
 * en punkt som inte är en hamn ger närmaste hamns ben en uppskattning, så
 * att den port som troligen är bäst prövas först. I dag har Stockholms
 * hamnar ben. Den södra sträckans hamnar får sina när de läggs in.
 *
 * Ett ben lämnas bara ut om varje ruta det går genom är vatten i sträckans
 * karta just nu (samma spärr som för de färdigräknade rutterna i
 * seaPathfinder.ts). src/lib/skarvben.test.ts håller filen mot kartan i varje
 * bygge.
 */
import { iStracka, vagIRastervatten, type Kuststracka } from './kuststrackor'
import { meter, type Overgang, type Punkt } from './skarv'

type Benpost = { skarv: string; sida: 'a' | 'b'; hamn: string; lage: number[]; port: number[]; m: number; vag: number[][] }

/**
 * Benen läses första gången de behövs, inte när modulen laddas: filen växer
 * med varje ny sträcka, och en rutt inom en sträcka behöver den aldrig.
 * Därför `require` här i stället för `import` överst.
 */
let _ben: readonly Benpost[] | null = null
function ben(): readonly Benpost[] {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  _ben ??= (require('./data/strackor/skarvben.json') as { ben: Benpost[] }).ben
  return _ben
}

/** Samma tolerans som för de färdigräknade rutterna: cirka 80 m. */
const TOLERANS = 0.0008
/** Så långt från en hamn används hamnens ben för att uppskatta en punkts. */
const UPPSKATTA_INOM_M = 30_000

const vid = (lage: number[], p: Punkt): boolean => Math.abs(lage[0]! - p[0]) < TOLERANS && Math.abs(lage[1]! - p[1]) < TOLERANS
const arPort = (port: number[], p: Punkt): boolean => port[0] === p[0] && port[1] === p[1]

/**
 * Det färdiga benet mellan en hamn och en port, i den ordning det frågas:
 * från `fran` till `till`. En av dem ska vara en port i skarven och den
 * andra ligga vid en hamn i sträckan `s`. Annars null.
 */
export function fardigtBen(o: Overgang, s: Kuststracka, fran: Punkt, till: Punkt): Punkt[] | null {
  const sida = s === o.a ? 'a' : s === o.b ? 'b' : null
  if (!sida) return null
  for (const b of ben()) {
    if (b.skarv !== o.id || b.sida !== sida) continue
    const fram = vid(b.lage, fran) && arPort(b.port, till)
    const bak = !fram && vid(b.lage, till) && arPort(b.port, fran)
    if (!fram && !bak) continue
    const vag = b.vag.map(p => [p[0]!, p[1]!] as Punkt)
    if (!iStracka(s, () => vagIRastervatten(vag).ok)) return null
    return bak ? vag.reverse() : vag
  }
  return null
}

/**
 * Uppskattad längd i meter på benet mellan punkten och porten i sträckan på
 * sidan `sida`: hamnens eget ben om punkten ligger vid en hamn, annars
 * närmaste hamns ben plus fågelvägen dit. Null när ingen hamn med ben till
 * porten finns inom UPPSKATTA_INOM_M. Bara till för att ordna portarna.
 */
export function uppskattaBen(o: Overgang, sida: 'a' | 'b', punkt: Punkt, port: Punkt): number | null {
  let bast: number | null = null
  for (const b of ben()) {
    if (b.skarv !== o.id || b.sida !== sida || !arPort(b.port, port)) continue
    if (vid(b.lage, punkt)) return b.m
    const d = meter(punkt, [b.lage[0]!, b.lage[1]!])
    if (d > UPPSKATTA_INOM_M) continue
    if (bast === null || d + b.m < bast) bast = d + b.m
  }
  return bast
}

/** Läget för testerna och skripten: hur många ben filen har per skarv och sida. */
export function skarvbenLage(): Array<{ skarv: string; sida: 'a' | 'b'; ben: number; hamnar: number }> {
  const ut = new Map<string, { skarv: string; sida: 'a' | 'b'; ben: number; hamnar: Set<string> }>()
  for (const b of ben()) {
    const k = `${b.skarv}|${b.sida}`
    const x = ut.get(k) ?? { skarv: b.skarv, sida: b.sida, ben: 0, hamnar: new Set<string>() }
    x.ben++; x.hamnar.add(b.hamn); ut.set(k, x)
  }
  return [...ut.values()].map(x => ({ skarv: x.skarv, sida: x.sida, ben: x.ben, hamnar: x.hamnar.size }))
}
