'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { oversikt } from './linje'
import type { Linje } from './linjetyp'
import { ljusUte, valtLjus } from './ljus'
import { STILL, STILL_PX, stillUrl } from './stillbilder'

/** Kartan som bild, precis där den riktiga kartan kommer. Den ligger under och täcks när kartan är helt ritad. */
export default function Stillbild({ linje, topp, botten }: { linje: Linje; topp: number; botten: number }) {
  return <Kartbild id={linje.variantAv ?? linje.id} linje={linje} zoom={(w, h) => oversikt(linje, w, h, topp, botten).z} topp={topp} botten={botten} />
}

/** `linje` avgör bara ljuset: solen går inte ned samtidigt överallt, och Resan 1719 är alltid mörk. */
export function Kartbild({ id, linje, zoom, topp, botten }: { id: string; linje: Linje; zoom: (w: number, h: number) => number; topp: number; botten: number }) {
  const ram = useRef<HTMLDivElement>(null)
  const [matt, setMatt] = useState<{ w: number; h: number } | null>(null)
  const [inne, setInne] = useState(false)
  useEffect(() => {
    const r = ram.current!
    const mat = () => setMatt({ w: r.clientWidth, h: r.clientHeight })
    mat()
    const o = new ResizeObserver(mat)
    o.observe(r)
    return () => o.disconnect()
  }, [])
  const still = STILL[id]
  let bild: { src: string; style: CSSProperties } | null = null
  if (matt && still && matt.w > 0) {
    const px = STILL_PX * 2 ** (zoom(matt.w, matt.h) - still.z)
    bild = {
      src: stillUrl(id, valtLjus(window.location.search) ?? (linje.mork ? 'kvall' : ljusUte(new Date(), linje.lat0, linje.rutt[linje.rutt.length >> 1]![1]))),
      style: { width: px, height: px, left: matt.w / 2 - px / 2, top: topp + (matt.h - topp - botten) / 2 - px / 2 },
    }
  }
  return (
    <div ref={ram} className={inne ? 'ob-still ob-still-inne' : 'ob-still'} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {bild && <img src={bild.src} alt="" fetchPriority="high" style={bild.style} onLoad={() => setInne(true)} />}
    </div>
  )
}
