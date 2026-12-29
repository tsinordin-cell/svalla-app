'use client'

/**
 * Ramen runt scenen (scen.ts): laddar kartmotorn, följer React och visar
 * källorna. Sidans egen karta, delar inga lager med sajtens andra kartor.
 */
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef, useState, type MutableRefObject } from 'react'
import { hamtaMaplibre } from '@/app/upptack/maplibre'
import { webglFinns } from '@/lib/kartskydd'
import { BASKARTA_ATTR } from '@/lib/baskarta'
import KartaUtanWebGL from '@/components/KartaUtanWebGL'
import { skapaScen, type Nal, type Scen, type Vy } from './scen'
import type { Bat } from './typer'

type Props = {
  nalar: Nal[]
  bat: MutableRefObject<Bat> | null
  vy: Vy
  /** Så mycket av kartans nederkant panelen täcker, i pixlar. */
  tackt: number
  luftTopp?: number
  /** Plats för vykortet i högra kanten, i pixlar. */
  luftHoger?: number
  onNal: (id: string) => void
  foljText: string
  etikett: string
}

export default function OmbordKarta({ nalar, bat, vy, tackt, luftTopp = 60, luftHoger = 0, onNal, foljText, etikett }: Props) {
  const ruta = useRef<HTMLDivElement>(null)
  const scen = useRef<Scen | null>(null)
  const nu = useRef({ nalar, vy, tackt, luftTopp, luftHoger, onNal })
  nu.current = { nalar, vy, tackt, luftTopp, luftHoger, onNal }
  const [fri, setFri] = useState(false)
  const [fel, setFel] = useState(false)
  const [klar, setKlar] = useState(false)

  useEffect(() => {
    let borta = false
    if (!webglFinns()) { setFel(true); return }
    hamtaMaplibre()
      .then(async ML => {
        if (borta || !ruta.current) return
        const s = await skapaScen(ML, ruta.current, {
          bat, vy: nu.current.vy, topp: nu.current.luftTopp, botten: nu.current.tackt,
          vidNal: id => nu.current.onNal(id), vidFri: setFri, vidKlar: () => setKlar(true),
        })
        if (borta) { s.bort(); return }
        scen.current = s
        s.nalar(nu.current.nalar)
        s.vy(nu.current.vy)
        s.luft(nu.current.luftTopp, nu.current.tackt, nu.current.luftHoger)
      })
      .catch(e => { console.warn('[ombord] kartan gick inte att visa', e); if (!borta) setFel(true) })
    return () => { borta = true; scen.current?.bort(); scen.current = null }
  // Scenen byggs en gång. Allt som ändras skickas in nedan.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const nalNyckel = nalar.map(n => `${n.id}${n.lage}${n.namn}`).join()
  useEffect(() => { scen.current?.nalar(nu.current.nalar) }, [nalNyckel])
  const vyNyckel = JSON.stringify(vy)
  useEffect(() => { scen.current?.vy(nu.current.vy) }, [vyNyckel])
  useEffect(() => { scen.current?.luft(luftTopp, tackt, luftHoger) }, [luftTopp, tackt, luftHoger])

  if (fel) return <div className="ob-yta"><KartaUtanWebGL text="Den här webbläsaren saknar stöd för kartgrafik. Thorkel går att lyssna på ändå." /></div>
  return (
    <div className={klar ? 'ob-scen ob-scen-klar' : 'ob-scen'}>
      {/* Klassen här får inte ändras: kartmotorn lägger sina egna på samma ruta. */}
      <div ref={ruta} className="ob-yta" role="region" aria-label={etikett} />
      <div className="ob-himmel" aria-hidden>
        <span className="ob-moln" /><span className="ob-moln ob-moln-2" />
        <span className="ob-masar">{[0, 1, 2].map(i => <svg key={i} viewBox="0 0 24 12" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round"><path d="M1 8Q6.5 0 12 8Q17.5 0 23 8" /></svg>)}</span>
      </div>
      {!klar && (
        <div className="ob-laddar" role="status" aria-label="Kartan laddas"><div className="ob-gung"><b /><b /><b />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/kreativ/scen-angbat.webp" alt="" /></div></div>
      )}
      <div className="ob-kallor" dangerouslySetInnerHTML={{ __html: BASKARTA_ATTR }} />
      {fri && <button type="button" className="ob-folj" onClick={() => scen.current?.folj()}>{foljText}</button>}
    </div>
  )
}
