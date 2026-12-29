'use client'

/**
 * Thorkel på varje ö (Max idé 2026-12-29): en liten Thorkel står på varje ö på
 * kartan. Ett tryck ger enklaste vägen dit och en kort historia.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import { useDragbartArk } from '@/app/planera/[id]/dragbartArk'
import Flikar from '../Flikar'
import { Laddar } from '../ikoner'
import { OB_CSS } from '../stil'

const OmbordKarta = dynamic(() => import('../OmbordKarta'), { ssr: false, loading: () => <Laddar /> })

export type Kort = {
  slug: string; namn: string; lat: number; lng: number; historia: string
  vag: { satt: string; fran: string; tid: string }
  foto: { url: string; kalla: string; text: string } | null
}

export default function OarVy({ kort }: { kort: Kort[] }) {
  const [vald, setVald] = useState<string | null>(null)
  const arkRef = useRef<HTMLDivElement>(null)
  const titelRef = useRef<HTMLDivElement>(null)
  const { lage, satt: sattArk, tackt } = useDragbartArk(arkRef, titelRef)
  const k = kort.find(x => x.slug === vald) ?? null

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    if (arkRef.current) arkRef.current.scrollTop = 0
  }, [vald])
  const valj = (slug: string | null) => { setVald(slug); sattArk('start') }

  return (
    <div className="ob">
      <style>{OB_CSS}</style>
      <div className="ob-grid under-klockan">
        <div className="ob-karta" style={tackt === null ? undefined : { '--lyft': `${tackt}px` } as CSSProperties}>
          <div className="ob-kartyta">
            <OmbordKarta nalar={kort.map(x => ({ id: x.slug, namn: x.namn, lat: x.lat, lng: x.lng, lage: x.slug === vald ? 'nu' : 'vantar' }))}
              bat={null} vy={k ? { typ: 'plats', lat: k.lat, lng: k.lng, zoom: 11.6 } : { typ: 'allt' }} tackt={tackt ?? 0}
              luftTopp={k ? 96 : 60} luftHoger={k?.foto && window.innerWidth < 900 ? 104 : 0} onNal={valj} foljText={k ? `Visa ${k.namn}` : 'Visa alla öar'} etikett="Karta med Thorkel på öarna" />
          </div>
          <div className="ob-glas">
            {k
              ? <button type="button" className="ob-rund" aria-label="Alla öar" onClick={() => valj(null)}><Icon name="x" size={18} stroke={2.4} /></button>
              : <Link href="/" prefetch={false} className="ob-rund" aria-label="Till startsidan"><Icon name="chevronLeft" size={18} stroke={2.4} /></Link>}
            <Flikar vald="oar" />
          </div>
          {k?.foto && (
            <figure className="ob-vykort" key={k.slug}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={k.foto.url} alt="" />
              <figcaption>{k.namn}</figcaption>
            </figure>
          )}
        </div>

        <div className="ob-ark" ref={arkRef} data-lage={lage} onClick={lage === 'karta' ? () => sattArk('start') : undefined}>
          <button type="button" className="ob-handtag" aria-label={lage === 'karta' ? 'Visa Thorkel' : 'Visa hela kartan'}
            onClick={e => { e.stopPropagation(); window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); sattArk(lage === 'karta' ? 'start' : 'karta') }} />
          <div className="ob-topp" ref={titelRef}>
            <span className="ob-figur"><ThorkelAvatar size={60} priority /></span>
            {k
              ? <div><h1>{k.namn}</h1><p className="ob-under">Thorkel visar vägen och berättar</p></div>
              : <div><h1>Thorkel på varje ö</h1><p className="ob-under">Tryck på honom på kartan</p></div>}
          </div>
          <div className="ob-innehall">
            {k ? (
              <div key={k.slug} className="ob-kliv">
                <dl className="ob-fakta">
                  <div><dt>Enklaste vägen dit</dt><dd>{k.vag.satt.includes(' från ') ? k.vag.satt : `${k.vag.satt} från ${k.vag.fran}`}{k.vag.tid && <>. <b>{k.vag.tid}</b></>}</dd></div>
                  <div><dt>Kort historia</dt><dd>{k.historia}</dd></div>
                </dl>
                <Link href={`/o/${k.slug}`} prefetch={false} className="ob-start" style={{ textDecoration: 'none' }}>Allt om {k.namn}<Icon name="arrowRight" size={18} stroke={2.4} /></Link>
                <button type="button" className="ob-start ob-start-ljus" onClick={() => valj(null)}>Visa alla öar</button>
                {k.foto && <p className="ob-fin">Foto: <a href={k.foto.kalla} target="_blank" rel="noopener noreferrer">{k.foto.text}</a></p>}
              </div>
            ) : (
              <>
                <ul className="ob-lista" style={{ marginTop: 14 }}>
                  {kort.map(x => (
                    <li key={x.slug}>
                      <button type="button" className="ob-rad" onClick={() => valj(x.slug)}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {x.foto ? <img src={x.foto.url.replace(/\/\d+px-/, '/330px-')} alt="" loading="lazy" /> : <span className="ob-ikon"><Icon name="island" size={26} /></span>}
                        <span className="ob-rad-namn">{x.namn}<small>{x.vag.satt}{x.vag.tid && `, ${x.vag.tid}`}</small></span>
                        <Icon name="chevronRight" size={18} stroke={2.2} />
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="ob-fin">Förslag från Svalla. Texterna är desamma som på öarnas egna sidor.</p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
