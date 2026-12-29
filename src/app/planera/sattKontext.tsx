'use client'
/**
 * Vilket färdsätt som är valt på Planera (2026-12-17, Färja och buss). Delas av
 * växeln i heron (Fardsatt) och de färdiga turerna under, så att turerna leder
 * till båtguiden med Egen båt och till resesidan med Färja och buss.
 * Utan provider (andra förhandsvisningar) gäller Egen båt, som förut.
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import type { MalIVal } from './KollektivFranTill'
import type { Vaderort } from '@/lib/vaderort'

export type Satt = 'bat' | 'farja'

type Varde = {
  satt: Satt; setSatt: (s: Satt) => void; mal: MalIVal[]
  /** Vald start, för väderraden (2026-12-29). Null när ingen är vald. */
  vaderort: Vaderort | null; setVaderort: (o: Vaderort | null) => void
}

const Kontext = createContext<Varde>({ satt: 'bat', setSatt: () => {}, mal: [], vaderort: null, setVaderort: () => {} })

export function SattProvider({ start, mal, children }: { start: Satt; mal: MalIVal[]; children: ReactNode }) {
  // Utan mål finns inget att välja, och Egen båt gäller.
  const [satt, setSatt] = useState<Satt>(mal.length > 0 ? start : 'bat')
  const [vaderort, setVaderort] = useState<Vaderort | null>(null)
  return <Kontext.Provider value={{ satt, setSatt, mal, vaderort, setVaderort }}>{children}</Kontext.Provider>
}

export function useSatt(): Varde {
  return useContext(Kontext)
}
