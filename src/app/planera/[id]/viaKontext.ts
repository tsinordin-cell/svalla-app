'use client'

import { createContext, useContext } from 'react'

/**
 * Stoppen som ligger i rutten, som adressens ?via=-del (2026-12-12, Tom valde
 * "Bygg klart först"). PlaneraRouteSection äger valet; Dela och inloggningen
 * i RuttHandlingar läser det här, så att stoppen följer med när man delar
 * rutten eller måste logga in först. Tom sträng när inga stopp är valda.
 */
export const ViaKontext = createContext('')

export function useViaSok(): string {
  return useContext(ViaKontext)
}

/** "?via=1,2" av listans nycklar (s-1, s-2), eller tom sträng. */
export function viaSok(keys: string[]): string {
  return keys.length > 0 ? `?via=${keys.map(k => k.replace(/^s-/, '')).join(',')}` : ''
}
