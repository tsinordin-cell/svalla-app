'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { kalenderPagar, oppnaLuckor } from '@/lib/julkalender'
import { track } from '@/lib/analytics-events'
import Icon from './Icon'

/**
 * Julkalendern i flödet för inloggade, 1–24 december (2026-11-12).
 * Där de inloggade faktiskt är varje dag. ?julkalender=1 visar det i förväg.
 *
 * 2026-12-09 (Tom: "lägg den under samma banner som I vinter, den tar för
 * mycket plats däruppe"): inget eget stort kort längre, utan första kortet
 * i raden "I vinter" (VinterIFlodet, propen `forst`), i samma stil som de
 * andra korten där. Samma länk och samma mätning som förut.
 */
export default function JulkalenderFlodeKort() {
  const [dag, setDag] = useState<number | null>(null)

  useEffect(() => {
    const forhand = new URLSearchParams(window.location.search).get('julkalender') === '1'
    if (kalenderPagar()) setDag(oppnaLuckor())
    else if (forhand) setDag(1)
  }, [])

  // Kortet dyker upp först efter laddning. Då håller webbläsarens snäpp i
  // raden kvar det kort som syntes nyss (Vintertrafiken) och julkalendern
  // hamnar utanför till vänster. Därför rullas raden tillbaka till början.
  const ref = useRef<HTMLAnchorElement>(null)
  useLayoutEffect(() => {
    if (dag !== null) ref.current?.parentElement?.scrollTo({ left: 0 })
  }, [dag])

  if (dag === null) return null

  return (
    <Link
      ref={ref}
      href="/julkalender"
      className="vinter-kort"
      onClick={() => track('julkalender_klick', { plats: 'flode', dag })}
      style={{
        alignItems: 'center', gap: 10,
        padding: '9px 11px', borderRadius: 12,
        background: 'var(--surface)',
        border: '1px solid var(--teal-12)',
        textDecoration: 'none', color: 'inherit',
      }}
    >
      <div style={{
        width: 30, height: 30, flexShrink: 0, borderRadius: 9,
        background: 'var(--teal-10)', color: 'var(--sea)',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      }} aria-hidden>
        <Icon name="calendar" size={16} stroke={1.9} malad />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)', lineHeight: 1.25 }}>Svallas julkalender</div>
        <div style={{ fontSize: 11.5, color: 'var(--txt2)', lineHeight: 1.35, marginTop: 1 }}>Lucka {dag} är öppen. Dagens skärgårdstips väntar på dig.</div>
      </div>
      <span style={{ color: 'var(--txt3)', fontSize: 14, flexShrink: 0 }} aria-hidden>›</span>
    </Link>
  )
}
