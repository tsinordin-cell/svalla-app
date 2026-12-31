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
import { hamtaRutor, skapaScen, varmUpp, type Nal, type Sankt, type Scen, type Vy } from './scen'
import { Farja } from './ikoner'
import { ljusUte, valtLjus } from './ljus'
import type { Bat } from './typer'
import type { Sprak } from './data'
import { VAXHOLM } from './linjer'
import type { Linje } from './linjetyp'

/** Så lång är övergången mellan två kartor. Samma tid står i stil.ts. */
const TONA_MS = 350

// Kartmotorn och kartstilen börjar laddas redan här, före den första ritningen.
if (typeof window !== 'undefined') { hamtaMaplibre().catch(() => {}); varmUpp() }

type Props = {
  nalar: Nal[]
  bat: MutableRefObject<Bat> | null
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
  sprak?: Sprak
  /** Fylls med en fråga till kartan: är allt som syns just nu hämtat? */
  laddad?: MutableRefObject<(() => boolean) | null>
  /** Kartan syns. Då är nätet ledigt för resten. */
  onKlar?: () => void
}

const UTAN_KARTA = {
  sv: 'Den här webbläsaren saknar stöd för kartgrafik. Thorkel går att lyssna på ändå.',
  en: 'This browser cannot draw the map. You can still listen to Thorkel.',
  de: 'Dieser Browser kann die Karte nicht zeichnen. Thorkel kannst du trotzdem hören.',
} as const

export default function OmbordKarta({ sprak = 'sv', nalar, bat, linje = VAXHOLM, vy, tackt, luftTopp = 60, luftHoger = 0, onNal, foljText, folj, egen, sankt = null, etikett, laddad, onKlar }: Props) {
  const ruta = useRef<HTMLDivElement>(null)
  const scen = useRef<Scen | null>(null)
  const nu = useRef({ nalar, vy, tackt, luftTopp, luftHoger, onNal, onKlar })
  nu.current = { nalar, vy, tackt, luftTopp, luftHoger, onNal, onKlar }
  const [fri, setFri] = useState(false)
  const [fel, setFel] = useState(false)
  const [klar, setKlar] = useState(false)
  /** Kartan som syns. Den ligger kvar tills nästa är helt ritad. */
  const synlig = useRef<{ s: Scen; lager: HTMLElement } | null>(null)
  /** Räknas upp när en ny scen tar över, så att den får veta allt som gäller. */
  const [nr, setNr] = useState(0)
  // Klockan och platsen avgör, inte sajtens tema. Kollas varje minut, så att solen kan gå ned under resan.
  const [, setKoll] = useState(0)
  useEffect(() => { const id = window.setInterval(() => setKoll(n => n + 1), 60_000); return () => window.clearInterval(id) }, [])
  const ljus = valtLjus(window.location.search) ?? (egen ? ljusUte(new Date(), egen.lat, egen.lng) : linje.mork ? 'kvall' : ljusUte(new Date(), linje.lat0, linje.rutt[linje.rutt.length >> 1]![1]))

  // Byts tur eller ljus byggs en ny karta ovanpå den gamla. Den tonas in när den är färdig, så det blir aldrig tomt.
  useEffect(() => {
    let borta = false, s: Scen | null = null
    if (!webglFinns()) { setFel(true); return }
    const lager = document.createElement('div')
    lager.className = 'ob-lager'
    ruta.current!.append(lager)
    synlig.current?.s.frys()
    setFri(false)
    hamtaMaplibre()
      .then(async ML => {
        if (borta || !ruta.current) return
        s = await skapaScen(ML, lager, {
          bat, linje, vy: nu.current.vy, topp: nu.current.luftTopp, botten: nu.current.tackt, ljus,
          vidNal: id => nu.current.onNal(id), vidFri: setFri, vidKlar: () => {
            if (borta || !s) return
            const forra = synlig.current
            synlig.current = { s, lager }
            lager.classList.add('ob-lager-pa')
            // Den gamla tas bort först när den nya täcker helt, även på en telefon som hackar.
            const stada = () => { if (+getComputedStyle(lager).opacity < 1 && lager.isConnected) { window.setTimeout(stada, 100); return } forra?.s.bort(); forra?.lager.remove() }
            window.setTimeout(stada, TONA_MS)
            setKlar(true); nu.current.onKlar?.()
          },
        })
        if (borta) { s.bort(); return }
        scen.current = s
        s.nalar(nu.current.nalar)
        s.vy(nu.current.vy)
        s.luft(nu.current.luftTopp, nu.current.tackt, nu.current.luftHoger)
        setNr(n => n + 1)
      })
      .catch(e => { console.warn('[ombord] kartan gick inte att visa', e); if (!borta && !synlig.current) setFel(true) })
    return () => {
      borta = true
      scen.current = null
      if (synlig.current?.lager !== lager) { s?.bort(); lager.remove() }
    }
  // Allt annat som ändras skickas in nedan.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linje.variantAv ?? linje.id, ljus])
  useEffect(() => () => { synlig.current?.s.bort(); synlig.current?.lager.remove(); synlig.current = null }, [])

  // När sidan är lugn hämtas rutorna för de andra turerna och för vägen framåt.
  useEffect(() => {
    if (!klar || !bat) return
    const a = new AbortController(), r = ruta.current!
    const id = window.setTimeout(() => { hamtaRutor(linje, r.clientWidth, r.clientHeight, nu.current.luftTopp, nu.current.tackt, a.signal).catch(() => {}) }, 2500)
    return () => { window.clearTimeout(id); a.abort() }
  }, [klar, bat, linje])

  const nalNyckel = nalar.map(n => `${n.id}${n.lage}${n.namn}`).join()
  useEffect(() => { scen.current?.nalar(nu.current.nalar) }, [nalNyckel])
  const vyNyckel = JSON.stringify(vy)
  const egenFolj = folj !== undefined
  useEffect(() => { scen.current?.vy(nu.current.vy, egenFolj) }, [vyNyckel, egenFolj])
  const sankNyckel = sankt && JSON.stringify(sankt)
  useEffect(() => { scen.current?.sank(sankNyckel ? JSON.parse(sankNyckel) as Sankt : null) }, [sankNyckel, nr])
  useEffect(() => { scen.current?.folj() }, [folj])
  useEffect(() => { if (laddad) laddad.current = () => scen.current?.laddad() ?? false }, [laddad])
  useEffect(() => { if (egen) scen.current?.egen(egen.lat, egen.lng, egen.kurs) }, [egen, nr])
  useEffect(() => { scen.current?.luft(luftTopp, tackt, luftHoger) }, [luftTopp, tackt, luftHoger])

  if (fel) return <div className="ob-yta"><KartaUtanWebGL text={UTAN_KARTA[sprak]} /></div>
  return (
    <div className={klar ? 'ob-scen ob-scen-klar' : 'ob-scen'} data-ljus={ljus} data-eld={linje.mork || undefined}>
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
