'use client'
import { useEffect, type MouseEvent, type ReactNode } from 'react'
import { glomRutten, minnsRutten, tasSkrollForRutt } from '@/lib/franRutt'

/**
 * Runt en lista med öar (Öar-fliken i Planera och sidan Öar). Trycker man på
 * en ö minns vi listan, så att ösidan visar "‹ Öar" uppe till vänster och tar
 * en tillbaka till samma ställe i listan (Tom 2026-12-14: "När jag klickar på
 * en ö här, så finns det inget sätt att komma tillbaka").
 *
 * Listan ritas på servern; den här komponenten lägger bara till ett lyssnande
 * lager runt den och ändrar inget i utseendet.
 */
export default function MinnsOKlick({ children }: { children: ReactNode }) {
  useEffect(() => {
    glomRutten()
    // Tillbaka från en ö: ställ listan där man var. Fliken byts efter att
    // sidan monterats, så webbläsarens egen skrollåterställning hinner inte.
    const s = tasSkrollForRutt(window.location.pathname)
    if (!s?.y) return
    const y = s.y
    const id = requestAnimationFrame(() => {
      window.scrollTo({ top: y })
      setTimeout(() => { if (Math.abs(window.scrollY - y) > 4) window.scrollTo({ top: y }) }, 120)
    })
    return () => cancelAnimationFrame(id)
  }, [])

  function vidKlick(e: MouseEvent<HTMLDivElement>) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = (e.target as HTMLElement).closest('a')
    const href = a?.getAttribute('href')
    if (!href || !href.startsWith('/o/')) return
    minnsRutten(href.split(/[?#]/)[0]!, 'Öar')
  }

  return <div onClickCapture={vidKlick}>{children}</div>
}
