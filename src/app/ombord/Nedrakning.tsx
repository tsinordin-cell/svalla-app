'use client'
import { useEffect, useState } from 'react'
import type { Sprak } from './data'
import { omTid } from './linje'

const RUBRIK: Record<Sprak, string> = { sv: 'Nästa historia om', en: 'Next story in', de: 'Nächste Geschichte in' }

/** Tiden till nästa historia, i minuter och sekunder, som tickar ner medan han är tyst. */
export default function Nedrakning({ till, nu, sprak }: { till: number; nu: () => number; sprak: Sprak }) {
  const [kvar, setKvar] = useState(() => Math.ceil((till - nu()) * 60))
  useEffect(() => {
    const rakna = () => setKvar(Math.ceil((till - nu()) * 60))
    rakna()
    const id = window.setInterval(rakna, 250)
    return () => window.clearInterval(id)
  }, [till, nu])
  if (kvar <= 5) return <>{omTid(0, sprak)}</>
  const klocka = `${Math.floor(kvar / 60)}:${String(kvar % 60).padStart(2, '0')}`
  return <>{RUBRIK[sprak]} <span role="timer" aria-live="off" style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{klocka}</span></>
}
