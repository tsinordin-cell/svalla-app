'use client'

/** Öarna längs hela kusten. Ett tryck på ett ansikte, och Thorkel berättar direkt. Ingen tur behövs. */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import { useDragbartArk } from '@/app/planera/[id]/dragbartArk'
import { Laddar, PlayIkon, StoppIkon } from '../ikoner'
import { Kartbild } from '../Stillbild'
import { fotoUrl, ryms, skrift, storText, vykortUrl } from '../linje'
import { las, tyst, vack } from '../rost'
import { VAXHOLM } from '../linjer'
import { OB_CSS } from '../stil'
import { KUSTER, kustFor, type Kust } from './kust'
import type { Berattelse } from './oar'

const OmbordKarta = dynamic(() => import('../OmbordKarta'), { ssr: false, loading: () => <Laddar /> })

export default function SverigeVy({ oar }: { oar: Berattelse[] }) {
  const [vald, setVald] = useState<string | null>(null)
  /** Kusten som syns. Hela Skandinavien på en gång gör ansiktena till en klump långt från sina öar. */
  const [kust, setKust] = useState<Kust>('stockholm')
  const [folj, setFolj] = useState(0)
  const [mening, setMening] = useState(0)
  const [pratar, setPratar] = useState(false)
  const arkRef = useRef<HTMLDivElement>(null)
  const titelRef = useRef<HTMLDivElement>(null)
  const { lage, satt: sattArk, tackt } = useDragbartArk(arkRef, titelRef)
  const k = oar.find(x => x.id === vald) ?? null

  useEffect(() => tyst, [])
  const upp = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    if (arkRef.current) arkRef.current.scrollTop = 0
  }, [])
  const stopp = () => { tyst(); setPratar(false) }
  const beratta = (o: Berattelse) => {
    setMening(o.fran)
    setPratar(true)
    vack()
    las({
      nyckel: `o-${o.id}`, fil: o.ljud, rader: o.rader, sprak: 'sv', ljud: true, fran: o.ljud.tider[o.fran],
      hopp: o.hopp.map(([fran, till]) => [fran, till ?? Infinity]), vidMening: n => setMening(Math.max(o.fran, n)), klar: () => setPratar(false),
    })
  }
  const valj = (id: string) => {
    if (id === vald && pratar) { stopp(); return }
    const o = oar.find(x => x.id === id)!
    setVald(id)
    setKust(kustFor(o))
    setFolj(n => n + 1)
    sattArk('start')
    upp()
    beratta(o)
  }
  const alla = () => { stopp(); setVald(null); setFolj(n => n + 1); sattArk('start'); upp() }
  const har = oar.filter(o => kustFor(o) === kust)

  return (
    <div className="ob">
      <style>{OB_CSS}</style>
      <div className="ob-grid under-klockan">
        <div className="ob-karta" style={tackt === null ? undefined : { '--lyft': `${tackt}px` } as CSSProperties}>
          <div className="ob-kartyta">
            <Kartbild id="stockholm" linje={VAXHOLM} zoom={(w, h) => ryms(oar.filter(o => kustFor(o) === 'stockholm').map(o => [o.lng, o.lat]), w, h, 60, tackt ?? 0).z} topp={60} botten={tackt ?? 0} />
            <OmbordKarta nalar={oar.map(x => ({ id: x.id, namn: x.namn, lat: x.lat, lng: x.lng, liten: x.liten, lage: x.id === vald ? 'nu' : 'vantar' }))}
              bat={null} vy={k ? { typ: 'plats', lat: k.lat, lng: k.lng, zoom: 11.6 } : { typ: 'allt', bara: har.map(o => o.id) }} tackt={tackt ?? 0}
              luftTopp={k ? 96 : 60} luftHoger={k?.foto && window.innerWidth < 900 ? 104 : 0} onNal={valj} folj={folj} foljText={k ? `Visa ${k.namn}` : `Visa ${KUSTER.find(([x]) => x === kust)![2]}`} etikett="Karta med Thorkel på öar från Koster till Arholma" />
          </div>
          <div className="ob-glas">
            {k
              ? <button type="button" className="ob-rund" aria-label="Alla öar" onClick={alla}><Icon name="x" size={18} stroke={2.4} /></button>
              : <Link href="/ombord" prefetch={false} className="ob-rund" aria-label="Till turerna"><Icon name="chevronLeft" size={18} stroke={2.4} /></Link>}
            {!k && (
              <div className="ob-flikar" role="group" aria-label="Vilken kust kartan visar">
                {KUSTER.map(([id, namn]) => <button key={id} type="button" aria-pressed={kust === id} onClick={() => { setKust(id); setFolj(n => n + 1) }}>{namn}</button>)}
              </div>
            )}
          </div>
          {k?.foto && (
            <figure className="ob-vykort" key={k.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vykortUrl(k.foto.url)} alt="" />
              <figcaption>{k.namn}</figcaption>
            </figure>
          )}
        </div>

        <div className="ob-ark" ref={arkRef} data-lage={lage} onClick={lage === 'karta' ? () => sattArk('start') : undefined}>
          <button type="button" className="ob-handtag" aria-label={lage === 'karta' ? 'Visa Thorkel' : 'Visa hela kartan'}
            onClick={e => { e.stopPropagation(); window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); sattArk(lage === 'karta' ? 'start' : 'karta') }} />
          <div className="ob-topp" ref={titelRef}>
            <span className={pratar ? 'ob-figur ob-pratar' : 'ob-figur'}><ThorkelAvatar size={60} talking={pratar} priority /><span aria-hidden><i /><i /><i /><i /></span></span>
            {k
              ? <div><h1>{k.namn}</h1><p className="ob-under">{k.var}</p></div>
              : <div><h1>Öarna från Koster till Arholma</h1><p className="ob-under">Tryck på en ö, så berättar Thorkel</p></div>}
          </div>
          <div className="ob-innehall">
            {k ? (
              <div key={k.id}>
                <p className={storText(skrift(k.rader[mening] ?? '', 'sv'))} aria-live={pratar ? 'off' : 'polite'}><span key={mening}>{skrift(k.rader[mening] ?? '', 'sv')}</span></p>
                <button type="button" className="ob-start" onClick={() => (pratar ? stopp() : beratta(k))}>{pratar ? <StoppIkon /> : <PlayIkon />}{pratar ? 'Tyst' : 'Hör den igen'}</button>
                {k.sida && <Link href={k.sida} prefetch={false} className="ob-start ob-start-ljus" style={{ textDecoration: 'none' }}>Allt om {k.namn}<Icon name="arrowRight" size={18} stroke={2.4} /></Link>}
                <button type="button" className="ob-lankknapp" onClick={alla}>Visa alla öar</button>
                {k.foto && <p className="ob-fin">Foto: <a href={k.foto.kalla} target="_blank" rel="noopener noreferrer">{k.foto.fotograf} ({k.foto.licens})</a>. Thorkels röst är gjord med AI.</p>}
              </div>
            ) : (
              <>
                <ul className="ob-lista" style={{ marginTop: 14 }}>
                  {[...har, ...oar.filter(o => !har.includes(o))].map(x => (
                    <li key={x.id}>
                      <button type="button" className="ob-rad" onClick={() => valj(x.id)}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {x.foto ? <img src={fotoUrl(x.foto.url, 330)} alt="" loading="lazy" /> : <span className="ob-rad-ikon"><Icon name="island" size={26} /></span>}
                        <span className="ob-rad-namn">{x.namn}<small>{x.var}</small></span>
                        <PlayIkon />
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="ob-fin">Förslag från Svalla. Thorkels röst är gjord med AI. Historierna finns bara på svenska.</p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
