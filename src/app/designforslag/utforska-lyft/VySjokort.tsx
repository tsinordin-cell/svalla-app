'use client'
/**
 * Förslag B, Sjökort (2026-12-16). Svallas egen ton: varmt papper, bläckblå
 * linjer och Playfair, kartan i sjökortsfärger. Rubrik och regioner som flikar
 * i en lugn pappersrad överst. Grupper som sigill med den vanligaste sortens
 * ikon och prickar för de andra, aldrig siffror.
 */
import { useState } from 'react'
import Link from 'next/link'
import { platsKategori } from '@/lib/platskategori'
import {
  Baskarta, IKON, KAT_NAMN, Nal, PlatsBild, REGIONER, Svg, katFarg, katIkon, useGardin, useUtforska, vaderText,
  type Markor, type Poi,
} from './delar'
import FilterPanel from './FilterPanel'
import type { Palett } from './karta'

const PALETT_SJOKORT: Palett = {
  land: '#f1e8d5', vatten: '#c2dedf', kust: '#5f8d9c', kustBredd: 1.05, park: '#e4e3c6', skog: '#dfe0c2',
  bebyggelse: 'rgba(232,220,196,0.7)', vag: 'rgba(255,252,244,0.85)', batled: 'rgba(31,58,77,0.55)', reservat: 'rgba(107,122,74,0.55)',
  vattenText: '#3c6b7c', ortText: '#3b3a31', halo: 'rgba(241,232,213,0.95)', font: 'DISPLAY',
  vattenFontStil: 'italic', ortVersaler: false, ortKursiv: false,
}

const BLACK = '#1f3a4d'

function Sigill({ m }: { m: Extract<Markor, { typ: 'kluster' }> }) {
  const d = m.antal < 8 ? 34 : m.antal < 25 ? 40 : 46
  const forsta = m.kat[0]
  if (!forsta) return null
  const ovriga = m.kat.slice(1, 4)
  return (
    <button type="button" className="sk-sigill" style={{ left: m.x - d / 2, top: m.y - d / 2, width: d, height: d }}
      aria-label={`Grupp med ${m.kat.slice(0, 4).map(([k]) => KAT_NAMN[k].toLowerCase()).join(', ')}, zooma in`}>
      <Svg html={katIkon(forsta[0], Math.round(d * 0.46), '#fbf6ea', 2.2)} />
      {ovriga.length > 0 && (
        <span className="sk-prickar">
          {ovriga.map(([k]) => <span key={k} style={{ background: katFarg(k) }} />)}
        </span>
      )}
    </button>
  )
}

export default function VySjokort() {
  const u = useUtforska()
  const [gardin, setGardin] = useGardin()
  const [filterOppet, setFilterOppet] = useState(false)
  const v = vaderText(u.vader)
  const katText = u.valda.size === 0 ? 'Alla kategorier' : u.valda.size === 1 ? KAT_NAMN[[...u.valda][0] ?? 'annat'] : `${u.valda.size} kategorier`

  return (
    <div className="sk-skal">
      <header className="sk-huvud">
        <div className="sk-rad1">
          <div className="sk-titel">
            <span className="sk-overrad">Utforska</span>
            <h1>{u.omrade ? <>Skärgården runt <em>{u.omrade}</em></> : 'Skärgården'}</h1>
          </div>
          <button type="button" className="sk-rund" aria-label="Sök"><Svg html={IKON.sok(19, 1.9)} /></button>
        </div>
        <button type="button" className="sk-katval" onClick={() => setFilterOppet(true)}>
          <Svg html={IKON.filter(15, 1.9)} />
          <span>{katText}</span>
          <span className="sk-katval-antal">{u.laddar ? '…' : u.filtrerade.length}</span>
          <Svg html={IKON.pil(14, 2)} />
        </button>
        <nav className="sk-flikar" aria-label="Region">
          {REGIONER.map(r => (
            <button key={r.id} type="button" className={u.region === r.id ? 'vald' : ''} onClick={() => u.valjRegion(r.id)} aria-pressed={u.region === r.id}>{r.label}</button>
          ))}
        </nav>
      </header>

      <div className="sk-karta" ref={u.kartRef}>
        <Baskarta vy={u.vy} palett={PALETT_SJOKORT} />
        <div className="sk-papper" aria-hidden="true" />
        <div className="sk-markorer">
          {u.markorer.map(m => (m.typ === 'kluster' ? <Sigill key={`k${m.id}`} m={m} /> : <Nal key={m.id} m={m} />))}
        </div>
        <span className="sk-attr">© OpenStreetMap · OpenMapTiles · OpenFreeMap</span>

        <div className="sk-kontroller">
          <div className="sk-kort sk-zoom">
            <button type="button" onClick={() => u.zooma(1)} aria-label="Zooma in"><Svg html={IKON.plus(18, 1.9)} /></button>
            <span aria-hidden="true" />
            <button type="button" onClick={() => u.zooma(-1)} aria-label="Zooma ut"><Svg html={IKON.minus(18, 1.9)} /></button>
            <span aria-hidden="true" />
            <button type="button" aria-label="Visa min position"><Svg html={IKON.plats(18, 1.8)} /></button>
          </div>
        </div>

        {v && (
          <div className="sk-kort sk-vader" aria-label={`Väder: ${v.temp}, ${v.vind}`}>
            <span className="sk-vader-temp">{v.temp}</span>
            <span className="sk-vader-info">
              <span className="sk-vader-vind"><Svg html={IKON.vind(12, 2)} />{v.vind}</span>
              <span className="sk-vader-kalla">{v.text} · SMHI</span>
            </span>
          </div>
        )}
      </div>

      <section className={`sk-gardin ${gardin ? 'oppen' : ''}`} aria-label="Platser i denna vy">
        <button type="button" className="sk-grepp" onClick={() => setGardin(!gardin)} aria-label={gardin ? 'Dra ner listan' : 'Dra upp listan'}><span /></button>
        <div className="sk-gardin-topp" onClick={() => setGardin(!gardin)}>
          <h2>{u.laddar ? 'Hämtar platser…' : <>{u.synliga.length} platser <em>i denna vy</em></>}</h2>
          <span className="sk-lank">{gardin ? 'Visa kartan' : 'Visa listan'}<Svg html={gardin ? IKON.pil(13, 2) : IKON.upp(13, 2)} /></span>
        </div>
        <ul className="sk-lista">
          {u.synliga.slice(0, 40).map(p => <SjoRad key={p.id} p={p} />)}
        </ul>
      </section>

      {filterOppet && (
        <>
          <div className="sk-dimma" onClick={() => setFilterOppet(false)} />
          <FilterPanel klass="sk-fp" valda={u.valda} vaxla={u.vaxla} antalPerKat={u.antalPerKat} antalSynliga={u.synliga.length}
            totalt={u.pois?.length ?? 0} stang={() => setFilterOppet(false)} />
        </>
      )}
      <style>{CSS}</style>
    </div>
  )
}

function SjoRad({ p }: { p: Poi }) {
  const kat = platsKategori(p)
  return (
    <li className="sk-rad">
      <PlatsBild p={p} kat={kat} storlek={68} radie={10} />
      <div className="sk-rad-text">
        <span className="sk-rad-kat" style={{ color: katFarg(kat) }}>{KAT_NAMN[kat]}</span>
        <span className="sk-rad-namn">{p.name}</span>
        {p.island && <span className="sk-rad-o">{p.island}</span>}
      </div>
      {p.slug && <Link href={`/upptack/${p.slug}`} className="sk-rad-lank" aria-label={`Visa ${p.name}`} />}
    </li>
  )
}

const CSS = `
.sk-skal { position: relative; height: calc(100dvh - var(--nav-h, 64px) - env(safe-area-inset-bottom, 0px)); overflow: hidden; display: flex; flex-direction: column;
  background: #f7f1e5; color: ${BLACK}; font-family: Inter, system-ui, sans-serif; }
.sk-huvud { position: relative; z-index: 5; background: #f8f2e6; padding: calc(env(safe-area-inset-top, 0px) + 14px) 0 0;
  border-bottom: 1px solid rgba(31,58,77,0.16); box-shadow: 0 6px 18px rgba(60,45,20,0.08); }
.sk-rad1 { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 0 18px; }
.sk-overrad { display: block; font: 700 10.5px/1 Inter, system-ui, sans-serif; letter-spacing: 2px; text-transform: uppercase; color: #8a6d3b; margin-bottom: 6px; }
.sk-titel h1 { margin: 0; font-family: var(--font-display), Georgia, serif; font-weight: 700; font-size: 25px; line-height: 1.12; letter-spacing: -0.3px; color: ${BLACK}; }
.sk-titel h1 em { font-style: italic; font-weight: 400; }
.sk-rund { flex: 0 0 auto; width: 42px; height: 42px; border-radius: 50%; border: 1px solid rgba(31,58,77,0.28); background: #fffaf0; color: ${BLACK};
  display: flex; align-items: center; justify-content: center; cursor: pointer; margin-top: 4px; }
.sk-katval { margin: 12px 18px 0; display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 12px; border-radius: 17px; cursor: pointer;
  border: 1px solid rgba(31,58,77,0.28); background: #fffaf0; color: ${BLACK}; font: 600 13.5px/1 Inter, system-ui, sans-serif; }
.sk-katval-antal { font-variant-numeric: tabular-nums; color: #7d6a48; font-weight: 600; }
.sk-flikar { display: flex; gap: 22px; overflow-x: auto; padding: 12px 18px 0; scrollbar-width: none;
  -webkit-mask-image: linear-gradient(90deg, #000 85%, transparent); mask-image: linear-gradient(90deg, #000 85%, transparent); }
.sk-flikar::-webkit-scrollbar { display: none; }
.sk-flikar button { flex: 0 0 auto; border: 0; background: none; padding: 6px 0 11px; cursor: pointer; font: 500 14.5px/1 Inter, system-ui, sans-serif;
  color: rgba(31,58,77,0.6); border-bottom: 2px solid transparent; }
.sk-flikar button.vald { color: ${BLACK}; font-weight: 700; border-bottom-color: ${BLACK}; }

.sk-karta { position: relative; flex: 1; min-height: 0; }
.sk-papper { position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(120% 90% at 50% 40%, transparent 55%, rgba(120,90,40,0.10) 100%); }
.sk-markorer { position: absolute; inset: 0; pointer-events: none; }
.sk-attr { position: absolute; right: 8px; bottom: 102px; font-size: 9px; color: rgba(59,58,49,0.5); }
.sk-sigill { position: absolute; pointer-events: auto; cursor: pointer; border: 0; padding: 0; border-radius: 50%; background: ${BLACK};
  display: flex; align-items: center; justify-content: center;
  box-shadow: inset 0 0 0 2px ${BLACK}, inset 0 0 0 3.2px rgba(251,246,234,0.85), 0 0 0 2px #fbf6ea, 0 4px 12px rgba(31,58,77,0.35); }
.sk-prickar { position: absolute; left: 50%; bottom: -5px; transform: translateX(-50%); display: flex; gap: 2px; padding: 2px 3px; border-radius: 6px; background: #fbf6ea;
  box-shadow: 0 1px 3px rgba(31,58,77,0.3); }
.sk-prickar span { width: 6px; height: 6px; border-radius: 50%; }

.sk-kort { background: #fffaf0; border: 1px solid rgba(31,58,77,0.22); box-shadow: 0 4px 14px rgba(60,45,20,0.12); }
.sk-kontroller { position: absolute; right: 12px; top: 14px; z-index: 4; }
.sk-zoom { border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; }
.sk-zoom button { width: 42px; height: 42px; border: 0; background: none; color: ${BLACK}; display: flex; align-items: center; justify-content: center; cursor: pointer; }
.sk-zoom span { height: 1px; margin: 0 8px; background: rgba(31,58,77,0.15); }
.sk-vader { position: absolute; left: 12px; bottom: 112px; z-index: 4; border-radius: 12px; padding: 7px 12px 7px 10px; display: flex; align-items: center; gap: 9px; }
.sk-vader-temp { font: 800 22px/1 Inter, system-ui, sans-serif; letter-spacing: -0.5px; color: ${BLACK}; }
.sk-vader-info { display: flex; flex-direction: column; gap: 3px; }
.sk-vader-vind { display: inline-flex; align-items: center; gap: 4px; font: 650 12.5px/1 Inter, system-ui, sans-serif; }
.sk-vader-kalla { font: 500 10.5px/1 Inter, system-ui, sans-serif; color: #7d6a48; }

.sk-gardin { position: absolute; left: 0; right: 0; bottom: 0; z-index: 6; height: 98px; padding-bottom: 14px; box-sizing: border-box; background: #fbf6ea; border-radius: 20px 20px 0 0;
  border-top: 1px solid rgba(31,58,77,0.18); box-shadow: 0 -8px 24px rgba(60,45,20,0.12); display: flex; flex-direction: column;
  transition: height 320ms cubic-bezier(0.32,0.72,0,1); }
.sk-gardin.oppen { height: 64%; }
.sk-grepp { flex: 0 0 auto; height: 18px; border: 0; background: none; display: flex; align-items: center; justify-content: center; cursor: pointer; }
.sk-grepp span { width: 36px; height: 4px; border-radius: 2px; background: rgba(31,58,77,0.25); }
.sk-gardin-topp { display: flex; align-items: baseline; justify-content: space-between; padding: 4px 72px 14px 18px; cursor: pointer; border-bottom: 1px solid transparent; }
.sk-gardin.oppen .sk-gardin-topp { border-bottom-color: rgba(31,58,77,0.12); }
.sk-gardin-topp h2 { margin: 0; font-family: var(--font-display), Georgia, serif; font-size: 22px; font-weight: 700; letter-spacing: -0.2px; color: ${BLACK}; }
.sk-gardin-topp h2 em { font-weight: 400; font-style: italic; }
.sk-lank { display: none; align-items: center; gap: 4px; font: 700 10.5px/1 Inter, system-ui, sans-serif; letter-spacing: 1.4px; text-transform: uppercase; color: #8a6d3b; }
.sk-lista { list-style: none; margin: 0; padding: 4px 0 20px; overflow-y: auto; flex: 1; }
.sk-gardin:not(.oppen) .sk-lista { visibility: hidden; }
.sk-rad { position: relative; display: flex; gap: 14px; align-items: center; padding: 12px 18px; }
.sk-rad + .sk-rad { border-top: 1px dashed rgba(31,58,77,0.16); }
.sk-rad-text { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.sk-rad-kat { font: 700 10.5px/1 Inter, system-ui, sans-serif; letter-spacing: 1.2px; text-transform: uppercase; }
.sk-rad-namn { font-family: var(--font-display), Georgia, serif; font-size: 18px; font-weight: 700; line-height: 1.2; color: ${BLACK};
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sk-rad-o { font: 500 13px/1 Inter, system-ui, sans-serif; color: #6d6455; }
.sk-rad-lank { position: absolute; inset: 0; }

.sk-dimma { position: absolute; inset: 0; z-index: 9; background: rgba(40,30,15,0.25); }
.sk-fp { position: absolute; left: 0; right: 0; bottom: 0; z-index: 10; background: #fbf6ea; border-radius: 20px 20px 0 0; padding: 20px 18px 16px; border-top: 1px solid rgba(31,58,77,0.18); }
.sk-fp .fp-topp { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 8px; }
.sk-fp .fp-rubrik { font-family: var(--font-display), Georgia, serif; font-size: 23px; font-weight: 700; color: ${BLACK}; }
.sk-fp .fp-rensa { border: 0; background: none; font: 700 11px Inter, system-ui, sans-serif; letter-spacing: 1.4px; text-transform: uppercase; color: #8a6d3b; cursor: pointer; }
.sk-fp .fp-rensa:disabled { opacity: 0.4; }
.sk-fp .fp-lista { max-height: 52vh; overflow-y: auto; }
.sk-fp .fp-rad { width: 100%; display: flex; align-items: center; gap: 12px; padding: 10px 2px; border: 0; border-bottom: 1px dashed rgba(31,58,77,0.16); background: none; cursor: pointer;
  font: 500 15.5px Inter, system-ui, sans-serif; color: ${BLACK}; }
.sk-fp .fp-ikon { width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.sk-fp .fp-ikon-allt { background: ${BLACK}; }
.sk-fp .fp-namn { flex: 1; text-align: left; }
.sk-fp .fp-antal { color: #7d6a48; font-size: 14px; font-variant-numeric: tabular-nums; }
.sk-fp .fp-bock { width: 20px; height: 20px; border-radius: 5px; border: 1.5px solid rgba(31,58,77,0.35); }
.sk-fp .fp-rad.vald .fp-bock { background: ${BLACK} url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E") center/13px no-repeat; border-color: ${BLACK}; }
.sk-fp .fp-visa { margin-top: 14px; width: 100%; height: 50px; border: 0; border-radius: 12px; background: ${BLACK}; color: #fbf6ea; font: 650 16px Inter, system-ui, sans-serif; cursor: pointer; }

@media (min-width: 1024px) {
  .sk-skal { height: 100dvh; }
  .sk-huvud { padding-left: 412px; padding-top: 18px; }
  .sk-rad1 { padding-left: 0; }
  .sk-katval { margin-left: 0; }
  .sk-flikar { padding-left: 0; }
  .sk-gardin { left: 0; top: 0; bottom: 0; width: 392px; height: auto; border-radius: 0; border-top: 0; border-right: 1px solid rgba(31,58,77,0.18); z-index: 7; box-shadow: 6px 0 20px rgba(60,45,20,0.08); }
  .sk-gardin .sk-lista { visibility: visible !important; }
  .sk-grepp, .sk-lank { display: none; }
  .sk-gardin { padding-bottom: 0; }
  .sk-gardin-topp { padding: 24px 18px 14px; border-bottom-color: rgba(31,58,77,0.12); cursor: default; }
  .sk-karta { margin-left: 392px; }
  .sk-vader { bottom: 24px; }
  .sk-attr { bottom: 6px; }
  .sk-fp { left: 50%; right: auto; bottom: auto; top: 50%; width: 420px; transform: translate(-50%, -50%); border-radius: 18px; border: 1px solid rgba(31,58,77,0.2); }
}
`
