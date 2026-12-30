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
import { skapaScen, varmUpp, type Nal, type Sankt, type Scen, type Vy } from './scen'
import { Farja } from './ikoner'
import { ljusUte, valtLjus } from './ljus'
import type { Bat } from './typer'
import { VAXHOLM } from './linjer'
import type { Linje } from './linjetyp'

// Kartmotorn och kartstilen börjar laddas redan här, före den första ritningen.
if (typeof window !== 'undefined') { hamtaMaplibre().catch(() => {}); varmUpp() }

type Props = {
  nalar: Nal[]
  bat: MutableRefObject<Bat> | null
  /** Byts linjen måste kartan få en ny key: scenen byggs en gång. */
  linje?: Linje
  vy: Vy
  /** Så mycket av kartans nederkant panelen täcker, i pixlar. */
  tackt: number
  luftTopp?: number
  /** Plats för vykortet i högra kanten, i pixlar. */
  luftHoger?: number
  onNal: (id: string) => void
  foljText: string
  /** Räknas upp när kameran ska ta över igen. Utan den följer kameran varje ny vy. */
  folj?: number
  /** Egen båt utan linje: var telefonen är och vart den är på väg. */
  egen?: { lat: number; lng: number; kurs: number } | null
  /** Det som sjunker i vattnet medan svaret berättas. */
  sankt?: Sankt | null
  etikett: string
  /** Kartan syns. Då är nätet ledigt för resten. */
  onKlar?: () => void
}

export default function OmbordKarta({ nalar, bat, linje = VAXHOLM, vy, tackt, luftTopp = 60, luftHoger = 0, onNal, foljText, folj, egen, sankt = null, etikett, onKlar }: Props) {
  const ruta = useRef<HTMLDivElement>(null)
  const scen = useRef<Scen | null>(null)
  const nu = useRef({ nalar, vy, tackt, luftTopp, luftHoger, onNal, onKlar })
  nu.current = { nalar, vy, tackt, luftTopp, luftHoger, onNal, onKlar }
  const [fri, setFri] = useState(false)
  const [fel, setFel] = useState(false)
  const [klar, setKlar] = useState(false)
  // Klockan och platsen avgör, inte sajtens tema. Kollas varje minut, så att solen kan gå ned under resan.
  const plats = useRef<[number, number]>([linje.lat0, linje.rutt[linje.rutt.length >> 1]![1]])
  if (egen) plats.current = [egen.lat, egen.lng]
  const ute = () => valtLjus(window.location.search) ?? ljusUte(new Date(), ...plats.current)
  const [ljus, setLjus] = useState(ute)
  useEffect(() => { const id = window.setInterval(() => setLjus(ute()), 60_000); return () => window.clearInterval(id) }, [])
  useEffect(() => { scen.current?.ljus(ljus) }, [ljus, klar])

  useEffect(() => {
    let borta = false
    if (!webglFinns()) { setFel(true); return }
    hamtaMaplibre()
      .then(async ML => {
        if (borta || !ruta.current) return
        const s = await skapaScen(ML, ruta.current, {
          bat, linje, vy: nu.current.vy, topp: nu.current.luftTopp, botten: nu.current.tackt, ljus,
          vidNal: id => nu.current.onNal(id), vidFri: setFri, vidKlar: () => { setKlar(true); nu.current.onKlar?.() },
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
  const egenFolj = folj !== undefined
  useEffect(() => { scen.current?.vy(nu.current.vy, egenFolj) }, [vyNyckel, egenFolj])
  const sankNyckel = sankt && JSON.stringify(sankt)
  useEffect(() => { scen.current?.sank(sankNyckel ? JSON.parse(sankNyckel) as Sankt : null) }, [sankNyckel, klar])
  useEffect(() => { scen.current?.folj() }, [folj])
  useEffect(() => { if (egen) scen.current?.egen(egen.lat, egen.lng, egen.kurs) }, [egen, klar])
  useEffect(() => { scen.current?.luft(luftTopp, tackt, luftHoger) }, [luftTopp, tackt, luftHoger])

  if (fel) return <div className="ob-yta"><KartaUtanWebGL text="Den här webbläsaren saknar stöd för kartgrafik. Thorkel går att lyssna på ändå." /></div>
  return (
    <div className={klar ? 'ob-scen ob-scen-klar' : 'ob-scen'} data-ljus={ljus}>
      {/* Klassen här får inte ändras: kartmotorn lägger sina egna på samma ruta. */}
      <div ref={ruta} className="ob-yta" role="region" aria-label={etikett} />
      <div className="ob-himmel" aria-hidden>
        <span className="ob-moln" /><span className="ob-moln ob-moln-2" />
        <span className="ob-masar">{[0, 1, 2].map(i => <svg key={i} viewBox="0 0 24 12" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round"><path d="M1 8Q6.5 0 12 8Q17.5 0 23 8" /></svg>)}</span>
      </div>
      {!klar && <Farja />}
      <div className="ob-kallor" dangerouslySetInnerHTML={{ __html: BASKARTA_ATTR }} />
      {fri && <button type="button" className="ob-folj" onClick={() => scen.current?.folj()}>{foljText}</button>}
    </div>
  )
}
