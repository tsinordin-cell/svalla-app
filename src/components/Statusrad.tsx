'use client'
import { useEffect, useRef } from 'react'

/**
 * Bandet bakom telefonens klocka i hemskärmsappen (Tom 2026-12-17: "ser väldigt konstigt ut
 * i toppen"). Färgen och när det syns står i globals.css (.statusrad). Här sätts bara
 * data-skrollad på html när sidan inte ligger överst. I en vanlig webbläsare är bandet 0 px
 * högt, och då lyssnar komponenten inte på skroll alls.
 */
export default function Statusrad() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || el.getBoundingClientRect().height === 0) return
    const html = document.documentElement
    const kolla = () => {
      if (window.scrollY > 2) html.setAttribute('data-skrollad', '')
      else html.removeAttribute('data-skrollad')
    }
    kolla()
    window.addEventListener('scroll', kolla, { passive: true })
    return () => { window.removeEventListener('scroll', kolla); html.removeAttribute('data-skrollad') }
  }, [])
  return <div ref={ref} className="statusrad" aria-hidden="true" />
}
