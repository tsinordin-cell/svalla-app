/**
 * Indatakontroll för besökarbotens API. Ogiltiga värden ger 400, aldrig gissning.
 */

import { giltigLat, giltigLng } from './kontext'

export const MAX_FRAGA = 400
export const MAX_PLATSER = 8

export type KoordinatIn = { lat: number; lng: number }

export function lasKoordinat(latRaw: unknown, lngRaw: unknown): KoordinatIn | null {
  const lat = typeof latRaw === 'number' ? latRaw : Number(latRaw)
  const lng = typeof lngRaw === 'number' ? lngRaw : Number(lngRaw)
  if (!giltigLat(lat) || !giltigLng(lng)) return null
  return { lat, lng }
}

export function lasFragaText(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const t = raw.trim()
  if (!t || t.length > MAX_FRAGA) return null
  return t
}

export function lasGpsKalla(raw: unknown): 'gps' | 'forval' | 'valjare' {
  if (raw === 'gps' || raw === 'forval' || raw === 'valjare') return raw
  return 'forval'
}

export function lasPlatsEtikett(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback
  const t = raw.trim()
  if (!t || t.length > 80) return fallback
  return t
}

const VADERSTRECK: Record<string, number> = {
  N: 0, NO: 45, O: 90, SO: 135, S: 180, SV: 225, V: 270, NV: 315,
}

export function lasManuellVind(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw < 360) return raw
  if (typeof raw !== 'string') return null
  const t = raw.trim().toUpperCase()
  if (t in VADERSTRECK) return VADERSTRECK[t]!
  const n = Number(t.replace(',', '.'))
  if (Number.isFinite(n) && n >= 0 && n < 360) return n
  return null
}

export function lasIdEllerSlug(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const t = raw.trim()
  if (!t || t.length > 120) return null
  if (!/^[a-zA-Z0-9åäöÅÄÖ._-]+$/.test(t) && !/^[0-9a-f-]{36}$/i.test(t)) return null
  return t
}

export function lasOSlug(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const t = raw.trim().toLowerCase()
  if (!t || t.length > 60) return null
  if (!/^[a-z0-9-]+$/.test(t)) return null
  return t
}
