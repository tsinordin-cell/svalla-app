/**
 * Rankar verifierade platser efter fråga, avstånd, tid på dygnet och
 * eventuell skyddstext som redan står i platsraden.
 */

import { distanceNM } from '@/lib/gps'
import { kategoriFranTyp, tidsfonsterKategorier, typEtikett } from './fraga'
import { skyddstextFranBeskrivning } from './skydd'
import type { GastKategori, GastKontext, GastPlats, PlatsRad, TolkaFraga } from './typer'

export function kmMellan(lat1: number, lng1: number, lat2: number, lng2: number): number {
  return distanceNM(lat1, lng1, lat2, lng2) * 1.852
}

export function platsLank(slug: string | null, id: string): string {
  return `/upptack/${slug || id}`
}

export function tillGastPlats(rad: PlatsRad, kontext: GastKontext | null): GastPlats | null {
  if (!rad.name || rad.latitude === null || rad.longitude === null) return null
  if (!Number.isFinite(rad.latitude) || !Number.isFinite(rad.longitude)) return null
  const kategori = kategoriFranTyp(rad.type, rad.categories, rad.name, rad.description)
  const saknadeFalt: string[] = []
  if (!rad.opening_hours) saknadeFalt.push('öppettider')
  if (!rad.description) saknadeFalt.push('beskrivning')
  if (!rad.island) saknadeFalt.push('ö')
  const avstandKm = kontext
    ? Math.round(kmMellan(kontext.lat, kontext.lng, rad.latitude, rad.longitude) * 10) / 10
    : null
  return {
    id: rad.id,
    slug: rad.slug || rad.id,
    namn: rad.name,
    kategori,
    typEtikett: typEtikett(kategori),
    o: rad.island,
    region: rad.archipelago_region,
    lat: rad.latitude,
    lng: rad.longitude,
    avstandKm,
    beskrivning: rad.description,
    oppettider: rad.opening_hours,
    sasong: rad.seasonality,
    faciliteter: rad.facilities ?? [],
    skyddstext: skyddstextFranBeskrivning(rad.description),
    endastMedlemmar: !!rad.endast_medlemmar,
    webbplats: rad.website,
    bild: rad.image_url,
    lank: platsLank(rad.slug, rad.id),
    saknadeFalt,
  }
}

function namnTraff(plats: GastPlats, sok: string): boolean {
  const n = plats.namn.toLowerCase()
  const s = sok.toLowerCase()
  return n.includes(s) || s.includes(n)
}

function kategoriPassar(plats: GastPlats, onskade: GastKategori[]): boolean {
  if (onskade.length === 0) return true
  return onskade.includes(plats.kategori)
}

export function rankaPlatser(
  rader: PlatsRad[],
  kontext: GastKontext,
  tolkning: TolkaFraga,
  maxAntal = 6,
): GastPlats[] {
  const platser = rader
    .map(r => tillGastPlats(r, kontext))
    .filter((p): p is GastPlats => p !== null)

  const tidsKats = tidsfonsterKategorier(kontext.tidsfonster)
  const onskade = tolkning.kategorier

  const filtrerade = platser.filter(p => {
    if (tolkning.namnSok) return namnTraff(p, tolkning.namnSok)
    if (tolkning.villHaSkydd && !p.skyddstext) return false
    if (onskade.length > 0) return kategoriPassar(p, onskade)
    return true
  })

  const poang = (p: GastPlats): number => {
    let s = 0
    if (tolkning.namnSok && namnTraff(p, tolkning.namnSok)) s += 1000
    if (tolkning.kategorier.includes(p.kategori)) s += 200
    if (tolkning.kategorier.length === 0 && tidsKats.includes(p.kategori)) s += 40
    if (tolkning.villHaSkydd && p.skyddstext) s += 80
    if (p.oppettider) s += 8
    const manad = Number(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', month: 'numeric' }).format(new Date(kontext.tidIso)))
    if (p.sasong === 'summer_only' && (manad < 5 || manad > 9)) s -= 120
    if (p.sasong === 'closed') s -= 200
    const km = p.avstandKm ?? 999
    s += Math.max(0, 80 - km)
    return s
  }

  return filtrerade
    .sort((a, b) => poang(b) - poang(a) || (a.avstandKm ?? 999) - (b.avstandKm ?? 999))
    .slice(0, maxAntal)
}
