'use client'

/**
 * Thorkel ombord på en scen: 90 sekunder, ett tryck. Allt hämtas innan knappen syns, så att den går utan nät.
 * Mellanslag börjar om från början, var man än är.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import dynamic from 'next/dynamic'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import { THORKEL } from '@/lib/thorkel/persona'
import { FRAGOR, fragaFor } from '../fragor'
import { Laddar, PlayIkon } from '../ikoner'
import { ord, oversikt, skrift, vartTitta } from '../linje'
import { valtLjus } from '../ljus'
import Resekort from '../Resekort'
import { forbered, klang, las, tyst, vack } from '../rost'
import type { Nal, Vy } from '../scen'
import { Kartbild } from '../Stillbild'
import { OB_CSS } from '../stil'
import type { Bat } from '../typer'
import { kmI, L, O, ORDNING, PAUS, SJUNKER, SVAR, TAL, type Steg } from './manus'

const OmbordKarta = dynamic(() => import('../OmbordKarta'), { ssr: false, loading: () => <Laddar /> })
const sov = (ms: number) => new Promise<void>(r => window.setTimeout(r, ms))
const platser = L.klipp.filter(k => k.lat !== undefined)
const fraga = fragaFor(L.id, 'sv')
const HELA: Vy = { typ: 'allt' }, FARD: Vy = { typ: 'bat', sida: 'v' }
const ON: Vy = { typ: 'plats', lat: O.lat!, lng: O.lng!, sida: 'v', fram: true }
const DJUPET: Vy = { typ: 'plats', lat: L.sankt!.lat, lng: L.sankt!.lng, zoom: 14.7 }

export default function VisaVy() {
  /** Kartan ritas först när ljuset är valt. På scenen är det dag om inget annat står i adressen. */
  const [ljusKlart, setLjusKlart] = useState(false)
  const [redo, setRedo] = useState(false)
  const [syns, setSyns] = useState(false)
  /** `nr` räknas upp vid varje omstart, så att en gammal föreställning aldrig kan styra en ny. */
  const [nu, setNu] = useState<{ steg: Steg; nr: number } | null>(null)
  const [mening, setMening] = useState(-1)
  const [gissning, setGissning] = useState<number | null>(null)
  /** Kameran medan allt hämtas, bakom startbilden. */
  const [prov, setProv] = useState<Vy>(HELA)
  const [tackt, setTackt] = useState(0)
  const bat = useRef<Bat>({ km: kmI('karta', 0), riktning: 'ut' })
  const laddad = useRef<(() => boolean) | null>(null)
  const ruta = useRef<HTMLDivElement>(null)
  /** Hålls kvar i minnet, annars frågar webbläsaren nätet om bilderna igen mitt i föreställningen. */
  const bildminne = useRef<HTMLImageElement[]>([])

  useEffect(() => {
    if (!valtLjus(window.location.search)) window.history.replaceState(null, '', `${window.location.pathname}?ljus=dag`)
    setLjusKlart(true)
    return tyst
  }, [])
  useEffect(() => {
    const r = ruta.current!, o = new ResizeObserver(() => setTackt(r.offsetHeight))
    o.observe(r)
    return () => o.disconnect()
  }, [])

  // Kameran åker hela föreställningen i förväg, så att varje kartruta redan är hämtad.
  useEffect(() => {
    if (!syns) return
    let borta = false
    const dit = async (vy: Vy, km: number) => {
      bat.current.km = km
      setProv(vy)
      await sov(1800)
      for (let i = 0; i < 100 && !borta && !laddad.current?.(); i++) await sov(200)
    }
    const bilder = Promise.all(['/kreativ/scen-sten.webp', THORKEL.avatar].map(src => { const b = new Image(); bildminne.current.push(b); b.src = src; return b.decode().catch(() => {}) }))
    void (async () => {
      const ljud = forbered([TAL.o.nyckel, TAL.svar.nyckel])
      await dit(ON, kmI('o', 0))
      for (const t of [2.5, 4, 5, 6, 7, 8.5, 11]) { if (borta) return; await dit(FARD, kmI('fraga', t)) }
      await dit(DJUPET, kmI('svar', 0))
      await dit(HELA, kmI('karta', 0))
      await Promise.all([ljud, bilder, document.fonts.ready])
      if (!borta) setRedo(true)
    })()
    return () => { borta = true }
  }, [syns])

  const borja = useCallback(() => {
    if (!redo) return
    tyst()
    vack(L.ljud[TAL.o.nyckel]!.src)
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {})
    setGissning(null)
    setMening(-1)
    setNu(f => ({ steg: 'karta', nr: (f?.nr ?? 0) + 1 }))
  }, [redo])
  useEffect(() => {
    const stopp = (e: KeyboardEvent) => { if (e.code === 'Space') e.preventDefault() }
    const ner = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) borja() } }
    window.addEventListener('keydown', ner)
    window.addEventListener('keyup', stopp)
    return () => { window.removeEventListener('keydown', ner); window.removeEventListener('keyup', stopp) }
  }, [borja])

  const steg = nu?.steg ?? null
  useEffect(() => {
    if (!nu) return
    let klar = false, bild = 0
    const vid = performance.now()
    const folj = () => { bat.current.km = kmI(nu.steg, (performance.now() - vid) / 1000); bild = requestAnimationFrame(folj) }
    folj()
    const vidare = () => {
      const nasta = ORDNING[ORDNING.indexOf(nu.steg) + 1]
      if (klar || !nasta) return
      klar = true
      setMening(-1)
      setNu(f => (f?.nr === nu.nr ? { steg: nasta, nr: nu.nr } : f))
    }
    let sek: number = Infinity
    if (nu.steg === 'o' || nu.steg === 'svar') {
      const d = TAL[nu.steg]
      las({ nyckel: d.nyckel, rader: d.rader, sprak: 'sv', ljud: true, fran: d.start, hopp: [[d.slut, Infinity]], vidMening: setMening, klar: vidare })
      // Stannar ljudet av något skäl går föreställningen vidare ändå.
      sek = d.sek + 6
    } else if (nu.steg !== 'kort') {
      if (nu.steg === 'klocka') klang()
      sek = PAUS[nu.steg]
    }
    const id = sek < Infinity ? window.setTimeout(() => { tyst(); vidare() }, sek * 1000) : 0
    return () => { klar = true; cancelAnimationFrame(bild); window.clearTimeout(id) }
  }, [nu])

  const sankt = steg === 'svar' && mening >= SJUNKER[0]! && mening < SJUNKER[2]! ? { lat: L.sankt!.lat, lng: L.sankt!.lng, skepp: mening >= SJUNKER[1]! } : null
  const vy: Vy = !steg ? prov : steg === 'karta' ? HELA : steg === 'klocka' || steg === 'o' ? ON : sankt ? DJUPET : FARD
  const talar = steg === 'o' || steg === 'svar'
  const rad = talar && mening >= 0 ? TAL[steg].rader[mening] ?? '' : ''
  const nalar: Nal[] = platser.map(k => ({ id: k.id, namn: k.namn.sv, lat: k.lat!, lng: k.lng!, liten: k.liten, lage: k.id === O.id && (steg === 'o' || steg === 'klocka') ? 'nu' : 'vantar' }))

  return (
    <div className="ob ob-visa" lang="sv" data-steg={steg ?? 'start'} style={{ '--lyft': `${tackt}px` } as CSSProperties}>
      <style>{OB_CSS + CSS}</style>
      <div className="ob-visa-karta" inert>
        {ljusKlart && <>
          <Kartbild id={L.id} linje={L} zoom={(w, h) => oversikt(L, w, h, 60, tackt).z} topp={60} botten={tackt} />
          <OmbordKarta linje={L} nalar={nalar} bat={bat} vy={vy} tackt={tackt} onNal={() => {}} onKlar={() => setSyns(true)} laddad={laddad} sankt={sankt} foljText="" etikett="Karta över vägen från Strömkajen till Vaxholm" />
        </>}
      </div>
      {steg === 'o' && <p className="ob-pil" data-hall="v" aria-hidden><Icon name="arrowRight" size={26} stroke={2.6} /><b>{vartTitta(O, 'sv', 'ut')}</b></p>}
      <div className="ob-visa-ruta" ref={ruta}>
        <span className={talar ? 'ob-figur ob-pratar' : 'ob-figur'}><ThorkelAvatar size={96} talking={talar} priority /></span>
        {!steg || steg === 'karta' ? <div><h1>{L.start} → {L.mal}</h1><p>Thorkel berättar när båten åker förbi</p></div>
          : steg === 'klocka' ? <div><h1>{ord(O.namn, 'sv')}</h1><p>Skeppsklockan ringer. Titta upp.</p></div>
            : steg === 'fraga' ? (
              <div className="ob-visa-fraga">
                <h1>{fraga.fraga}</h1>
                <div>{fraga.val.map((v, i) => <button key={v} type="button" aria-pressed={gissning === i} onClick={() => setGissning(i)}>{v}</button>)}</div>
              </div>
            ) : <div><small>{ord((steg === 'o' ? O : SVAR).namn, 'sv')}</small><p className="ob-visa-tal" key={mening}>{skrift(rad, 'sv')}</p></div>}
      </div>
      {steg === 'kort' && (
        <div className="ob-visa-kort">
          <Resekort linje={L} sprak="sv" fran={L.start} till={L.mal} kmFran={0} kmTill={L.langdKm} oar={platser.map(k => k.namn.sv)} lost={gissning === FRAGOR[L.id].ratt} prov />
        </div>
      )}
      {!steg && (
        <div className="ob-visa-start">
          <button type="button" className="ob-start" disabled={!redo} onClick={borja}>{redo ? <><PlayIkon />Starta</> : 'Hämtar allt, vänta lite'}</button>
          <p role="status">{redo ? 'Klart. Nu går den utan nät. Mellanslag börjar om.' : 'Kartan, rösten och bilderna sparas först.'}</p>
        </div>
      )}
      {steg && <button type="button" className="ob-visa-om" onClick={borja}>Börja om</button>}
    </div>
  )
}

const CSS = `
.ob.ob-visa{position:fixed;inset:0;z-index:10000;min-height:0;overflow:hidden;--karta-h:100dvh}
.ob-visa-karta{position:absolute;inset:0;z-index:0;isolation:isolate}
.ob-visa .ob-folj{display:none}
.ob-visa-ruta{position:absolute;left:0;right:0;bottom:0;z-index:2;box-sizing:border-box;min-height:200px;display:flex;align-items:center;gap:24px;padding:20px 24px calc(20px + env(safe-area-inset-bottom,0px));border-radius:20px 20px 0 0;background:var(--bg);box-shadow:0 -8px 40px rgba(0,30,50,.18)}
.ob-visa-ruta>div{flex:1;min-width:0}
.ob-visa h1{margin:0;font-size:24px;line-height:1.15}
.ob-visa-ruta p{margin:8px 0 0;font-size:18px;line-height:1.35;color:var(--txt2)}
.ob-visa-ruta small{font-size:16px;font-weight:700;color:var(--ob-acc)}
.ob-visa-ruta p.ob-visa-tal{font-size:24px;font-weight:700;line-height:1.25;color:var(--txt);animation:ob-text .3s ease both}
.ob-visa-fraga>div{display:grid;gap:8px;margin-top:12px}
.ob-visa-fraga button{all:unset;box-sizing:border-box;cursor:pointer;min-height:48px;padding:10px 16px;border-radius:14px;border:2px solid var(--ob-linje);background:var(--white);color:var(--txt);font-size:16px;font-weight:700;line-height:1.25;display:flex;align-items:center}
.ob-visa-fraga button[aria-pressed=true]{background:var(--ob-knapp);border-color:var(--ob-knapp);color:white}
.ob-visa-fraga button:focus-visible,.ob-visa-om:focus-visible{outline:3px solid var(--ob-acc);outline-offset:2px}
.ob-visa-start{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:0 24px var(--lyft);background:color-mix(in srgb,var(--bg) 82%,transparent)}
.ob-visa-start .ob-start{width:auto;min-width:240px;margin:0;font-size:24px;min-height:72px;padding:0 32px}
.ob-visa-start .ob-start:disabled{opacity:.7;cursor:default}
.ob-visa-start p{margin:0;font-size:16px;font-weight:600;color:var(--txt);text-align:center}
.ob-visa-kort{position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;background:var(--bg);animation:ob-text .6s ease both}
.ob-visa-kort h2{margin:0;text-align:center;font-size:32px}
.ob-visa-kort .ob-resekort canvas{width:auto;height:min(76dvh,108vw);max-width:92vw;margin:16px auto 0}
.ob-visa-kort .ob-start,.ob-visa-kort .ob-under{display:none}
.ob-visa-om{all:unset;box-sizing:border-box;cursor:pointer;position:absolute;right:16px;top:calc(12px + env(safe-area-inset-top,0px));z-index:5;min-height:44px;padding:0 16px;display:inline-flex;align-items:center;border-radius:999px;background:var(--white);color:var(--txt2);font-size:14px;font-weight:700;opacity:.7}
@media (min-width:800px){
  .ob-visa-ruta{min-height:260px;gap:40px;padding:32px 56px}
  .ob-visa h1,.ob-visa-ruta p.ob-visa-tal{font-size:44px}
  .ob-visa-ruta p{font-size:24px}
  .ob-visa-ruta small{font-size:20px}
  .ob-visa-fraga>div{grid-template-columns:1fr 1fr;gap:12px}
  .ob-visa-fraga button{min-height:64px;font-size:24px;padding:12px 24px}
}
`
