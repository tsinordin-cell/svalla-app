/**
 * GPS, klockslag i Europe/Stockholm och vindetiketter för besökarboten.
 * Standardpunkten är Strömkajen i Stockholm, så skrivbordstest fungerar utan GPS.
 */

import { windDirectionLabel } from '@/lib/weather'
import type { GastKontext, Tidsfonster, VaderLage } from './typer'

export const STOCKHOLM_TZ = 'Europe/Stockholm'

export type ForvalsPlats = {
  id: string
  namn: string
  lat: number
  lng: number
}

/** Kända, fasta testpunkter i Stockholms skärgård. Inte påhittade mätvärden. */
export const FORVALS_PLATSER: ForvalsPlats[] = [
  { id: 'stromkajen', namn: 'Strömkajen, Stockholm', lat: 59.3289, lng: 18.0786 },
  { id: 'vaxholm', namn: 'Vaxholm', lat: 59.4026, lng: 18.353 },
  { id: 'stavsnas', namn: 'Stavsnäs', lat: 59.2886, lng: 18.7142 },
  { id: 'sandhamn', namn: 'Sandhamn', lat: 59.2874, lng: 18.9147 },
  { id: 'nynashamn', namn: 'Nynäshamn', lat: 58.9034, lng: 17.9479 },
]

export const FORVALD_PLATS = FORVALS_PLATSER[0]!

export function giltigLat(n: number): boolean {
  return Number.isFinite(n) && n >= 54 && n <= 72
}

export function giltigLng(n: number): boolean {
  return Number.isFinite(n) && n >= 4 && n <= 32
}

export function stockholmDelar(nu: Date = new Date()): {
  ar: string
  manad: string
  dag: string
  timme: number
  minut: number
  veckodag: string
} {
  const fmt = new Intl.DateTimeFormat('sv-SE', {
    timeZone: STOCKHOLM_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'long',
    hourCycle: 'h23',
  })
  const delar = Object.fromEntries(fmt.formatToParts(nu).map(p => [p.type, p.value]))
  return {
    ar: delar.year ?? '',
    manad: delar.month ?? '',
    dag: delar.day ?? '',
    timme: Number(delar.hour),
    minut: Number(delar.minute),
    veckodag: delar.weekday ?? '',
  }
}

export function tidsfonsterFranTimme(timme: number): Tidsfonster {
  if (timme >= 5 && timme < 10) return 'morgon'
  if (timme >= 10 && timme < 14) return 'lunch'
  if (timme >= 14 && timme < 17) return 'eftermiddag'
  if (timme >= 17 && timme < 22) return 'kvall'
  return 'natt'
}

export function tidText(nu: Date = new Date()): string {
  const d = stockholmDelar(nu)
  const hh = String(d.timme).padStart(2, '0')
  const mm = String(d.minut).padStart(2, '0')
  return `${d.veckodag} ${d.dag}.${d.manad}.${d.ar} klockan ${hh}.${mm}`
}

export function vindFranText(grader: number | null): string | null {
  if (grader === null || !Number.isFinite(grader)) return null
  return windDirectionLabel(grader)
}

export function tomtVader(): VaderLage {
  return {
    kalla: 'saknas',
    tempC: null,
    vindMs: null,
    vindFranGrader: null,
    vindFranText: null,
    symbolText: null,
  }
}

export function byggKontext(opts: {
  lat: number
  lng: number
  platsEtikett: string
  gpsKalla: GastKontext['gpsKalla']
  vader: VaderLage
  nu?: Date
}): GastKontext {
  const nu = opts.nu ?? new Date()
  const delar = stockholmDelar(nu)
  return {
    lat: opts.lat,
    lng: opts.lng,
    platsEtikett: opts.platsEtikett,
    gpsKalla: opts.gpsKalla,
    tidIso: nu.toISOString(),
    tidText: tidText(nu),
    tidsfonster: tidsfonsterFranTimme(delar.timme),
    vader: opts.vader,
  }
}

export function dynamiskaVariabler(k: GastKontext): Record<string, string> {
  return {
    visitor_lat: String(k.lat),
    visitor_lng: String(k.lng),
    visitor_place: k.platsEtikett,
    gps_source: k.gpsKalla,
    local_time: k.tidText,
    time_of_day: k.tidsfonster,
    wind_source: k.vader.kalla,
    wind_speed_ms: k.vader.vindMs === null ? '' : String(k.vader.vindMs),
    wind_from_deg: k.vader.vindFranGrader === null ? '' : String(k.vader.vindFranGrader),
    wind_from_label: k.vader.vindFranText ?? '',
    temperature_c: k.vader.tempC === null ? '' : String(k.vader.tempC),
  }
}
