'use client'
/**
 * Vilket färdsätt som är valt på Planera (2026-12-17, Färja och buss). Delas av
 * växeln i heron (Fardsatt) och de färdiga turerna under, så att turerna leder
 * till båtguiden med Egen båt och till resesidan med Färja och buss.
 * Utan provider (andra förhandsvisningar) gäller Egen båt, som förut.
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import type { MalIVal } from './KollektivFranTill'

export type Satt = 'bat' | 'farja'

type Varde = { satt: Satt; setSatt: (s: Satt) => void; mal: MalIVal[] }

const Kontext = createContext<Varde>({ satt: 'bat', setSatt: () => {}, mal: [] })

export function SattProvider({ start, mal, children }: { start: Satt; mal: MalIVal[]; children: ReactNode }) {
  // Utan mål finns inget att välja, och Egen båt gäller.
  const [satt, setSatt] = useState<Satt>(mal.length > 0 ? start : 'bat')
  return <Kontext.Provider value={{ satt, setSatt, mal }}>{children}</Kontext.Provider>
}

export function useSatt(): Varde {
  return useContext(Kontext)
}
