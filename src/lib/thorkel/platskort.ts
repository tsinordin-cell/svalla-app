/**
 * Platskorten under Thorkels svar (svarsstil B, Toms val 2026-12-12).
 *
 * Korten byggs ur platserna som Thorkel länkar i sitt svar, i den ordning han
 * nämner dem, och fylls med Svallas egna uppgifter: foto, betyg, öppettider och
 * bokningslänk. Modellen skriver alltså inget på korten; det som står där kommer
 * direkt ur databasen.
 *
 * Kartan visas bara när två eller fler kort har koordinater (Toms spärr: vid ett
 * enda ställe tar kartan bara plats). Ett ställe utan foto får sin kategoris ikon
 * i stället för en tom ruta (Toms andra spärr).
 */
import { platsKategori, type PlatsKategori } from '@/lib/platskategori'

export const MAX_PLATSKORT = 6

export type PlatskortRad = {
  id: string
  slug: string | null
  name: string | null
  type: string | null
  categories: string[] | null
  island: string | null
  image_url: string | null
  google_rating: number | string | null
  google_ratings_total: number | null
  booking_url: string | null
  opening_hours: string | null
  phone?: string | null
  contact_phone?: string | null
  latitude: number | null
  longitude: number | null
}

export type Platskort = {
  id: string
  namn: string
  ort: string | null
  kategori: PlatsKategori
  /** Sidan på Svalla. */
  lank: string
  bild: string | null
  /** Google-betyg med decimalkomma, t.ex. "4,4", eller null. */
  betyg: string | null
  antalOmdomen: number | null
  /** Öppettiderna ordagrant ur Svallas data, kortade; null när de saknas. */
  oppettider: string | null
  bokning: string | null
  /** Telefonnummer för tel:-länk, bara siffror och plus; null när det saknas. */
  telefon: string | null
  /** Boende bokas, krogar bokar man bord på. */
  bokasSomBoende: boolean
  lat: number | null
  lng: number | null
}

const PLATSLANK = /svalla\.se\/(?:upptack|platser)\/([0-9a-f-]{36})/gi
const BOENDETYPER = new Set(['hotel', 'hostel', 'cabin', 'camping'])

/** Platsernas id i den ordning svaret länkar dem, utan dubbletter. */
export function lankadePlatsIdn(text: string, max = MAX_PLATSKORT): string[] {
  const idn: string[] = []
  for (const m of text.matchAll(PLATSLANK)) {
    const id = m[1]!.toLowerCase()
    if (!idn.includes(id)) idn.push(id)
    if (idn.length >= max) break
  }
  return idn
}

function kort(text: string, max: number): string {
  const ren = text.replace(/\s+/g, ' ').trim()
  return ren.length > max ? `${ren.slice(0, max - 1).trimEnd()}…` : ren
}

function betygText(v: number | string | null): string | null {
  const n = typeof v === 'string' ? Number(v) : v
  if (n == null || !Number.isFinite(n) || n <= 0) return null
  return n.toFixed(1).replace('.', ',')
}

/** "+46 303 612 12" blir "+4630361212". Annat än ett rimligt nummer ger null. */
function telefonLank(nr: string | null): string | null {
  const ren = (nr ?? '').replace(/[\s\-()]/g, '')
  return /^\+?\d{6,15}$/.test(ren) ? ren : null
}

/** Bygger korten i svarets ordning. Rader som inte finns (dolda eller borttagna) hoppas över. */
export function byggPlatskort(idn: readonly string[], rader: readonly PlatskortRad[]): Platskort[] {
  const efterId = new Map(rader.map(r => [r.id.toLowerCase(), r]))
  const ut: Platskort[] = []
  for (const id of idn) {
    const r = efterId.get(id)
    if (!r || !r.name?.trim()) continue
    const bild = r.image_url?.trim()
    ut.push({
      id: r.id,
      namn: r.name.trim(),
      ort: r.island?.trim() || null,
      kategori: platsKategori({ name: r.name, type: r.type, categories: r.categories }),
      lank: `/upptack/${r.slug || r.id}`,
      bild: bild && /^https:\/\//.test(bild) ? bild : null,
      betyg: betygText(r.google_rating),
      antalOmdomen: r.google_ratings_total && r.google_ratings_total > 0 ? r.google_ratings_total : null,
      oppettider: r.opening_hours?.trim() ? kort(r.opening_hours, 90) : null,
      bokning: r.booking_url?.trim() && /^https?:\/\//.test(r.booking_url.trim()) ? r.booking_url.trim() : null,
      telefon: telefonLank(r.contact_phone ?? r.phone ?? null),
      bokasSomBoende: BOENDETYPER.has(r.type ?? ''),
      lat: typeof r.latitude === 'number' ? r.latitude : null,
      lng: typeof r.longitude === 'number' ? r.longitude : null,
    })
  }
  return ut
}

/** Spärren för kartan: minst två kort med koordinater. */
export function visaKarta(kort: readonly Platskort[]): boolean {
  return kort.filter(k => k.lat != null && k.lng != null).length >= 2
}
