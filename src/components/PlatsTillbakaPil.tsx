'use client'
import { useEffect, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { gaTillbakaTillRutten, knappText, lasFranRutt, type FranRutt } from '@/lib/franRutt'

/**
 * Platssidans pil uppe till vänster. Säger var man kom ifrån ("‹ Rutten",
 * "‹ Sök", "‹ Ornö" ...) och tar en tillbaka dit, till samma ställe (Tom
 * 2026-12-14: "Rätta alla först"). Kom man hit på annat sätt, t.ex. med en
 * direktlänk, står det "Utforska" och pilen går dit, som förut.
 */
/** Långa sidnamn kortas med … så att pilen inte breder ut sig över bilden. */
const PIL_TEXT = { display: 'inline-block', maxWidth: '9.5em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const

export default function PlatsTillbakaPil({ className, style }: { className?: string; style?: CSSProperties }) {
  const pathname = usePathname()
  const router = useRouter()
  const [fran, setFran] = useState<FranRutt | null>(null)

  useEffect(() => {
    setFran(lasFranRutt(pathname))
  }, [pathname])

  const knapp = fran ? knappText(fran) : knappText({ etikett: 'Utforska' })

  return (
    <Link
      href="/upptack"
      aria-label={knapp.namn}
      title={knapp.namn}
      className={`${className ?? ''} bild-knapp-text`}
      style={style}
      onClick={e => {
        if (!fran) return
        e.preventDefault()
        gaTillbakaTillRutten(fran, url => router.push(url))
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
      </svg>
      <span style={PIL_TEXT}>{knapp.text}</span>
    </Link>
  )
}
