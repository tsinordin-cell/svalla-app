'use client'
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

/**
 * Bandet bakom telefonens klocka i hemskärmsappen (Tom 2026-12-17: "ser väldigt konstigt ut
 * i toppen"). Färgen står i globals.css (.statusrad). Överst på sidan är bandet synligt med en hel
 * färg, eftersom iOS tonar klockans yta efter det. I en vanlig webbläsare är bandet 0 px högt.
 *
 * Tom 2026-12-25 (Flöde): "blått däruppe, när det ska vara fullscreen". På sidor med egen mörk topp
 * (.under-klockan--mork: forumets trådar och listor, platssidorna) åker bandet undan när toppen
 * skrollat förbi klockan. Sidor med den gemensamma toppraden gör samma sak i ToppradGom.tsx.
 */
export default function Statusrad() {
  const ref = useRef<HTMLDivElement>(null)
  const path = usePathname()

  useEffect(() => {
    const band = ref.current
    if (!band || !window.matchMedia('(display-mode: standalone)').matches) return
    const uppdatera = () => {
      const topp = document.querySelector('.under-klockan--mork')
      // 24 px: ovanför siffrorna i klockan, samma gräns som i ToppradGom.tsx.
      band.classList.toggle('statusrad--undan', !!topp && window.scrollY >= 24 && topp.getBoundingClientRect().bottom <= 24)
    }
    uppdatera()
    window.addEventListener('scroll', uppdatera, { passive: true })
    return () => {
      window.removeEventListener('scroll', uppdatera)
      band.classList.remove('statusrad--undan')
    }
  }, [path])

  return <div ref={ref} className="statusrad" aria-hidden="true" />
}
