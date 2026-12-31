/**
 * Positionen den som tittar redan delar, utan att någonsin fråga om lov
 * (2026-12-29, väderraden på Planera).
 *
 * Webbläsaren svarar på om tillståndet finns (Permissions API). Säger den något
 * annat än ja, eller går det inte att läsa som i äldre Safari, frågar vi inte:
 * getCurrentPosition skulle då visa platsrutan.
 *
 * Har en annan sida på Svalla (Flöde, Utforska, resesidan) nyss fått positionen
 * används den. Den ligger bara i minnet, sparas aldrig och försvinner när sidan
 * laddas om.
 */
export type Position = { lat: number; lng: number }

/** Så länge en position från en annan sida gäller. */
export const POSITION_GILTIG_MS = 30 * 60 * 1000

let senaste: (Position & { tid: number }) | null = null

export function noteraPosition(lat: number, lng: number, nu: number = Date.now()): void {
  if (Number.isFinite(lat) && Number.isFinite(lng)) senaste = { lat, lng, tid: nu }
}

export function senastePosition(nu: number = Date.now()): Position | null {
  if (!senaste || nu - senaste.tid > POSITION_GILTIG_MS) return null
  return { lat: senaste.lat, lng: senaste.lng }
}

/** Webbläsarens svar på om platsen redan är tillåten, annars null. Visar aldrig någon fråga. */
export async function platstillstand(maxMs = 1500): Promise<PermissionStatus | null> {
  try {
    if (typeof navigator === 'undefined' || !navigator.geolocation || !navigator.permissions?.query) return null
    return await Promise.race([
      navigator.permissions.query({ name: 'geolocation' }),
      new Promise<null>(r => setTimeout(() => r(null), maxMs)),
    ])
  } catch {
    return null
  }
}

/** Anropas bara när platstillstand() har svarat granted. Null vid fel. */
export function hamtaTillatenPosition(): Promise<Position | null> {
  return new Promise(r => {
    navigator.geolocation.getCurrentPosition(
      p => {
        noteraPosition(p.coords.latitude, p.coords.longitude)
        r({ lat: p.coords.latitude, lng: p.coords.longitude })
      },
      () => r(null),
      { enableHighAccuracy: false, timeout: 5000, maximumAge: 300_000 },
    )
  })
}
