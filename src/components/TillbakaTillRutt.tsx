'use client'
import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { gaTillbakaTillRutten, lasFranRutt, type FranRutt } from '@/lib/franRutt'

/**
 * "‹ Rutten" uppe till vänster i öns toppbild. Syns bara när sidan innan i
 * fliken var ruttsidan man tryckte på ön från (Tom 2026-12-14). Annars ritas
 * ingenting och sidan ser ut som förut.
 */
export default function TillbakaTillRutt({ className, radKlass }: { className?: string; radKlass?: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const [fran, setFran] = useState<FranRutt | null>(null)

  useEffect(() => {
    setFran(lasFranRutt(pathname))
  }, [pathname])

  if (!fran) return null

  return (
    <div className={radKlass}>
    <button
      type="button"
      className={className}
      aria-label="Tillbaka till rutten"
      onClick={() => gaTillbakaTillRutten(fran, url => router.push(url))}
    >
      <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2.6} aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
      </svg>
      <span>Rutten</span>
    </button>
    </div>
  )
}
