'use client'
/**
 * Vald båttyp, sparad i webbläsaren (2026-12-30). Samma mönster som
 * egenHojd.ts: första ritningen ger segelbåt, så server och webbläsare ritar
 * samma sak, och den sparade båttypen läses direkt efteråt.
 *
 * VARFÖR: den som har valt motorbåt på en tur fick välja om på nästa tur
 * (MÄTT 2026-12-30 av en oberoende granskning). Valet gäller på tursidorna.
 * Ruttplaneraren har sitt eget val och läser inte det här än.
 */
import { useCallback, useEffect, useState } from 'react'
import type { BoatProfile } from './routeTime'

const NYCKEL = 'svalla:battyp:v1'
const HANDELSE = 'svalla:battyp'
const FORVALD: BoatProfile = 'segel'

/** Tolkar det som ligger sparat. Allt annat än en känd båttyp ger förvalet. */
export function tolkaBattyp(ra: string | null): BoatProfile {
  return ra === 'segel' || ra === 'motor' || ra === 'kajak' ? ra : FORVALD
}

// Går det inte att spara (privat läge) gäller valet tills sidan laddas om.
let osparad: BoatProfile | null = null

/** Den båttyp som gäller nu: den som inte gick att spara, annars den sparade. */
export function sparadBattyp(): BoatProfile {
  if (osparad) return osparad
  try { return tolkaBattyp(window.localStorage.getItem(NYCKEL)) } catch { return FORVALD }
}

/** Sparar båttypen. Går det inte gäller den ändå, tills sidan laddas om eller nästa val går att spara. */
export function sparaBattyp(ny: BoatProfile): void {
  try { window.localStorage.setItem(NYCKEL, ny); osparad = null } catch { osparad = ny }
}

export function useEgenBattyp(): [BoatProfile, (profil: BoatProfile) => void] {
  const [profil, setProfil] = useState<BoatProfile>(FORVALD)
  useEffect(() => {
    const uppdatera = () => setProfil(sparadBattyp())
    uppdatera()
    window.addEventListener(HANDELSE, uppdatera)
    window.addEventListener('storage', uppdatera)
    return () => {
      window.removeEventListener(HANDELSE, uppdatera)
      window.removeEventListener('storage', uppdatera)
    }
  }, [])
  const satt = useCallback((ny: BoatProfile) => {
    sparaBattyp(ny)
    setProfil(ny)
    window.dispatchEvent(new Event(HANDELSE))
  }, [])
  return [profil, satt]
}
