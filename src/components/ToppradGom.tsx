'use client'
import { useEffect, useRef } from 'react'

/**
 * Toppraden glider undan när man skrollar ner och kommer tillbaka när man
 * skrollar upp (Tom 2026-11-25: "mindre menyer och mer app"). Samma regel som
 * de flytande klockorna i Nav.tsx: 24 px nedåt gömmer, 12 px uppåt visar, och
 * överst på sidan syns raden alltid.
 *
 * Renderas inuti <header className="app-topbar"> och sätter klassen
 * app-topbar--gomd på den (globals.css). Raden göms inte medan notisrutan är
 * öppen, och visas igen om något i den får tangentbordsfokus.
 *
 * app-topbar--forbi sätts när den mörka ytan överst (vågen, eller Profilens yta) har
 * skrollat förbi telefonens klocka. Då tar globals.css bort det mörkblå bandet bakom
 * klockan i hemskärmsappen, så att sidan går ända upp (Tom 2026-12-25, Flöde: "blått
 * däruppe, när det ska vara fullscreen").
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
    const overst = (y: number) => { if (stor) rad.classList.toggle('app-topbar--overst', y < 24) }
    overst(window.scrollY)
    // En smal rad med titel är mörkblå även skrollad, och där får bandet stå kvar tills raden gömts.
    const ljusSkrollad = stor || rad.classList.contains('app-topbar--profil')
    const forbi = () => {
      const yta = document.querySelector<HTMLElement>('[data-topprad-mork-yta], .app-topbar-vag')
      const bage = Number(yta?.dataset.toppradMorkYta) || 0
      // 24 px: ovanför siffrorna i klockan.
      // scrollY: på dator är vågen dold och mäter 0, och en vriden surfplatta stod kvar i skrollat läge överst.
      const borta = !!yta && window.scrollY >= 24 && yta.getBoundingClientRect().bottom - bage <= 24
      rad.classList.toggle('app-topbar--forbi', borta && (ljusSkrollad || rad.classList.contains('app-topbar--gomd')))
    }
    forbi()
    const onScroll = () => {
      const y = window.scrollY, d = y - senast
      senast = y
      overst(y)
      if (y < 24) { ack = 0; visa(); forbi(); return }
      ack = (ack > 0) === (d > 0) ? ack + d : d
      if (ack > 24) {
        if (!rad.querySelector('[aria-expanded="true"]')) rad.classList.add('app-topbar--gomd')
      } else if (ack < -12) visa()
      forbi()
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    rad.addEventListener('focusin', visa)
    return () => {
      window.removeEventListener('scroll', onScroll)
      rad.removeEventListener('focusin', visa)
      visa()
      rad.classList.remove('app-topbar--forbi')
    }
  }, [])

  return <span ref={ref} hidden />
}
