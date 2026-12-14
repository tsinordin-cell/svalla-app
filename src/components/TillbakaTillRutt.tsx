'use client'
import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { gaTillbakaTillRutten, lasFranRutt, type FranRutt } from '@/lib/franRutt'

/**
 * Knappen "Tillbaka till rutten" på ö- och platssidor (Tom 2026-12-13).
 * Syns bara när man kommit hit från en rutt i samma flik; annars ritas
 * ingenting och sidan ser ut som förut. Ligger ovanför menyn i nederkant.
 */
export default function TillbakaTillRutt() {
  const pathname = usePathname()
  const router = useRouter()
  const [fran, setFran] = useState<FranRutt | null>(null)

  useEffect(() => {
    setFran(lasFranRutt(pathname))
  }, [pathname])

  if (!fran) return null

  return (
    <button
      type="button"
      onClick={() => gaTillbakaTillRutten(fran, url => router.push(url))}
      style={{
        position: 'fixed', left: '50%', transform: 'translateX(-50%)',
        bottom: 'calc(var(--nav-h, 0px) + env(safe-area-inset-bottom, 0px) + 16px)',
        zIndex: 850,
        display: 'inline-flex', alignItems: 'center', gap: 8,
        padding: '11px 18px 11px 14px', borderRadius: 999,
        background: 'rgba(10,30,45,0.88)',
        backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
        color: '#fff', fontSize: 14, fontWeight: 700,
        border: '1px solid rgba(255,255,255,0.14)',
        boxShadow: '0 6px 18px rgba(0,0,0,0.28)',
        cursor: 'pointer', whiteSpace: 'nowrap',
        touchAction: 'manipulation',
      }}
    >
      <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2.6} aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
      </svg>
      Tillbaka till rutten
    </button>
  )
}
