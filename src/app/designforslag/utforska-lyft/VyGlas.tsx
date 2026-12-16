'use client'
/**
 * Förslag A, Glas (2026-12-16). Kartan går kant i kant och allt annat flyter
 * ovanpå i frostat glas, som Apple Kartor. Lugnare kartfärger. Grupper visar
 * vilka sorters platser de innehåller med ikoner, aldrig siffror.
 */
import { useState } from 'react'
import Link from 'next/link'
import {
  Baskarta, IKON, KATEGORIER, KAT_NAMN, Nal, PlatsBild, REGIONER, Svg, katFarg, katIkon, useGardin, useUtforska, vaderText,
  type Markor, type Poi,
} from './delar'
import FilterPanel from './FilterPanel'
import type { Palett } from './karta'
import { platsKategori } from '@/lib/platskategori'

const PALETT_GLAS: Palett = {
  land: '#f6f3ed', vatten: '#bcdde8', kust: '#94bfd0', kustBredd: 0.7, park: '#e3ecd8', skog: '#dbe8cf',
  bebyggelse: 'rgba(238,233,224,0.7)', vag: 'rgba(255,255,255,0.95)', batled: 'rgba(74,127,168,0.55)', reservat: 'rgba(95,143,76,0.45)',
  vattenText: '#4a7d93', ortText: '#3a4f5c', halo: 'rgba(246,243,237,0.95)', font: 'Inter, system-ui, sans-serif',
  vattenFontStil: 'italic', ortVersaler: false, ortKursiv: false,
}

function Kluster({ m }: { m: Extract<Markor, { typ: 'kluster' }> }) {
  const d = m.antal < 8 ? 24 : m.antal < 25 ? 28 : 32
  const mynt = m.kat.slice(0, 3)
  const bredd = d + (mynt.length - 1) * d * 0.62 + 8
  return (
    <button type="button" className="ga-kluster" style={{ left: m.x - bredd / 2, top: m.y - (d + 8) / 2, height: d + 8 }}
      aria-label={`Grupp med ${mynt.map(([k]) => KAT_NAMN[k].toLowerCase()).join(', ')}, zooma in`}>
      {mynt.map(([k], i) => (
        <span key={k} className="ga-mynt" style={{ width: d, height: d, background: katFarg(k), marginLeft: i ? -d * 0.38 : 0, zIndex: 3 - i }}>
          <Svg html={katIkon(k, Math.round(d * 0.58))} />
        </span>
      ))}
    </button>
  )
}

export default function VyGlas() {
  const u = useUtforska()
  const [gardin, setGardin] = useGardin()
  const [filterOppet, setFilterOppet] = useState(false)
  const [regionOppen, setRegionOppen] = useState(false)
  const v = vaderText(u.vader)
  const regionNamn = REGIONER.find(r => r.id === u.region)?.label ?? 'Alla'
  const bilder = u.synliga.filter(p => p.image_url).slice(0, 3)

  return (
    <div className="ga-skal">
      <div className="ga-karta" ref={u.kartRef}>
        <Baskarta vy={u.vy} palett={PALETT_GLAS} />
        <div className="ga-markorer">
          {u.markorer.map(m => (m.typ === 'kluster' ? <Kluster key={`k${m.id}`} m={m} /> : <Nal key={m.id} m={m} />))}
        </div>
        <span className="ga-attr">© OpenStreetMap · OpenMapTiles · OpenFreeMap</span>
      </div>

      <div className="ga-topp">
        <div className="ga-sok">
          <Svg html={IKON.sok(19, 2.2)} className="ga-sok-ikon" />
          <span className="ga-sok-text">Sök plats, ö eller hamn</span>
          <button type="button" className={`ga-filterknapp ${u.valda.size ? 'aktiv' : ''}`} onClick={() => setFilterOppet(true)} aria-label="Kategorier">
            <Svg html={IKON.filter(19, 2.1)} />
            {u.valda.size > 0 && <span className="ga-bricka">{u.valda.size}</span>}
          </button>
        </div>
        <div className="ga-chips">
          <button type="button" className={`ga-chip ga-region ${u.region !== 'all' ? 'vald' : ''}`} onClick={() => setRegionOppen(o => !o)} aria-expanded={regionOppen}>
            <Svg html={IKON.nal(15, 2.2)} />
            {u.region === 'all' ? 'Alla regioner' : regionNamn}
            <Svg html={IKON.pil(14, 2.4)} />
          </button>
          <span className="ga-skiljelinje" aria-hidden="true" />
          {KATEGORIER.map(k => {
            const vald = u.valda.has(k.id)
            return (
              <button key={k.id} type="button" className={`ga-chip ${vald ? 'vald' : ''}`} style={vald ? { background: katFarg(k.id), borderColor: katFarg(k.id) } : undefined}
                onClick={() => u.vaxla(k.id)} aria-pressed={vald}>
                <span className="ga-chip-ikon" style={{ background: vald ? 'rgba(255,255,255,0.22)' : katFarg(k.id) }}><Svg html={katIkon(k.id, 12, '#fff', 2.6)} /></span>
                {k.label}
              </button>
            )
          })}
        </div>
        {regionOppen && (
          <div className="ga-meny" role="listbox" aria-label="Region">
            {REGIONER.map(r => (
              <button key={r.id} type="button" role="option" aria-selected={u.region === r.id} className={u.region === r.id ? 'vald' : ''}
                onClick={() => { u.valjRegion(r.id); setRegionOppen(false) }}>
                {r.id === 'all' ? 'Alla regioner' : r.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="ga-kontroller">
        <div className="ga-glas ga-zoom">
          <button type="button" onClick={() => u.zooma(1)} aria-label="Zooma in"><Svg html={IKON.plus(19, 2.2)} /></button>
          <span aria-hidden="true" />
          <button type="button" onClick={() => u.zooma(-1)} aria-label="Zooma ut"><Svg html={IKON.minus(19, 2.2)} /></button>
        </div>
        <button type="button" className="ga-glas ga-rund" aria-label="Visa min position"><Svg html={IKON.plats(20, 2)} /></button>
      </div>

      {v && (
        <div className="ga-glas ga-vader" aria-label={`Väder: ${v.temp}, ${v.vind}${v.ort ? ', ' + v.ort : ''}`}>
          <span className="ga-vader-temp">{v.ikon}{v.temp}</span>
          <span className="ga-vader-sep" />
          <span className="ga-vader-vind"><Svg html={IKON.vind(13, 2.2)} />{v.vind}</span>
          <span className="ga-vader-kalla">SMHI</span>
        </div>
      )}

      <section className={`ga-gardin ${gardin ? 'oppen' : ''}`} aria-label="Platser i denna vy">
        <button type="button" className="ga-grepp" onClick={() => setGardin(!gardin)} aria-label={gardin ? 'Dra ner listan' : 'Dra upp listan'}><span /></button>
        <div className="ga-gardin-topp" onClick={() => setGardin(!gardin)}>
          {bilder.length > 0 && (
            <div className="ga-bildstack" aria-hidden="true">
              {bilder.map(p => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.id} src={p.image_url ?? ''} alt="" />
              ))}
            </div>
          )}
          <div className="ga-gardin-titel">
            <h1 className="ga-rubrik">{u.omrade ? `Runt ${u.omrade}` : 'Utforska'}</h1>
            <p className="ga-underrubrik">{u.laddar ? 'Hämtar platser…' : `${u.synliga.length} platser i denna vy`}</p>
          </div>
        </div>
        <ul className="ga-lista">
          {u.synliga.slice(0, 40).map(p => <GlasRad key={p.id} p={p} />)}
        </ul>
      </section>

      {filterOppet && (
        <>
          <div className="ga-dimma" onClick={() => setFilterOppet(false)} />
          <FilterPanel klass="ga-fp" valda={u.valda} vaxla={u.vaxla} antalPerKat={u.antalPerKat} antalSynliga={u.synliga.length}
            totalt={u.pois?.length ?? 0} stang={() => setFilterOppet(false)} />
        </>
      )}

      <style>{CSS}</style>
    </div>
  )
}

function GlasRad({ p }: { p: Poi }) {
  const kat = platsKategori(p)
  return (
    <li className="ga-rad">
      <PlatsBild p={p} kat={kat} storlek={56} radie={12} />
      <div className="ga-rad-text">
        <span className="ga-rad-namn">{p.name}</span>
        <span className="ga-rad-meta"><span style={{ color: katFarg(kat) }}>{KAT_NAMN[kat]}</span>{p.island ? ` · ${p.island}` : ''}</span>
      </div>
      {p.slug && <Link href={`/upptack/${p.slug}`} className="ga-rad-lank" aria-label={`Visa ${p.name}`} />}
    </li>
  )
}


const CSS = `
.ga-skal { position: relative; height: calc(100dvh - var(--nav-h, 64px) - env(safe-area-inset-bottom, 0px)); overflow: hidden; background: #f6f3ed; font-family: Inter, system-ui, sans-serif; color: #10212c; }
.ga-karta { position: absolute; inset: 0; }
.ga-markorer { position: absolute; inset: 0; pointer-events: none; }
.ga-attr { position: absolute; right: 8px; bottom: 116px; font-size: 9px; color: rgba(16,33,44,0.45); }
.ga-glas { background: rgba(255,255,255,0.74); -webkit-backdrop-filter: blur(22px) saturate(180%); backdrop-filter: blur(22px) saturate(180%);
  border: 1px solid rgba(255,255,255,0.7); box-shadow: 0 1px 2px rgba(16,42,67,0.06), 0 10px 28px rgba(16,42,67,0.14); }

.ga-kluster { position: absolute; display: flex; align-items: center; padding: 4px; border-radius: 999px; pointer-events: auto; cursor: pointer;
  background: rgba(255,255,255,0.9); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); border: 0;
  box-shadow: 0 1px 2px rgba(16,42,67,0.12), 0 6px 16px rgba(16,42,67,0.22); }
.ga-mynt { position: relative; display: flex; align-items: center; justify-content: center; border-radius: 50%; box-shadow: 0 0 0 2px #fff; }

.ga-topp { position: absolute; top: calc(env(safe-area-inset-top, 0px) + 10px); left: 0; right: 0; z-index: 5; }
.ga-sok { margin: 0 12px; height: 50px; border-radius: 25px; display: flex; align-items: center; gap: 10px; padding: 0 6px 0 16px;
  background: rgba(255,255,255,0.78); -webkit-backdrop-filter: blur(22px) saturate(180%); backdrop-filter: blur(22px) saturate(180%);
  border: 1px solid rgba(255,255,255,0.75); box-shadow: 0 1px 2px rgba(16,42,67,0.06), 0 12px 32px rgba(16,42,67,0.16); }
.ga-sok-ikon { color: #5b6f7b; }
.ga-sok-text { flex: 1; font-size: 16px; color: #6b7d88; letter-spacing: -0.1px; }
.ga-filterknapp { position: relative; width: 38px; height: 38px; border-radius: 50%; border: 0; background: rgba(16,42,67,0.06); color: #1e3a4c;
  display: flex; align-items: center; justify-content: center; cursor: pointer; }
.ga-filterknapp.aktiv { background: #1e5c82; color: #fff; }
.ga-bricka { position: absolute; top: -2px; right: -2px; min-width: 17px; height: 17px; border-radius: 9px; background: #c2410c; color: #fff;
  font-size: 10.5px; font-weight: 700; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 2px #fff; }
.ga-chips { display: flex; align-items: center; gap: 8px; overflow-x: auto; padding: 10px 12px 6px; scrollbar-width: none; }
.ga-chips::-webkit-scrollbar { display: none; }
.ga-chip { flex: 0 0 auto; height: 36px; display: inline-flex; align-items: center; gap: 7px; padding: 0 13px 0 6px; border-radius: 18px;
  font: 600 13.5px/1 Inter, system-ui, sans-serif; color: #10212c; cursor: pointer; letter-spacing: -0.1px;
  background: rgba(255,255,255,0.8); -webkit-backdrop-filter: blur(18px) saturate(180%); backdrop-filter: blur(18px) saturate(180%);
  border: 1px solid rgba(255,255,255,0.75); box-shadow: 0 1px 2px rgba(16,42,67,0.06), 0 6px 16px rgba(16,42,67,0.12); }
.ga-chip.vald { color: #fff; }
.ga-chip-ikon { width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.ga-region { padding: 0 11px 0 12px; gap: 6px; color: #1e3a4c; }
.ga-region.vald { background: #1e5c82; border-color: #1e5c82; color: #fff; }
.ga-skiljelinje { flex: 0 0 auto; width: 1px; height: 20px; background: rgba(16,42,67,0.16); }
.ga-meny { position: absolute; left: 12px; top: 112px; width: 220px; padding: 6px; border-radius: 18px; display: flex; flex-direction: column;
  background: rgba(255,255,255,0.86); -webkit-backdrop-filter: blur(24px) saturate(180%); backdrop-filter: blur(24px) saturate(180%);
  box-shadow: 0 16px 40px rgba(16,42,67,0.22); border: 1px solid rgba(255,255,255,0.8); }
.ga-meny button { text-align: left; padding: 11px 12px; border: 0; background: none; border-radius: 12px; font: 500 15px Inter, system-ui, sans-serif; color: #10212c; cursor: pointer; }
.ga-meny button.vald { background: rgba(30,92,130,0.1); color: #1e5c82; font-weight: 650; }

.ga-kontroller { position: absolute; right: 12px; top: calc(env(safe-area-inset-top, 0px) + 122px); display: flex; flex-direction: column; gap: 10px; z-index: 4; }
.ga-zoom { width: 44px; border-radius: 14px; display: flex; flex-direction: column; overflow: hidden; }
.ga-zoom button, .ga-rund { width: 44px; height: 44px; border: 0; background: none; color: #1e3a4c; display: flex; align-items: center; justify-content: center; cursor: pointer; }
.ga-zoom span { height: 1px; margin: 0 9px; background: rgba(16,42,67,0.12); }
.ga-rund { border-radius: 14px; background: rgba(255,255,255,0.74); }

.ga-vader { position: absolute; left: 12px; bottom: 124px; z-index: 4; height: 34px; padding: 0 12px; border-radius: 17px; display: flex; align-items: center; gap: 8px;
  font: 650 13px/1 Inter, system-ui, sans-serif; color: #10212c; }
.ga-vader-temp { display: inline-flex; align-items: center; gap: 5px; }
.ga-vader-sep { width: 1px; height: 14px; background: rgba(16,42,67,0.15); }
.ga-vader-vind { display: inline-flex; align-items: center; gap: 4px; color: #1e3a4c; }
.ga-vader-vind span { color: #1e5c82; }
.ga-vader-kalla { font-size: 9.5px; font-weight: 600; color: #6b7d88; letter-spacing: 0.3px; }

.ga-gardin { position: absolute; left: 0; right: 0; bottom: 0; z-index: 6; height: 112px; padding-bottom: 14px; box-sizing: border-box; border-radius: 24px 24px 0 0;
  background: rgba(255,255,255,0.8); -webkit-backdrop-filter: blur(26px) saturate(180%); backdrop-filter: blur(26px) saturate(180%);
  border-top: 1px solid rgba(255,255,255,0.8); box-shadow: 0 -8px 30px rgba(16,42,67,0.12); transition: height 320ms cubic-bezier(0.32,0.72,0,1);
  display: flex; flex-direction: column; }
.ga-gardin.oppen { height: 66%; }
.ga-grepp { flex: 0 0 auto; height: 20px; border: 0; background: none; display: flex; align-items: center; justify-content: center; cursor: pointer; }
.ga-grepp span { width: 38px; height: 5px; border-radius: 3px; background: rgba(16,42,67,0.2); }
.ga-gardin-topp { display: flex; align-items: center; gap: 12px; padding: 2px 72px 12px 18px; cursor: pointer; }
.ga-gardin-titel { min-width: 0; }
.ga-gardin.oppen .ga-bildstack { display: none; }
.ga-rubrik { margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font: 750 22px/1.15 Inter, system-ui, sans-serif; letter-spacing: -0.5px; color: #0d1d27; }
.ga-underrubrik { margin: 4px 0 0; font: 500 13.5px/1.2 Inter, system-ui, sans-serif; color: #5f717c; }
.ga-bildstack { display: flex; flex: 0 0 auto; }
.ga-bildstack img { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; box-shadow: 0 0 0 2.5px #fff, 0 3px 8px rgba(16,42,67,0.18); }
.ga-bildstack img + img { margin-left: -14px; }
.ga-lista { list-style: none; margin: 0; padding: 0 0 20px; overflow-y: auto; flex: 1; }
.ga-gardin:not(.oppen) .ga-lista { visibility: hidden; }
.ga-rad { position: relative; display: flex; align-items: center; gap: 13px; padding: 10px 18px; }
.ga-rad + .ga-rad::before { content: ''; position: absolute; top: 0; left: 87px; right: 0; height: 1px; background: rgba(16,42,67,0.08); }
.ga-rad-text { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.ga-rad-namn { font: 650 15.5px/1.25 Inter, system-ui, sans-serif; letter-spacing: -0.2px; color: #0d1d27; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ga-rad-meta { font: 500 13px/1.2 Inter, system-ui, sans-serif; color: #66777f; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ga-rad-lank { position: absolute; inset: 0; }

.ga-dimma { position: absolute; inset: 0; z-index: 9; background: rgba(10,25,35,0.22); }
.ga-fp { position: absolute; left: 0; right: 0; bottom: 0; z-index: 10; border-radius: 24px 24px 0 0; padding: 18px 16px 16px;
  background: rgba(255,255,255,0.9); -webkit-backdrop-filter: blur(28px) saturate(180%); backdrop-filter: blur(28px) saturate(180%); box-shadow: 0 -10px 40px rgba(16,42,67,0.2); }
.ga-fp .fp-topp { display: flex; justify-content: space-between; align-items: center; padding: 0 4px 10px; }
.ga-fp .fp-rubrik { font: 750 20px Inter, system-ui, sans-serif; letter-spacing: -0.4px; }
.ga-fp .fp-rensa { border: 0; background: none; color: #1e5c82; font: 600 15px Inter, system-ui, sans-serif; cursor: pointer; }
.ga-fp .fp-rensa:disabled { color: #a3b0b7; }
.ga-fp .fp-lista { max-height: 52vh; overflow-y: auto; background: rgba(255,255,255,0.7); border-radius: 16px; }
.ga-fp .fp-rad { width: 100%; display: flex; align-items: center; gap: 12px; padding: 10px 14px; border: 0; background: none; cursor: pointer; font: 500 15.5px Inter, system-ui, sans-serif; color: #10212c; }
.ga-fp .fp-rad + .fp-rad { border-top: 1px solid rgba(16,42,67,0.07); }
.ga-fp .fp-ikon { width: 30px; height: 30px; border-radius: 9px; display: flex; align-items: center; justify-content: center; }
.ga-fp .fp-ikon-allt { background: #1e5c82; }
.ga-fp .fp-namn { flex: 1; text-align: left; }
.ga-fp .fp-antal { color: #7a8a93; font-size: 14px; font-variant-numeric: tabular-nums; }
.ga-fp .fp-bock { width: 22px; height: 22px; border-radius: 50%; border: 1.5px solid rgba(16,42,67,0.22); }
.ga-fp .fp-rad.vald .fp-bock { border-color: #1e5c82; background: #1e5c82 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E") center/14px no-repeat; }
.ga-fp .fp-visa { margin-top: 12px; width: 100%; height: 50px; border: 0; border-radius: 15px; background: #1e5c82; color: #fff; font: 650 16px Inter, system-ui, sans-serif; cursor: pointer; }

@media (min-width: 1024px) {
  .ga-skal { height: 100dvh; }
  .ga-topp { left: 404px; right: 76px; top: 16px; }
  .ga-sok { position: absolute; left: -388px; top: 0; width: 340px; margin: 0; }
  .ga-chips { padding: 0 16px; height: 50px; }
  .ga-meny { left: 16px; top: 58px; }
  .ga-gardin { left: 16px; top: 82px; bottom: 16px; width: 372px; height: auto; border-radius: 22px; border: 1px solid rgba(255,255,255,0.8); }
  .ga-gardin .ga-lista { visibility: visible !important; }
  .ga-grepp, .ga-bildstack { display: none; }
  .ga-gardin-topp { padding: 18px 18px 12px; cursor: default; }
  .ga-gardin { padding-bottom: 0; }
  .ga-kontroller { top: 16px; right: 16px; }
  .ga-vader { left: 404px; bottom: 20px; }
  .ga-attr { bottom: 6px; }
  .ga-fp { left: 50%; right: auto; bottom: auto; top: 50%; width: 420px; transform: translate(-50%, -50%); border-radius: 24px; }
}
`
