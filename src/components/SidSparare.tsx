'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { noteraSida } from '@/lib/franRutt'

/** Minns föregående sida i fliken (för "Tillbaka till rutten"). Ritar inget. */
export default function SidSparare() {
  const pathname = usePathname()
  useEffect(() => { if (pathname) noteraSida(pathname) }, [pathname])
  return null
}
