'use client'
import { useEffect } from 'react'
import { arSkrivfalt } from '@/lib/tangentbord'

/**
 * Gör ramen till en telefon med pekskärm: musens tryck räknas som fingret, och ramen blir `px` lägre medan ett
 * skrivfält är aktivt, som när tangentbordet kommer. Med px = 0 ändras ytan aldrig, så att man ser att menyn göms
 * redan av trycket (2026-12-27). Bara förhandsversioner.
 */
export default function Tangentbord({ px, h }: { px: number; h: number }) {
  useEffect(() => {
    const ram = document.querySelector<HTMLIFrameElement>('iframe[data-ram]')
    if (!ram) return
    const kolla = () => window.setTimeout(() => {
      ram.style.height = `${arSkrivfalt(ram.contentDocument?.activeElement as HTMLElement | null) ? h - px : h}px`
    }, 60)
    const finger = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      e.stopImmediatePropagation()
      e.target?.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' }))
    }
    const koppla = () => {
      const w = ram.contentWindow
      if (!w) return
      const media = w.matchMedia.bind(w)
      w.matchMedia = q => q === '(pointer: coarse)' ? { ...media(q), matches: true } : media(q)
      w.addEventListener('pointerup', finger, true)
      w.document.addEventListener('focusin', kolla)
      w.document.addEventListener('focusout', kolla)
    }
    if (ram.contentDocument?.readyState === 'complete') koppla()
    ram.addEventListener('load', koppla)
    return () => ram.removeEventListener('load', koppla)
  }, [px, h])
  return <p style={{ margin: '10px 4px', color: '#aaa', fontSize: 14 }}>{px ? 'Den svarta ytan motsvarar telefonens tangentbord.' : 'Pekskärm utan tangentbord.'}</p>
}
