'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { noteraKlick, noteraSida, tasSkrollForRutt } from '@/lib/franRutt'

/**
 * Minns föregående sida i fliken och var man kom ifrån när man trycker på en
 * ö eller plats (pilen tillbaka, Tom 2026-12-14: "Rätta alla först"). Kommer
 * man tillbaka med pilen ställs sidan där man var. Ritar inget.
 */
export default function SidSparare() {
  const pathname = usePathname()

  // Varje tryck på en länk till en ö eller plats, var som helst på sajten.
  useEffect(() => {
    const vidKlick = (e: MouseEvent) => { try { noteraKlick(e) } catch { /* ignoreras */ } }
    document.addEventListener('click', vidKlick, true)
    return () => document.removeEventListener('click', vidKlick, true)
  }, [])

  useEffect(() => {
    if (!pathname) return
    noteraSida(pathname)
    // Ruttsidan ställer själv både sidan och panelen.
    if (pathname.startsWith('/planera/')) return
    const lage = tasSkrollForRutt(pathname)
    if (!lage?.y) return
    const y = lage.y
    // Listor som ritas efter att sidan visats (t.ex. Öar-fliken) behöver några
    // försök. Rör man själv sidan slutar vi direkt.
    let avbruten = false
    const avbryt = () => { avbruten = true }
    const handelser = ['wheel', 'touchstart', 'keydown'] as const
    handelser.forEach(h => window.addEventListener(h, avbryt, { passive: true, once: true }))
    const stall = () => { if (!avbruten && Math.abs(window.scrollY - y) > 4) window.scrollTo({ top: y }) }
    const raf = requestAnimationFrame(stall)
    const tider = [120, 300, 600, 1000].map(ms => setTimeout(stall, ms))
    const slut = setTimeout(() => handelser.forEach(h => window.removeEventListener(h, avbryt)), 1100)
    return () => {
      cancelAnimationFrame(raf)
      tider.forEach(clearTimeout)
      clearTimeout(slut)
      handelser.forEach(h => window.removeEventListener(h, avbryt))
    }
  }, [pathname])

  return null
}
