'use client'
import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { gaTillbakaTillRutten, knappText, lasFranRutt, type FranRutt } from '@/lib/franRutt'

type Reserv = { href: string; text: string; namn: string }

/**
 * Pilen uppe till vänster i öns toppbild. Säger var man kom ifrån ("‹ Rutten",
 * "‹ Öar", "‹ Sök" ...) och tar en tillbaka dit, till samma ställe (Tom
 * 2026-12-14: "Rätta alla först"). Kom man hit på annat sätt, t.ex. med en
 * direktlänk, går pilen till `reserv` (öns region i listan Öar).
 */
/** Långa sidnamn kortas med … så att pilen inte breder ut sig över bilden. */
const PIL_TEXT = { display: 'inline-block', maxWidth: '9.5em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const

export default function TillbakaTillRutt({ className, radKlass, reserv }: { className?: string; radKlass?: string; reserv?: Reserv }) {
  const pathname = usePathname()
  const router = useRouter()
  const [fran, setFran] = useState<FranRutt | null>(null)
  const [klar, setKlar] = useState(false)

  useEffect(() => {
    setFran(lasFranRutt(pathname))
    setKlar(true)
  }, [pathname])

  const pil = (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2.6} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  )

  if (fran) {
    const { text, namn } = knappText(fran)
    return (
      <div className={radKlass}>
        <button type="button" className={className} aria-label={namn} onClick={() => gaTillbakaTillRutten(fran, url => router.push(url))}>
          {pil}
          <span style={PIL_TEXT}>{text}</span>
        </button>
      </div>
    )
  }
  // Reservpilen ritas först när vi vet att man inte kom från en annan sida,
  // så att den inte hinner blinka förbi innan rätt text syns.
  if (!reserv || !klar) return null
  return (
    <div className={radKlass}>
      <a href={reserv.href} className={className} aria-label={reserv.namn}>
        {pil}
        <span style={PIL_TEXT}>{reserv.text}</span>
      </a>
    </div>
  )
}
