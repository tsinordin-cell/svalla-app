'use client'
/**
 * Båtens höjd per båttyp, sparad i webbläsaren. Samma mönster som egenFart.ts:
 * första ritningen ger förvald höjd, så server och webbläsare ritar samma sak,
 * och den sparade höjden läses direkt efteråt.
 */
import { useCallback, useEffect, useState } from 'react'
import { FORVALD_HOJD_M, giltigHojd } from './batHojd'
import type { BoatProfile } from './routeTime'

const NYCKEL = 'svalla:bathojd:v1'
const HANDELSE = 'svalla:bathojd'

export type Hojd = Record<BoatProfile, number>

/** Tolkar det som ligger sparat. Allt som inte är en giltig höjd faller bort. */
export function tolkaHojd(ra: string | null): Hojd {
  const hojd: Hojd = { ...FORVALD_HOJD_M }
  if (!ra) return hojd
  try {
    const d = JSON.parse(ra) as Record<string, unknown> | null
    if (d && typeof d === 'object') {
      for (const p of Object.keys(FORVALD_HOJD_M) as BoatProfile[]) {
        const v = giltigHojd(p, d[p])
        if (v !== null) hojd[p] = v
      }
    }
  } catch { /* trasigt värde: förvald höjd */ }
  return hojd
}

// Går det inte att spara (privat läge) gäller höjden tills sidan laddas om.
let osparad: Hojd | null = null

function las(): Hojd {
  if (osparad) return osparad
  try { return tolkaHojd(window.localStorage.getItem(NYCKEL)) } catch { return { ...FORVALD_HOJD_M } }
}

export function useEgenHojd(): [Hojd, (profil: BoatProfile, m: number) => void] {
  const [hojd, setHojd] = useState<Hojd>({ ...FORVALD_HOJD_M })
  useEffect(() => {
    const uppdatera = () => setHojd(las())
    uppdatera()
    window.addEventListener(HANDELSE, uppdatera)
    window.addEventListener('storage', uppdatera)
    return () => {
      window.removeEventListener(HANDELSE, uppdatera)
      window.removeEventListener('storage', uppdatera)
    }
  }, [])
  const satt = useCallback((profil: BoatProfile, m: number) => {
    const v = giltigHojd(profil, m)
    if (v === null) return
    const ny = { ...las(), [profil]: v }
    // osparad nollställs när det går att spara igen: annars låg ett gammalt
    // värde kvar över det sparade tills sidan laddades om (granskning 2026-12-30).
    try { window.localStorage.setItem(NYCKEL, JSON.stringify(ny)); osparad = null } catch { osparad = ny }
    setHojd(ny)
    window.dispatchEvent(new Event(HANDELSE))
  }, [])
  return [hojd, satt]
}
