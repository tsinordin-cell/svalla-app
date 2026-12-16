'use client'
/**
 * Förslag C, Bildkort (2026-12-16). Som Komoot: ett vitt kort överst med sök
 * och kategorierna som stora ikonknappar, och platserna i vyn som bildkort i
 * nederkanten direkt, utan att man drar upp listan. Kartan har dagens färger.
 * Grupper som ringar där färgerna visar blandningen och ikonen den vanligaste
 * sorten, aldrig siffror.
 */
import { useState } from 'react'
import Link from 'next/link'
import { platsKategori } from '@/lib/platskategori'
import {
  Baskarta, IKON, KATEGORIER, KAT_NAMN, Nal, PlatsBild, REGIONER, Svg, katFarg, katIkon, useGardin, useUtforska, vaderText,
  type Markor, type Poi,
} from './delar'
import FilterPanel from './FilterPanel'
import { PALETT_IDAG } from './karta'

function Ring({ m }: { m: Extract<Markor, { typ: 'kluster' }> }) {
  const d = m.antal < 8 ? 36 : m.antal < 25 ? 42 : 48
  const forsta = m.kat[0]
  if (!forsta) return null
  let start = 0
  const delar = m.kat.map(([k, n]) => {
    const slut = start + (n / m.antal) * 360
    const del = `${katFarg(k)} ${start.toFixed(1)}deg ${slut.toFixed(1)}deg`
    start = slut
    return del
  })
  return (
    <button type="button" className="bk-ring" style={{ left: m.x - d / 2, top: m.y - d / 2, width: d, height: d, background: `conic-gradient(${delar.join(', ')})` }}
      aria-label={`Grupp med ${m.kat.slice(0, 4).map(([k]) => KAT_NAMN[k].toLowerCase()).join(', ')}, zooma in`}>
      <span style={{ width: d - 12, height: d - 12 }}><Svg html={katIkon(forsta[0], Math.round(d * 0.42), katFarg(forsta[0]), 2.4)} /></span>
    </button>
  )
}

export default function VyBild() {
  const u = useUtforska()
  const [gardin, setGardin] = useGardin()
  const [filterOppet, setFilterOppet] = useState(false)
  const [regionOppen, setRegionOppen] = useState(false)
  const v = vaderText(u.vader)
  const regionNamn = REGIONER.find(r => r.id === u.region)?.label ?? 'Alla'

  return (
    <div className="bk-skal">
      <div className="bk-karta" ref={u.kartRef}>
        <Baskarta vy={u.vy} palett={PALETT_IDAG} />
        <div className="bk-markorer">
          {u.markorer.map(m => (m.typ === 'kluster' ? <Ring key={`k${m.id}`} m={m} /> : <Nal key={m.id} m={m} />))}
        </div>
        <span className="bk-attr">© OpenStreetMap · OpenMapTiles · OpenFreeMap</span>
      </div>

      <div className="bk-kort">
        <div className="bk-sokrad">
          <div className="bk-sok">
            <Svg html={IKON.sok(18, 2.3)} />
            <span>Sök plats, ö eller hamn</span>
          </div>
          <button type="button" className="bk-region" onClick={() => setRegionOppen(o => !o)} aria-expanded={regionOppen}>
            {u.region === 'all' ? 'Alla' : regionNamn}<Svg html={IKON.pil(14, 2.6)} />
          </button>
        </div>
        <div className="bk-kategorier">
          <button type="button" className={`bk-kat ${u.valda.size === 0 ? 'vald' : ''}`} onClick={() => u.vaxla('allt')} aria-pressed={u.valda.size === 0}>
            <span className="bk-kat-ikon" style={u.valda.size === 0 ? { background: '#10212c', color: '#fff' } : { background: '#eef1f3', color: '#10212c' }}><Svg html={IKON.allt(19, 2.1)} /></span>
            Allt
          </button>
          {KATEGORIER.map(k => {
            const vald = u.valda.has(k.id)
            return (
              <button key={k.id} type="button" className={`bk-kat ${vald ? 'vald' : ''}`} onClick={() => u.vaxla(k.id)} aria-pressed={vald}>
                <span className="bk-kat-ikon" style={{ background: vald ? katFarg(k.id) : `${katFarg(k.id)}1f` }}>
                  <Svg html={katIkon(k.id, 20, vald ? '#fff' : katFarg(k.id), 2.3)} />
                </span>
                {k.label}
              </button>
            )
          })}
        </div>
        {regionOppen && (
          <div className="bk-meny" role="listbox" aria-label="Region">
            {REGIONER.map(r => (
              <button key={r.id} type="button" role="option" aria-selected={u.region === r.id} className={u.region === r.id ? 'vald' : ''}
                onClick={() => { u.valjRegion(r.id); setRegionOppen(false) }}>{r.id === 'all' ? 'Alla regioner' : r.label}</button>
            ))}
          </div>
        )}
      </div>

      <div className="bk-kontroller">
        <button type="button" className="bk-knapp" onClick={() => setFilterOppet(true)} aria-label="Alla kategorier med antal">
          <Svg html={IKON.filter(19, 2.2)} />
        </button>
        <div className="bk-zoom">
          <button type="button" onClick={() => u.zooma(1)} aria-label="Zooma in"><Svg html={IKON.plus(19, 2.4)} /></button>
          <button type="button" onClick={() => u.zooma(-1)} aria-label="Zooma ut"><Svg html={IKON.minus(19, 2.4)} /></button>
        </div>
        <button type="button" className="bk-knapp" aria-label="Visa min position"><Svg html={IKON.plats(20, 2.2)} /></button>
      </div>

      <section className={`bk-gardin ${gardin ? 'oppen' : ''}`} aria-label="Platser i denna vy">
        <div className="bk-gardin-topp">
          <button type="button" className="bk-grepp" onClick={() => setGardin(!gardin)} aria-label={gardin ? 'Dra ner listan' : 'Dra upp listan'}><span /></button>
          <div className="bk-gardin-rad">
            <h1>{u.laddar ? 'Hämtar platser…' : `${u.synliga.length} platser i denna vy`}</h1>
            {v && (
              <span className="bk-vader" aria-label={`Väder: ${v.temp}, ${v.vind}${v.ort ? ', ' + v.ort : ''}`}>
                {v.ikon}<b>{v.temp}</b><Svg html={IKON.vind(13, 2.3)} />{v.vind}<i>SMHI</i>
              </span>
            )}
          </div>
        </div>
        <div className="bk-karusell">
          {u.synliga.slice(0, 24).map(p => <Bildkort key={p.id} p={p} />)}
        </div>
        <button type="button" className="bk-visaalla" onClick={() => setGardin(!gardin)}>
          <Svg html={gardin ? IKON.pil(15, 2.4) : IKON.upp(15, 2.4)} />{gardin ? 'Visa kartan' : 'Visa alla i en lista'}
        </button>
      </section>

      {filterOppet && (
        <>
          <div className="bk-dimma" onClick={() => setFilterOppet(false)} />
          <FilterPanel klass="bk-fp" valda={u.valda} vaxla={u.vaxla} antalPerKat={u.antalPerKat} antalSynliga={u.synliga.length}
            totalt={u.pois?.length ?? 0} stang={() => setFilterOppet(false)} />
        </>
      )}
      <style>{CSS}</style>
    </div>
  )
}

function Bildkort({ p }: { p: Poi }) {
  const kat = platsKategori(p)
  return (
    <article className="bk-bildkort">
      <PlatsBild p={p} kat={kat} storlek={100} radie={0} bred />
      <span className="bk-bildkort-kat" style={{ background: katFarg(kat) }}><Svg html={katIkon(kat, 12, '#fff', 2.6)} />{KAT_NAMN[kat]}</span>
      <div className="bk-bildkort-text">
        <span className="bk-bildkort-namn">{p.name}</span>
        <span className="bk-bildkort-o">{p.island ?? ' '}</span>
      </div>
      {p.slug && <Link href={`/upptack/${p.slug}`} className="bk-bildkort-lank" aria-label={`Visa ${p.name}`} />}
    </article>
  )
}

const CSS = `
.bk-skal { position: relative; height: calc(100dvh - var(--nav-h, 64px) - env(safe-area-inset-bottom, 0px)); overflow: hidden; background: #f4efe6;
  font-family: Inter, system-ui, sans-serif; color: #10212c; }
.bk-karta { position: absolute; inset: 0; }
.bk-markorer { position: absolute; inset: 0; pointer-events: none; }
.bk-attr { position: absolute; right: 8px; bottom: 268px; font-size: 9px; color: rgba(16,33,44,0.45); }
.bk-ring { position: absolute; pointer-events: auto; cursor: pointer; border: 0; padding: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  box-shadow: 0 0 0 2px #fff, 0 5px 14px rgba(16,42,67,0.28); }
.bk-ring > span { border-radius: 50%; background: #fff; display: flex; align-items: center; justify-content: center; }

.bk-kort { position: absolute; top: calc(env(safe-area-inset-top, 0px) + 10px); left: 10px; right: 10px; z-index: 5; background: #fff; border-radius: 22px;
  padding: 10px 0 8px; box-shadow: 0 1px 3px rgba(16,42,67,0.08), 0 14px 34px rgba(16,42,67,0.16); }
.bk-sokrad { display: flex; gap: 8px; padding: 0 10px; }
.bk-sok { flex: 1; height: 44px; border-radius: 14px; background: #f1f3f4; display: flex; align-items: center; gap: 9px; padding: 0 13px; color: #5d6d76; font-size: 15.5px; }
.bk-region { flex: 0 0 auto; height: 44px; border-radius: 14px; border: 0; background: #10212c; color: #fff; padding: 0 12px 0 14px; display: inline-flex; align-items: center; gap: 5px;
  font: 700 14px/1 Inter, system-ui, sans-serif; cursor: pointer; }
.bk-kategorier { display: flex; gap: 2px; overflow-x: auto; padding: 10px 6px 0; scrollbar-width: none; }
.bk-kategorier::-webkit-scrollbar { display: none; }
.bk-kat { flex: 0 0 auto; min-width: 62px; padding: 0 3px !important; border: 0; background: none; padding: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; cursor: pointer;
  font: 600 11.5px/1.1 Inter, system-ui, sans-serif; color: #3d4d56; }
.bk-kat.vald { color: #10212c; font-weight: 750; }
.bk-kat-ikon { width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: transform .15s; }
.bk-kat.vald .bk-kat-ikon { box-shadow: 0 4px 12px rgba(16,42,67,0.22); }
.bk-meny { position: absolute; right: 10px; top: 60px; width: 210px; background: #fff; border-radius: 16px; padding: 6px; box-shadow: 0 16px 40px rgba(16,42,67,0.22); display: flex; flex-direction: column; }
.bk-meny button { text-align: left; padding: 11px 12px; border: 0; background: none; border-radius: 10px; font: 500 15px Inter, system-ui, sans-serif; color: #10212c; cursor: pointer; }
.bk-meny button.vald { background: #f1f3f4; font-weight: 700; }

.bk-kontroller { position: absolute; right: 12px; top: calc(env(safe-area-inset-top, 0px) + 168px); z-index: 4; display: flex; flex-direction: column; gap: 10px; align-items: center; }
.bk-knapp { width: 44px; height: 44px; border-radius: 50%; border: 0; background: #fff; color: #10212c; display: flex; align-items: center; justify-content: center; cursor: pointer;
  box-shadow: 0 2px 4px rgba(16,42,67,0.08), 0 8px 20px rgba(16,42,67,0.16); }
.bk-zoom { width: 44px; border-radius: 22px; background: #fff; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 2px 4px rgba(16,42,67,0.08), 0 8px 20px rgba(16,42,67,0.16); }
.bk-zoom button { height: 44px; border: 0; background: none; color: #10212c; display: flex; align-items: center; justify-content: center; cursor: pointer; }
.bk-zoom button + button { border-top: 1px solid #eef1f3; }

.bk-gardin { position: absolute; left: 0; right: 0; bottom: 0; z-index: 6; height: 262px; padding-bottom: 10px; box-sizing: border-box; background: #fff; border-radius: 24px 24px 0 0;
  box-shadow: 0 -6px 26px rgba(16,42,67,0.14); display: flex; flex-direction: column; transition: height 320ms cubic-bezier(0.32,0.72,0,1); }
.bk-gardin.oppen { height: 72%; }
.bk-grepp { display: flex; width: 100%; height: 18px; border: 0; background: none; align-items: center; justify-content: center; cursor: pointer; }
.bk-grepp span { width: 38px; height: 5px; border-radius: 3px; background: #dde3e6; }
.bk-gardin-rad { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 0 16px 10px; }
.bk-gardin-rad h1 { margin: 0; font: 800 17px/1.2 Inter, system-ui, sans-serif; letter-spacing: -0.3px; color: #10212c; }
.bk-vader { display: inline-flex; align-items: center; gap: 4px; padding: 5px 9px; border-radius: 999px; background: #f1f3f4; font: 600 12px/1 Inter, system-ui, sans-serif; color: #3d4d56; white-space: nowrap; }
.bk-vader b { font-weight: 800; color: #10212c; margin-right: 5px; }
.bk-vader i { font-style: normal; font-size: 9.5px; color: #7b8a92; margin-left: 4px; }
.bk-karusell { flex: 0 0 auto; display: flex; gap: 12px; overflow-x: auto; padding: 2px 16px 10px; scroll-snap-type: x mandatory; scrollbar-width: none; }
.bk-karusell::-webkit-scrollbar { display: none; }
.bk-gardin.oppen .bk-karusell { flex: 1; min-height: 0; flex-direction: column; overflow-x: hidden; overflow-y: auto; scroll-snap-type: none; }
.bk-bildkort { position: relative; flex: 0 0 168px; scroll-snap-align: start; border-radius: 16px; overflow: hidden; background: #fff;
  box-shadow: 0 1px 2px rgba(16,42,67,0.08), 0 6px 18px rgba(16,42,67,0.12); }
.bk-gardin.oppen .bk-bildkort { flex: 0 0 auto; }
.bk-gardin.oppen .bk-bildkort > span:first-child { height: 170px !important; }
.bk-bildkort-kat { position: absolute; left: 8px; top: 8px; display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px 4px 6px; border-radius: 999px; color: #fff;
  font: 700 10.5px/1 Inter, system-ui, sans-serif; box-shadow: 0 2px 6px rgba(0,0,0,0.18); }
.bk-bildkort-text { padding: 9px 11px 11px; display: flex; flex-direction: column; gap: 3px; }
.bk-bildkort-namn { font: 750 14px/1.25 Inter, system-ui, sans-serif; letter-spacing: -0.2px; color: #10212c; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bk-bildkort-o { font: 500 12px/1.2 Inter, system-ui, sans-serif; color: #6b7a83; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bk-bildkort-lank { position: absolute; inset: 0; }
.bk-visaalla { flex: 0 0 auto; align-self: flex-start; margin: 0 16px; height: 36px; padding: 0 14px 0 10px; border-radius: 18px; border: 1.5px solid #e2e7ea; background: #fff;
  display: inline-flex; align-items: center; gap: 6px; font: 700 13px/1 Inter, system-ui, sans-serif; color: #10212c; cursor: pointer; }

.bk-dimma { position: absolute; inset: 0; z-index: 9; background: rgba(10,25,35,0.3); }
.bk-fp { position: absolute; left: 0; right: 0; bottom: 0; z-index: 10; background: #fff; border-radius: 24px 24px 0 0; padding: 20px 16px 16px; }
.bk-fp .fp-topp { display: flex; justify-content: space-between; align-items: center; padding: 0 4px 10px; }
.bk-fp .fp-rubrik { font: 800 20px Inter, system-ui, sans-serif; letter-spacing: -0.4px; }
.bk-fp .fp-rensa { border: 0; background: none; color: #10212c; text-decoration: underline; font: 600 14.5px Inter, system-ui, sans-serif; cursor: pointer; }
.bk-fp .fp-rensa:disabled { color: #b2bcc1; }
.bk-fp .fp-lista { max-height: 52vh; overflow-y: auto; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.bk-fp .fp-rad { display: flex; align-items: center; gap: 9px; padding: 9px 10px; border: 1.5px solid #e6eaec; border-radius: 14px; background: #fff; cursor: pointer;
  font: 600 14px Inter, system-ui, sans-serif; color: #10212c; }
.bk-fp .fp-rad.vald { border-color: #10212c; background: #f6f8f9; }
.bk-fp .fp-ikon { width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; }
.bk-fp .fp-ikon-allt { background: #10212c; }
.bk-fp .fp-namn { flex: 1; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bk-fp .fp-antal { color: #7b8a92; font-size: 12.5px; font-variant-numeric: tabular-nums; }
.bk-fp .fp-bock { display: none; }
.bk-fp .fp-visa { margin-top: 14px; width: 100%; height: 50px; border: 0; border-radius: 14px; background: #10212c; color: #fff; font: 700 16px Inter, system-ui, sans-serif; cursor: pointer; }

@media (min-width: 1024px) {
  .bk-skal { height: 100dvh; }
  .bk-kort { left: 424px; right: auto; width: 560px; top: 16px; }
  .bk-meny { top: 64px; }
  .bk-kontroller { top: 16px; right: 16px; }
  .bk-gardin { left: 16px; top: 16px; bottom: 16px; width: 392px; height: auto; border-radius: 22px; }
  .bk-gardin .bk-karusell { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: max-content; overflow-y: auto; overflow-x: hidden; align-content: start; scroll-snap-type: none; }
  .bk-gardin .bk-bildkort { flex: none; min-width: 0; }
  .bk-grepp, .bk-visaalla { display: none; }
  .bk-gardin { padding-bottom: 0; }
  .bk-gardin-topp { padding-top: 18px; }
  .bk-gardin-rad { flex-direction: column; align-items: flex-start; }
  .bk-attr { bottom: 6px; }
  .bk-fp { left: 50%; right: auto; bottom: auto; top: 50%; width: 460px; transform: translate(-50%, -50%); border-radius: 24px; }
}
`
