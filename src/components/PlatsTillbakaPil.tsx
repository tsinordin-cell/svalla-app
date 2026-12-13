'use client'
import { useEffect, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { gaTillbakaTillRutten, lasFranRutt, type FranRutt } from '@/lib/franRutt'

/**
 * Platssidans pil uppe till vänster. Utseendet är detsamma som förut. Pilen
 * går till Utforska, utom när man kommit hit från en rutt i samma flik: då
 * går den tillbaka till rutten (Tom 2026-12-13).
 */
export default function PlatsTillbakaPil({ className, style }: { className?: string; style?: CSSProperties }) {
  const pathname = usePathname()
  const router = useRouter()
  const [fran, setFran] = useState<FranRutt | null>(null)

  useEffect(() => {
    setFran(lasFranRutt(pathname))
  }, [pathname])

  const etikett = fran ? 'Tillbaka till rutten' : 'Tillbaka till Utforska'

  return (
    <Link
      href="/upptack"
      aria-label={etikett}
      title={etikett}
      className={className}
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
    </Link>
  )
}
