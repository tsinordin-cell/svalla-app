'use client'
import { useEffect } from 'react'
import { arSkrivfalt } from '@/lib/tangentbord'

/** Efterliknar telefonens tangentbord: ramen blir `px` lägre medan ett skrivfält är aktivt. Bara förhandsversioner. */
export default function Tangentbord({ px, h }: { px: number; h: number }) {
  useEffect(() => {
    const ram = document.querySelector<HTMLIFrameElement>('iframe[data-ram]')
    if (!ram) return
    const kolla = () => window.setTimeout(() => {
      ram.style.height = `${arSkrivfalt(ram.contentDocument?.activeElement as HTMLElement | null) ? h - px : h}px`
    }, 60)
    const koppla = () => {
      ram.contentDocument?.addEventListener('focusin', kolla)
      ram.contentDocument?.addEventListener('focusout', kolla)
    }
    koppla()
    ram.addEventListener('load', koppla)
    return () => ram.removeEventListener('load', koppla)
  }, [px, h])
  return <p style={{ margin: '10px 4px', color: '#aaa', fontSize: 14 }}>Den svarta ytan motsvarar telefonens tangentbord.</p>
}
