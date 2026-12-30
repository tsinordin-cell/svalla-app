'use client'

/**
 * Thorkel på bryggan (Claes idé 2026-12-29): en QR kod på anslagstavlan på varje
 * brygga. Den som kliver i land får öns historia och tre annonser från företag
 * på ön. Annonserna är exempel. Inget företag har sagt ja till något.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import { useDragbartArk } from '@/app/planera/[id]/dragbartArk'
import Flikar from '../Flikar'
import { GRINDA, GRINDA_MER, GRINDA_PLATS as PLATS, QR, QR_RUTOR } from '../data'
import { Laddar, PlayIkon, StoppIkon } from '../ikoner'
import { skrift } from '../linje'
import { las, tyst } from '../rost'
import { OB_CSS } from '../stil'

const OmbordKarta = dynamic(() => import('../OmbordKarta'), { ssr: false, loading: () => <Laddar /> })

/** Samma punkt som i src/lib/islandCoords.ts. */
const ANNONSER = [
  { ikon: 'paddle', namn: 'Hyr kajak', text: 'Paddla runt ön' },
  { ikon: 'compass', namn: 'Guidad tur', text: 'Gå med någon som kan ön' },
  { ikon: 'fire', namn: 'Bastuflotte', text: 'Basta på vattnet' },
] as const

export default function GrindaVy() {
  const [spelar, setSpelar] = useState(false)
  const [mening, setMening] = useState<number | null>(null)
  const [vald, setVald] = useState<string | null>(null)
  const arkRef = useRef<HTMLDivElement>(null)
  const titelRef = useRef<HTMLDivElement>(null)
  const { lage, satt: sattArk, tackt } = useDragbartArk(arkRef, titelRef)
  useEffect(() => tyst, [])

  const stopp = () => { setSpelar(false); setMening(null) }
  const lyssna = () => {
    if (spelar) { tyst(); stopp(); return }
    setSpelar(true)
    las({ nyckel: 'sv-grinda', rader: GRINDA, sprak: 'sv', ljud: true, vidMening: setMening, klar: stopp })
  }

  return (
    <div className="ob">
      <style>{OB_CSS}</style>
      <div className="ob-grid under-klockan">
        <div className="ob-karta" style={tackt === null ? undefined : { '--lyft': `${tackt}px` } as CSSProperties}>
          <div className="ob-kartyta">
            <OmbordKarta nalar={[{ id: 'grinda', namn: 'Grinda', ...PLATS, lage: 'nu' }]} bat={null} vy={{ typ: 'plats', ...PLATS, zoom: 13.1 }}
              tackt={tackt ?? 0} onNal={lyssna} foljText="Visa Grinda" etikett="Karta över Grinda" />
          </div>
          <div className="ob-glas">
            <Link href="/" prefetch={false} className="ob-rund" aria-label="Till startsidan"><Icon name="chevronLeft" size={18} stroke={2.4} /></Link>
            <Flikar vald="grinda" />
          </div>
        </div>

        <div className="ob-ark" ref={arkRef} data-lage={lage} onClick={lage === 'karta' ? () => sattArk('start') : undefined}>
          <button type="button" className="ob-handtag" aria-label={lage === 'karta' ? 'Visa Thorkel' : 'Visa hela kartan'}
            onClick={e => { e.stopPropagation(); window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); sattArk(lage === 'karta' ? 'start' : 'karta') }} />
          <div className="ob-topp" ref={titelRef}>
            <span className={spelar ? 'ob-figur ob-pratar' : 'ob-figur'}><ThorkelAvatar size={60} talking={spelar} priority /><span aria-hidden><i /><i /><i /><i /></span></span>
            <div><h1>Välkommen till Grinda</h1><p className="ob-under">Thorkel berättar när du kliver i land</p></div>
          </div>
          <div className="ob-innehall">
            <p className="ob-text" aria-live={mening === null ? 'polite' : 'off'}><span key={mening ?? 'vila'}>{skrift(GRINDA[mening ?? 1] ?? '', 'sv')}</span></p>
            <div className="ob-strack" aria-hidden>{GRINDA.map((_, i) => <i key={i} className={mening !== null && i <= mening ? 'pa' : undefined} />)}</div>
            <button type="button" className="ob-start" onClick={lyssna}>{spelar ? <StoppIkon /> : <PlayIkon />}{spelar ? 'Stoppa' : 'Lyssna på Thorkel'}</button>

            <h2>Boka på ön</h2>
            <ul className="ob-lista">
              {ANNONSER.map(a => (
                <li key={a.namn}>
                  <button type="button" className="ob-rad" aria-expanded={vald === a.namn} onClick={() => setVald(v => (v === a.namn ? null : a.namn))}>
                    <span className="ob-ikon"><Icon name={a.ikon} size={26} malad /></span>
                    <span className="ob-rad-namn">{a.namn}<small>{a.text}</small><small className="ob-annons">Annons, exempel</small></span>
                    <Icon name="chevronRight" size={18} stroke={2.2} style={{ transform: vald === a.namn ? 'rotate(90deg)' : undefined, transition: 'transform .2s' }} />
                  </button>
                  {vald === a.namn && <div className="ob-ruta">Här öppnas företagets egen bokning.</div>}
                </li>
              ))}
            </ul>

            <h2>För dig som vill veta mer</h2>
            <dl className="ob-siffror ob-siffror-o">
              {GRINDA_MER.siffror.map(([namn, tal]) => <div key={namn}><dt>{namn}</dt><dd>{tal}</dd></div>)}
            </dl>
            <ol className="ob-tid">
              {GRINDA_MER.tid.map(([ar, rubrik, text]) => (
                <li key={ar}><span>{ar}</span><h3>{rubrik}</h3><p>{text}</p></li>
              ))}
            </ol>
            <p className="ob-fin ob-kallrad">{GRINDA_MER.notis}<br />Källor: {GRINDA_MER.kallor.map(([namn, lank], i) => (
              <span key={lank}>{i > 0 && ', '}<a href={lank} target="_blank" rel="noopener noreferrer">{namn}</a></span>
            ))}.</p>

            <h2>Mer om ön</h2>
            <ul className="ob-lista">
              <li>
                <Link href="/o/grinda" prefetch={false} className="ob-rad">
                  <span className="ob-ikon"><Icon name="island" size={26} /></span>
                  <span className="ob-rad-namn">Allt om Grinda<small>Öns sida på Svalla</small></span>
                  <Icon name="chevronRight" size={18} stroke={2.2} />
                </Link>
              </li>
            </ul>

            <h2>Skylten på bryggan</h2>
            <div className="ob-skylt">
              <svg viewBox={`0 0 ${QR_RUTOR} ${QR_RUTOR}`} role="img" aria-label="QR kod till Grinda på svalla.se" shapeRendering="crispEdges"><path d={QR} fill="black" /></svg>
              <div><strong>Hör Thorkel berätta om Grinda</strong><span>Rikta kameran mot koden. Ingen app behövs.</span></div>
            </div>
            <p className="ob-fin">Förslag från Svalla. Annonserna är exempel och inget företag är med än. Thorkels röst är gjord med AI. Koden går till Grindas sida på svalla.se.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
