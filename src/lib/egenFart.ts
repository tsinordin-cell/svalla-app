'use client'

/**
 * Båtens fart, som användaren själv har ställt in (2026-12-27, Tom: restiden
 * ska inte bygga på ett svagt snitt).
 *
 * VARFÖR. Restiden räknades på en fast fart per båttyp, 5,5 knop för segel.
 * Ingen fast siffra är rätt: en segelbåt gör 4 knop på kryss och 7 på slör,
 * och det beror på båten. MÄTT samma dag: Svallas egna loggade turer räcker
 * inte som underlag (5 turer med fart, 2 av dem segel). Den som vet farten är
 * den som äger båten, så den får ställa in den.
 *
 * Farten sparas på enheten, per båttyp. Den skickas inte till servern och
 * följer inte med till en annan telefon. Utan sparad fart gäller
 * FORVALD_KNOP i routeTime.ts.
 */
import { useCallback, useEffect, useState } from 'react'
import { FARTSTEG, FORVALD_KNOP, type BoatProfile } from './routeTime'

const NYCKEL = 'svalla:fart:v1'
const HANDELSE = 'svalla:fart'

export type Fart = Record<BoatProfile, number>

/** Håller farten inom det som går att välja, på närmaste steg. */
export function giltigFart(profil: BoatProfile, knop: unknown): number | null {
  if (typeof knop !== 'number' || !Number.isFinite(knop)) return null
  const { min, max, steg } = FARTSTEG[profil]
  const v = Math.round(knop / steg) * steg
  return Math.min(max, Math.max(min, Math.round(v * 10) / 10))
}

/** Tolkar det som ligger sparat. Allt som inte är en giltig fart faller bort. */
export function tolkaFart(ra: string | null): Fart {
  const fart: Fart = { ...FORVALD_KNOP }
  if (!ra) return fart
  try {
    const d = JSON.parse(ra) as Record<string, unknown> | null
    if (d && typeof d === 'object') {
      for (const p of Object.keys(FORVALD_KNOP) as BoatProfile[]) {
        const v = giltigFart(p, d[p])
        if (v !== null) fart[p] = v
      }
    }
  } catch { /* trasigt värde: förvald fart */ }
  return fart
}

function las(): Fart {
  try { return tolkaFart(window.localStorage.getItem(NYCKEL)) } catch { return { ...FORVALD_KNOP } }
}

/**
 * Farten per båttyp och en funktion som ändrar den. Första ritningen ger
 * förvald fart, så server och webbläsare ritar samma sak. Den sparade farten
 * läses direkt efteråt.
 */
export function useEgenFart(): [Fart, (profil: BoatProfile, knop: number) => void] {
  const [fart, setFart] = useState<Fart>({ ...FORVALD_KNOP })
  useEffect(() => {
    const uppdatera = () => setFart(las())
    uppdatera()
    window.addEventListener(HANDELSE, uppdatera)
    window.addEventListener('storage', uppdatera)
    return () => {
      window.removeEventListener(HANDELSE, uppdatera)
      window.removeEventListener('storage', uppdatera)
    }
  }, [])
  const satt = useCallback((profil: BoatProfile, knop: number) => {
    const v = giltigFart(profil, knop)
    if (v === null) return
    const ny = { ...las(), [profil]: v }
    try { window.localStorage.setItem(NYCKEL, JSON.stringify(ny)) } catch { /* privat läge: gäller tills sidan laddas om */ }
    setFart(ny)
    window.dispatchEvent(new Event(HANDELSE))
  }, [])
  return [fart, satt]
}
