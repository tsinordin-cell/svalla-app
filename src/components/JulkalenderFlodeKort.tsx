'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { kalenderPagar, oppnaLuckor } from '@/lib/julkalender'
import { track } from '@/lib/analytics-events'

/**
 * Julkalendern i flödet för inloggade, 1–24 december (2026-11-12).
 * Där de inloggade faktiskt är varje dag. ?julkalender=1 visar det i förväg.
 *
 * 2026-12-09 (Tom: "lägg den under samma banner som I vinter, den tar för
 * mycket plats däruppe"): inget eget stort kort längre, utan första kortet
 * i raden "I vinter" (VinterIFlodet, propen `forst`), i samma stil som de
 * andra korten där, men med samma paketikon som förut. Samma länk och
 * samma mätning som förut.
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
      {/* Samma paketikon som förut (Tom 2026-12-09: "behålla samma ikon"),
          i samma höjd som ikonrutorna i raden (30 px). */}
      <div style={{ width: 30, height: 30, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden>
        <svg width="23" height="30" viewBox="0 0 44 58" aria-hidden="true">
          <rect x="6" y="22" width="32" height="30" rx="3" fill="#c0392b" />
          <rect x="4" y="16" width="36" height="9" rx="2" fill="#d94a3a" />
          <rect x="19" y="16" width="6" height="36" fill="#f2c230" />
          <path d="M22 16 C14 6 8 12 16 16 M22 16 C30 6 36 12 28 16" stroke="#f2c230" strokeWidth="3" fill="none" />
          <text x="22" y="45" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff" fontFamily="Georgia">{dag}</text>
        </svg>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)', lineHeight: 1.25 }}>Svallas julkalender</div>
        <div style={{ fontSize: 11.5, color: 'var(--txt2)', lineHeight: 1.35, marginTop: 1 }}>Lucka {dag} är öppen. Dagens skärgårdstips väntar på dig.</div>
      </div>
      <span style={{ color: 'var(--txt3)', fontSize: 14, flexShrink: 0 }} aria-hidden>›</span>
    </Link>
  )
}
