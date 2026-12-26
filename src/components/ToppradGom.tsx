'use client'
import { useEffect, useRef } from 'react'
import { arNyaHemskarmsappen } from '@/lib/klockstyrning'

/**
 * Toppraden glider undan när man skrollar ner och kommer tillbaka när man
 * skrollar upp (Tom 2026-11-25: "mindre menyer och mer app"). Samma regel som
 * de flytande klockorna i Nav.tsx: 24 px nedåt gömmer, 12 px uppåt visar, och
 * överst på sidan syns raden alltid.
 *
 * Renderas inuti <header className="app-topbar"> och sätter klassen
 * app-topbar--gomd på den (globals.css). Raden göms inte medan notisrutan är
 * öppen, och visas igen om något i den får tangentbordsfokus.
 */
export default function ToppradGom() {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const rad = ref.current?.closest<HTMLElement>('header')
    if (!rad) return

    let senast = window.scrollY, ack = 0
    const visa = () => rad.classList.remove('app-topbar--gomd')
    // B2 (2026-12-14): överst på sidan är loggan stor (app-topbar--overst), annars smal rad.
    const stor = rad.classList.contains('app-topbar--stor')
    // I hemskärmsappen når havet upp bakom telefonens klocka. Så länge vågen syns nedanför den håller
    // sig raden undan, så att havet följer fingret hela vägen: annars låg den ljusa frostningen ovanpå
    // det blå. I en webbläsare och på äldre iOS gäller bara 24 px.
    const nyApp = arNyaHemskarmsappen()
    const havKvar = () => {
      const klocka = nyApp && stor ? document.querySelector<HTMLElement>('.statusrad')?.offsetHeight ?? 0 : 0
      const vag = klocka ? document.querySelector('.app-topbar-vag')?.getBoundingClientRect() : undefined
      return !!vag && vag.height > 0 && vag.bottom - 16 > klocka * 0.35
    }
    const gom = () => { if (!rad.querySelector('[aria-expanded="true"]')) rad.classList.add('app-topbar--gomd') }
    const onScroll = () => {
      const y = window.scrollY, d = y - senast
      senast = y
      // Utseendet byts inte medan raden glider undan: då hade den blinkat till.
      if (y >= 24 && havKvar()) { ack = 0; gom(); return }
      if (stor) rad.classList.toggle('app-topbar--overst', y < 24)
      if (y < 24) { ack = 0; visa(); return }
      ack = (ack > 0) === (d > 0) ? ack + d : d
      if (ack > 24) gom()
      else if (ack < -12) visa()
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    rad.addEventListener('focusin', visa)
    return () => {
      window.removeEventListener('scroll', onScroll)
      rad.removeEventListener('focusin', visa)
      visa()
    }
  }, [])

  return <span ref={ref} hidden />
}
