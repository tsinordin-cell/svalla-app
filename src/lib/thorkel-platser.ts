/**
 * Platslistan som Thorkel får i systemprompten, och kontrollen av länkarna i hans svar.
 *
 * 2026-10-23: Förut hämtade guiden de 80 första platserna i bokstavsordning av ca 700,
 * dolda platser kom med, och varje länk till en platssida (/upptack/<id>) ströks, eftersom
 * kontrollen bara släppte igenom /platser/<id>. Grinda Wärdshus (plats 208 i bokstavsordning)
 * syntes därför aldrig för Thorkel, och hans bokningslänk dit kunde inte finnas.
 * Nu får han alla synliga krogar, kaféer, barer, bastur och boenden som ligger på en ö,
 * sorterade per ö, med bokningslänk och öppettider där de finns.
 */

import { upptackRegion } from '@/lib/upptackRegion'
import { regionEtikett } from '@/lib/regionEtikett'

export type PlatsRad = {
  id: string
  name: string | null
  island: string | null
  type: string | null
  booking_url: string | null
  opening_hours: string | null
  endast_medlemmar: boolean | null
  latitude?: number | null
  longitude?: number | null
  archipelago_region?: string | null
}

/**
 * Platstyper som Thorkel får i sin lista (kolumnen restaurants.type). Vandrarhem, stugor och camping
 * kom förut inte med (STF Utö vandrarhem har typen hostel); camping läggs till enligt Toms beslut 4
 * (mallarnas runda 5, 2026-11-10).
 */
export const THORKEL_PLATSTYPER = ['restaurant', 'cafe', 'bar', 'sauna', 'hotel', 'hostel', 'cabin', 'camping'] as const

const TYPNAMN: Record<string, string> = {
  restaurant: 'krog',
  cafe: 'kafé',
  bar: 'bar',
  sauna: 'bastu',
  hotel: 'boende',
  hostel: 'vandrarhem',
  cabin: 'stugor',
  camping: 'camping',
}

/** Boende bokas, krogar bokar man bord på. */
const BOKAS_SOM_BOENDE = new Set(['hotel', 'hostel', 'cabin', 'camping'])

/** Längsta öppettidstext som tas med per plats; resten kortas med en ellips. */
const MAX_OPPETTIDER = 120

function kort(text: string, max: number): string {
  const ren = text.replace(/\s+/g, ' ').trim()
  return ren.length > max ? `${ren.slice(0, max - 1).trimEnd()}…` : ren
}

/**
 * Regionen som en plats står under i listan. Koordinaten avgör först (samma rutor som /upptack), sedan en ruta för
 * Mälaren, sist regionkoden. Varför (2026-12-12): på en fråga om bastu på västkusten föreslog Thorkel Sandhamn
 * Seglarhotell, och på en fråga om Björkö i Öckerö föreslog han Glamping på Birka i Mälaren. Listan sa inte var
 * platserna låg.
 */
const REGIONNAMN: Record<string, string> = {
  stockholm: 'Stockholms skärgård', goteborg: 'Göteborgs skärgård', bohuslan: 'Bohuslän', halland: 'Hallandskusten',
  aland: 'Åland', oland: 'Öland', gotland: 'Gotland', malaren: 'Mälaren',
}
const REGIONORDNING = ['stockholm', 'malaren', 'goteborg', 'bohuslan', 'halland', 'gotland', 'oland', 'aland']

export function platsRegion(r: Pick<PlatsRad, 'latitude' | 'longitude' | 'archipelago_region'>): string {
  const ruta = upptackRegion({ latitude: r.latitude ?? null, longitude: r.longitude ?? null, archipelago_region: null })
  if (ruta) return REGIONNAMN[ruta]!
  const lat = r.latitude, lng = r.longitude
  if (typeof lat === 'number' && typeof lng === 'number' && lat >= 59.15 && lat <= 59.75 && lng >= 15.9 && lng < 17.6) {
    return REGIONNAMN.malaren!
  }
  const kod = upptackRegion({ archipelago_region: r.archipelago_region ?? null })
  if (kod) return REGIONNAMN[kod]!
  return regionEtikett(r.archipelago_region) ?? 'Övriga platser'
}

function regionsordning(namn: string): number {
  const i = REGIONORDNING.findIndex(k => REGIONNAMN[k] === namn)
  return i === -1 ? REGIONORDNING.length : i
}

export function platsUrl(id: string): string {
  return `https://svalla.se/upptack/${id}`
}

export type Platslista = {
  /** Raderna till systemprompten: en rubrik per region, sedan en plats per rad, sorterade per ö och namn. */
  text: string
  /** Id:n som Thorkel får länka till. */
  idn: Set<string>
  /** Bokningslänkar som Thorkel får visa. */
  bokningslankar: Set<string>
  antal: number
}

/**
 * Bygger Thorkels platslista. Raderna ska redan vara filtrerade på synliga platser
 * (hidden_at is null) och på THORKEL_PLATSTYPER; platser utan ö eller namn hoppas över,
 * eftersom Thorkel väljer platser efter ö.
 */
export function byggPlatslista(rader: PlatsRad[]): Platslista {
  const med = rader
    .filter(r => r.id && r.name?.trim() && r.island?.trim())
    .map(r => ({ r, region: platsRegion(r) }))
    .sort((a, b) =>
      regionsordning(a.region) - regionsordning(b.region) ||
      a.region.localeCompare(b.region, 'sv') ||
      a.r.island!.trim().localeCompare(b.r.island!.trim(), 'sv') ||
      a.r.name!.trim().localeCompare(b.r.name!.trim(), 'sv'))

  const idn = new Set<string>()
  const bokningslankar = new Set<string>()
  const textrader: string[] = []
  let aktuellRegion: string | null = null
  for (const { r, region } of med) {
    if (region !== aktuellRegion) {
      textrader.push(`--- ${region} ---`)
      aktuellRegion = region
    }
    idn.add(r.id)
    const typ = TYPNAMN[r.type ?? ''] ?? 'plats'
    const delar = [`${r.name!.trim()} (${r.island!.trim()}, ${typ}): ${platsUrl(r.id)}`]
    const bokning = r.booking_url?.trim()
    if (bokning) {
      bokningslankar.add(bokning)
      delar.push(`${BOKAS_SOM_BOENDE.has(r.type ?? '') ? 'Boka' : 'Boka bord'}: ${bokning}`)
    }
    const oppet = r.opening_hours?.trim()
    delar.push(oppet ? `Öppettider: ${kort(oppet, MAX_OPPETTIDER)}` : 'Öppettider: saknas')
    if (r.endast_medlemmar) delar.push('Endast för medlemmar')
    textrader.push(delar.join(' · '))
  }

  return { text: textrader.join('\n'), idn, bokningslankar, antal: med.length }
}

/** Instruktionen som står direkt under listan i systemprompten. */
export const PLATSLISTA_REGLER =
  'När du nämner en plats ur listan, länka till platssidan på Svalla. Bokningslänken visas på platsens kort ' +
  'under svaret, så du behöver inte skriva den. Du kan inte boka själv. ' +
  'Öppettiderna i listan är säsongstider ur Svallas platsdata, inte dagens. Ange dem ordagrant som "enligt Svalla", ' +
  'jämför med dagens datum och be användaren ringa innan. Står det "Öppettider: saknas" har du inga tider: säg det och ' +
  'hitta inte på några. Listan är grupperad per region; föreslå bara platser i den region frågan gäller. ' +
  'En plats märkt "Endast för medlemmar" föreslår du bara om användaren är medlem.'

/** Svallas egna sidor som Thorkel alltid får länka till. */
const EGNA_SIDOR = '(planera|karta|resmal|populara-turer|segelrutter|kom-igang|logga-in)'
/**
 * Ösidornas undersidor. De motsvarar mapparna i src/app/o/[slug]/; en ny mapp där måste läggas till här,
 * annars stryks länken tyst (så försvann all länkning till ösidor fram till 2026-09-14).
 */
const O_UNDERSIDOR = '(bad|boende|hamnar|komma-dit|restauranger|aktiviteter|med-barn)'

/**
 * Behåller bara länkar som pekar på något som finns: platssidor ur listan, bokningslänkar ur listan,
 * Svallas egna sidor och ösidor vars slug finns. Andra länkar blir vanlig text (etiketten står kvar).
 */
function utanDiakritNamn(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Om en länketikett och ett platsnamn avser samma ställe ("Möjahallen" och "Möjahallen bastu"). */
export function sammaPlatsnamn(etikett: string, namn: string): boolean {
  const a = utanDiakritNamn(etikett), b = utanDiakritNamn(namn)
  if (!a || !b) return false
  if (a.includes(b) || b.includes(a)) return true
  const ordB = new Set(b.split(' ').filter(o => o.length >= 5))
  return a.split(' ').some(o => ordB.has(o))
}

/**
 * Modellen skriver ibland av ett id fel, så att länken "Roland Svensson Museet" går till en krog
 * i Grebbestad (batteriet 2026-12-13). Stämmer etiketten inte med platsens namn men med exakt en
 * annan plats, pekas länken om dit. Stämmer den inte med någon plats alls (t.ex. "platssidan")
 * lämnas länken som den är.
 */
function rattatPlatsId(id: string, etikett: string, platsNamn: Map<string, string>): string {
  const namn = platsNamn.get(id)
  if (!namn || sammaPlatsnamn(etikett, namn)) return id
  const e = utanDiakritNamn(etikett)
  let traffar = [...platsNamn].filter(([, n]) => utanDiakritNamn(n) === e)
  if (traffar.length === 0) traffar = [...platsNamn].filter(([, n]) => sammaPlatsnamn(etikett, n))
  return traffar.length === 1 ? traffar[0]![0] : id
}

export function rensaLankar(
  text: string,
  tillatet: { platsIdn: Set<string>; bokningslankar: Set<string>; oSlugs: Set<string>; platsNamn?: Map<string, string> },
): string {
  return text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (hel, etikett: string, url: string) => {
    const plats = /^(?:https?:\/\/svalla\.se)?\/(?:platser|upptack)\/([0-9a-f-]+)\/?$/i.exec(url)
    if (plats && tillatet.platsIdn.has(plats[1]!.toLowerCase())) {
      const id = plats[1]!.toLowerCase()
      const ratt = tillatet.platsNamn ? rattatPlatsId(id, etikett, tillatet.platsNamn) : id
      return ratt === id ? hel : `[${etikett}](${platsUrl(ratt)})`
    }
    if (tillatet.bokningslankar.has(url)) return hel
    if (new RegExp(`^https?://svalla\\.se/${EGNA_SIDOR}(/|$|\\?)`, 'i').test(url)) return hel
    if (new RegExp(`^/${EGNA_SIDOR}(/|$|\\?)`, 'i').test(url)) return hel
    const o = new RegExp(`^(?:https?://svalla\\.se)?/o/([a-z0-9-]+)(?:/${O_UNDERSIDOR})?/?$`, 'i').exec(url)
    if (o && tillatet.oSlugs.has(o[1]!.toLowerCase())) return hel
    return etikett
  })
}
