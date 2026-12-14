'use client'
import { useEffect, useRef } from 'react'

/**
 * Flödet (2026-11-25): mäter toppraden och flikraden ovanför den beige toningen och
 * sätter --flode-topp-h på sidan, så att toningen går upp bakom båda raderna
 * (.flode-topp + .feed-ambient-top i globals.css). Renderas inuti .flode-topp;
 * toppraden är elementet strax före. Från 1024 px är toppraden dold och räknas
 * då som 0.
 */
export default function FlodeToppHojd() {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const block = ref.current?.closest<HTMLElement>('.flode-topp')
    const sida = block?.parentElement
    if (!block || !sida) return
    // 2026-12-14 (B2 Havet): mellan toppraden och flikraden ligger havsbandets våg
    // (.app-topbar-vag, negativ marginal nedåt). Räkna båda, med vågens marginal.
    const fore = block.previousElementSibling as HTMLElement | null
    const vag = fore?.classList.contains('app-topbar-vag') ? fore : null
    const topprad = (vag ? vag.previousElementSibling : fore) as HTMLElement | null

    const mat = () => {
      const vagH = vag && vag.offsetHeight > 0
        ? vag.offsetHeight + (parseFloat(getComputedStyle(vag).marginBottom) || 0)
        : 0
      const h = block.offsetHeight + (topprad?.offsetHeight ?? 0) + vagH
      sida.style.setProperty('--flode-topp-h', `${h}px`)
    }
    mat()
    let ro: ResizeObserver | undefined
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(mat)
      ro.observe(block)
      if (topprad) ro.observe(topprad)
      if (vag) ro.observe(vag)
    }
    return () => ro?.disconnect()
  }, [])

  return <span ref={ref} hidden />
}
