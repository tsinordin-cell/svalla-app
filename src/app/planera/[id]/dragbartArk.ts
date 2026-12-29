'use client'

/**
 * Panelen på ruttsidan går att dra ner, så att kartan fyller skärmen (Tom
 * 2026-12-29: "man ser mycket mindre av kartan nu").
 *
 * Kartan ligger still bakom i full höjd. Från startläget och uppåt är panelen
 * vanlig sida som skrollas av telefonen själv, med dess egen tröghet. Bara det
 * nedersta steget, startläge till helkarta och tillbaka, sköts här. Riktningen
 * avgörs på första rörelsen: låter man den gå till webbläsaren går den inte
 * att ta tillbaka, och tar man den dör den vanliga skrollen.
 *
 * På dator (900 px och bredare) står kartan och panelen bredvid varandra och
 * inget av det här gäller.
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

export type ArkLage = 'start' | 'karta'

/** Så här fort, i pixlar per millisekund, räknas som ett svep. */
const SVEP = 0.4

/** Vart panelen ska när man släpper. `y` är hur långt ner den är dragen, `max` är helkartan. */
export function slapp(y: number, max: number, fart: number): ArkLage {
  if (fart > SVEP) return 'karta'
  if (fart < -SVEP) return 'start'
  return y > max / 2 ? 'karta' : 'start'
}

/** Tar vi första rörelsen, eller ska webbläsaren skrolla? */
export function tarRorelsen(lage: ArkLage, skrollad: boolean, dx: number, dy: number): boolean {
  if (skrollad || Math.abs(dx) > Math.abs(dy)) return false
  return lage === 'karta' || dy > 0
}

const arDator = () => window.matchMedia('(min-width:900px)').matches

export function useDragbartArk(arkRef: RefObject<HTMLDivElement | null>, titelRef: RefObject<HTMLElement | null>) {
  const [lage, setLage] = useState<ArkLage>('start')
  const lageRef = useRef<ArkLage>('start')
  /** Hur mycket av kartans nederkant panelen täcker, i pixlar. null innan sidan är mätt. */
  const [tackt, setTackt] = useState<number | null>(null)

  /** Panelens överkant i startläget och hur långt ner den går. */
  const mat = useCallback(() => {
    const ark = arkRef.current, titel = titelRef.current, karta = ark?.previousElementSibling as HTMLElement | null
    if (!ark || !titel || !karta) return null
    const hojd = karta.offsetHeight
    const topp = hojd + parseFloat(getComputedStyle(ark).marginTop)
    // Panelens luft nertill är menyn, telefonens nederkant och 32 px.
    const meny = parseFloat(getComputedStyle(ark).paddingBottom) - 32
    const synligt = titel.offsetTop + titel.offsetHeight + 14
    return { hojd, topp, max: Math.max(0, window.innerHeight - meny - synligt - topp) }
  }, [arkRef, titelRef])

  const satt = useCallback((nytt: ArkLage) => {
    const ark = arkRef.current, m = mat()
    if (!ark || !m) return
    const dator = arDator()
    const l = dator ? 'start' : nytt
    ark.style.transition = ''
    ark.style.transform = l === 'karta' ? `translateY(${m.max}px)` : ''
    lageRef.current = l
    setLage(l)
    setTackt(dator ? 0 : Math.max(0, m.hojd - m.topp - (l === 'karta' ? m.max : 0)))
  }, [arkRef, mat])

  useEffect(() => {
    const ark = arkRef.current
    if (!ark) return
    satt('start')

    let drag: { x: number; y: number; bas: number; max: number; tar: boolean | null; nu: number; prov: Array<[number, number]> } | null = null

    const ner = (e: TouchEvent) => {
      const m = mat()
      if (e.touches.length !== 1 || arDator() || !m) { drag = null; return }
      const t = e.touches[0]!
      const bas = lageRef.current === 'karta' ? m.max : 0
      drag = { x: t.clientX, y: t.clientY, bas, max: m.max, tar: null, nu: bas, prov: [[e.timeStamp, t.clientY]] }
    }
    const flytta = (e: TouchEvent) => {
      if (!drag || e.touches.length !== 1) return
      const t = e.touches[0]!
      const dx = t.clientX - drag.x, dy = t.clientY - drag.y
      if (drag.tar === null) {
        if (dx === 0 && dy === 0) return
        drag.tar = tarRorelsen(lageRef.current, window.scrollY > 0, dx, dy)
        if (drag.tar) ark.style.transition = 'none'
      }
      if (!drag.tar) return
      if (e.cancelable) e.preventDefault()
      drag.nu = Math.min(drag.max, Math.max(0, drag.bas + dy))
      ark.style.transform = `translateY(${drag.nu}px)`
      drag.prov = [...drag.prov.slice(-4), [e.timeStamp, t.clientY]]
    }
    const upp = () => {
      const d = drag
      drag = null
      if (!d?.tar) return
      const [t0, y0] = d.prov[0]!, [t1, y1] = d.prov[d.prov.length - 1]!
      // Nästa bildruta: annars hinner inte övergången slås på före flytten.
      requestAnimationFrame(() => satt(slapp(d.nu, d.max, t1 > t0 ? (y1 - y0) / (t1 - t0) : 0)))
    }
    // Skrollas sidan på annat sätt (mus, tangentbord, uppläsare) ska panelen inte stå kvar nere.
    const skroll = () => { if (window.scrollY > 0 && lageRef.current === 'karta') satt('start') }
    let bredd = window.innerWidth
    const storlek = () => {
      // Safaris adressfält ändrar bara höjden. Då ska kartan inte hoppa.
      if (window.innerWidth === bredd && lageRef.current === 'start') return
      bredd = window.innerWidth
      satt(lageRef.current)
    }
    ark.addEventListener('touchstart', ner, { passive: true })
    ark.addEventListener('touchmove', flytta, { passive: false })
    ark.addEventListener('touchend', upp)
    ark.addEventListener('touchcancel', upp)
    window.addEventListener('scroll', skroll, { passive: true })
    window.addEventListener('resize', storlek)
    return () => {
      ark.removeEventListener('touchstart', ner)
      ark.removeEventListener('touchmove', flytta)
      ark.removeEventListener('touchend', upp)
      ark.removeEventListener('touchcancel', upp)
      window.removeEventListener('scroll', skroll)
      window.removeEventListener('resize', storlek)
    }
  }, [arkRef, mat, satt])

  return { lage, satt, tackt }
}
