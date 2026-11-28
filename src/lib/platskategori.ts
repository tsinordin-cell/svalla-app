/**
 * Vilken kategori en plats visas under på Utforska och på startsidans karta.
 *
 * Platsens egen typ i databasen avgör först. Etiketter och ord i
 * beskrivningen används bara när typen saknas eller är natur/sevärdhet.
 *
 * Ändrat 2026-11-23: tidigare vann etiketten "harbor_stop" och ord som
 * "gästhamn", "bensin" eller "diesel" i beskrivningen över typen. Då stod 61
 * krogar, kaféer och barer under Gästhamnar (t.ex. Finnhamns Krog) och 8
 * gästhamnar under Bensin, mätt i tabellen restaurants samma dag.
 *
 * Ändrat 2026-11-27 (omtaget av /upptack, Toms beslut A): egna typer för
 * brygga (pier), butik (shop), sevärdhet (attraction), tömning (pumpout) och
 * service (service). Bryggor och sevärdheter får egna kategorier och filter.
 * Tömning och service visas under Annat tills de har fler rader. Butiker med
 * den gamla lösningen (typ café plus etiketten shop) fungerar som förut.
 */
export type PlatsKategori = 'krog' | 'butik' | 'hamn' | 'naturhamn' | 'brygga' | 'bastu' | 'bensin' | 'boende' | 'bad' | 'sevardhet' | 'annat'

export interface PlatsForKategori {
  name?: string | null
  type?: string | null
  categories?: string[] | null
  description?: string | null
}

const BOENDE_ETIKETTER = ['accommodation', 'hotel', 'hostel', 'cabin', 'bnb', 'pension']

export function platsKategori(p: PlatsForKategori): PlatsKategori {
  const cats = (p.categories ?? []).map(c => c.toLowerCase())
  const t = (p.type ?? '').toLowerCase()
  const harBoende = cats.some(c => BOENDE_ETIKETTER.includes(c))

  // 1. Typen avgör.
  if (t === 'sauna' || t === 'bastu') return 'bastu'
  if (t === 'fuel' || t === 'fuel_station') return 'bensin'
  if (['hotel', 'hostel', 'cabin', 'camping', 'pension'].includes(t)) return 'boende'
  // Krogar och hamnar med rum (t.ex. värdshus) visas som boende, som förut.
  if (['restaurant', 'bar', 'cafe', 'kafe'].includes(t)) {
    if (harBoende) return 'boende'
    // Butiker (lanthandel, livsmedelsbutik) har typen café eller restaurang
    // men etiketten "shop", som platssidan visar som Butik.
    if (cats.includes('shop')) return 'butik'
    return 'krog'
  }
  if (t === 'harbor' || t === 'marina') return harBoende ? 'boende' : 'hamn'
  if (t === 'nature_harbor' || t === 'anchorage') return 'naturhamn'
  if (['beach', 'bad', 'strand'].includes(t)) return 'bad'
  if (t === 'pier' || t === 'brygga') return 'brygga'
  if (t === 'shop' || t === 'butik') return 'butik'
  // En fyr eller ett bryggeri med kaféetikett är en sevärdhet, ingen krog.
  if (t === 'attraction' || t === 'sevardhet') return 'sevardhet'
  if (t === 'pumpout' || t === 'service') return 'annat'

  // 2. Typ saknas eller är natur/sevärdhet: etiketter och beskrivning.
  const gissad = kategoriUtanTyp(p, cats)
  // Ett naturreservat med kaféetikett är ingen krog.
  if (t === 'nature' && gissad === 'krog') return 'annat'
  return gissad
}

function kategoriUtanTyp(p: PlatsForKategori, cats: string[]): PlatsKategori {
  const n = (p.name ?? '').toLowerCase()
  const d = (p.description ?? '').toLowerCase()
  if (cats.some(c => c === 'sauna' || c === 'bastu') || n.includes('bastu') || n.includes('sauna')) return 'bastu'
  if (cats.includes('fuel') || cats.includes('bransle') || d.includes('bensin') || d.includes('diesel') || d.includes('drivmedel')) return 'bensin'
  if (cats.some(c => BOENDE_ETIKETTER.includes(c))) return 'boende'
  if (cats.some(c => ['guest_harbor', 'harbor_stop', 'marina'].includes(c)) || d.includes('gästhamn') || d.includes('marina')) return 'hamn'
  if (cats.some(c => c === 'nature_harbor' || c === 'anchorage')) return 'naturhamn'
  if (cats.some(c => ['restaurant', 'cafe', 'bar'].includes(c))) return 'krog'
  if (cats.some(c => ['beach', 'bad', 'strand', 'badplats'].includes(c)) || n.includes('badplats') || n.includes('strand') || d.includes('badplats')) return 'bad'
  return 'annat'
}

/**
 * Alla kategorier en plats ska synas under i filtren. Första värdet är
 * platsKategori (nålens färg och etikett), resten är extra filter.
 *
 * Tillagt 2026-11-28 (omtaget av /upptack): krogar och hamnar med rum, som
 * Grinda Wärdshus och Sandhamns Värdshus, visas som boende men syntes då inte
 * när man valde Krogar eller Hamnar. Nu finns de under båda.
 */
export function platsKategorier(p: PlatsForKategori): PlatsKategori[] {
  const forsta = platsKategori(p)
  if (forsta !== 'boende') return [forsta]
  const t = (p.type ?? '').toLowerCase()
  if (['restaurant', 'bar', 'cafe', 'kafe'].includes(t)) return ['boende', 'krog']
  if (t === 'harbor' || t === 'marina') return ['boende', 'hamn']
  return ['boende']
}
