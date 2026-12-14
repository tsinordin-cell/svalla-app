'use client'
import { useEffect, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { gaTillbakaTillRutten, knappText, lasFranRutt, type FranRutt } from '@/lib/franRutt'

/**
 * Platssidans pil uppe till vänster. Går till Utforska som förut. Kom man
 * hit direkt från en rutt står "Rutten" bredvid pilen, och den går tillbaka
 * till rutten (Tom 2026-12-14: ingen flytande knapp över innehållet).
 */
export default function PlatsTillbakaPil({ className, style }: { className?: string; style?: CSSProperties }) {
  const pathname = usePathname()
  const router = useRouter()
  const [fran, setFran] = useState<FranRutt | null>(null)

  useEffect(() => {
    setFran(lasFranRutt(pathname))
  }, [pathname])

  const knapp = fran ? knappText(fran) : null
  const etikett = knapp ? knapp.namn : 'Tillbaka till Utforska'

  return (
    <Link
      href="/upptack"
      aria-label={etikett}
      title={etikett}
      className={fran ? `${className ?? ''} bild-knapp-text` : className}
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
      {knapp && <span>{knapp.text}</span>}
    </Link>
  )
}
