'use client'
import { useEffect } from 'react'

/**
 * Skrollar sidan i ramen: först `ned` px nedåt, sedan `upp` px uppåt, så att
 * bottenmenyns krympta och hela läge kan fotograferas (2026-12-16). Bara förhandsversioner.
 */
export default function Skroll({ ned, upp, mork }: { ned: number; upp: number; mork?: boolean }) {
  useEffect(() => {
    if (!ned && !mork) return
    const ram = document.querySelector<HTMLIFrameElement>('iframe[data-ram]')
    if (!ram) return
    const kor = () => {
      const w = ram.contentWindow
      if (!w) return
      if (mork) ram.contentDocument?.documentElement.setAttribute('data-theme', 'dark')
      if (!ned) return
      let steg = 0
      const t = window.setInterval(() => {
        steg++
        w.scrollBy(0, ned / 10)
        if (steg >= 10) {
          window.clearInterval(t)
          if (upp) window.setTimeout(() => w.scrollBy(0, -upp), 400)
        }
      }, 40)
    }
    if (ram.contentDocument?.readyState === 'complete') window.setTimeout(kor, 1500)
    else ram.addEventListener('load', () => window.setTimeout(kor, 1500))
  }, [ned, upp, mork])
  return null
}
