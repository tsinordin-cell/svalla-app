'use client'
import { useSyncExternalStore } from 'react'

/** Om sajten visas i mörkt läge just nu (data-theme på <html>, satt av ThemeProvider). Följer med när temat byts. */
function lyssna(fn: () => void) {
  const obs = new MutationObserver(fn)
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => obs.disconnect()
}

export function useMorktTema(): boolean {
  return useSyncExternalStore(lyssna, () => document.documentElement.getAttribute('data-theme') === 'dark', () => false)
}
