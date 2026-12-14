/**
 * Tre riktningar för appens topprad (AppTopBar) på mobil, 2026-12-14.
 * Tom: "Jag gillar Instagrams top bar, kan vi ta lite inspo till svallas? Tycker vår ser lite
 * tråkig ut, inte så premium. Ser mer ut som en gammal Windows top bar".
 *
 * Idag: kopia av AppTopBar med samma stilar (halvgenomskinlig vit rad, linje under,
 *       blå ikoner med 2 px streck, räknare från RAKNARE_STIL).
 * A Ren:    loggan till vänster som i dag. Raden har samma färg som flikraden under,
 *           ingen linje, tunna mörka ikoner. Loggan blir det enda färgade.
 * B Mitten: loggan i mitten, sök till vänster, meddelanden och notiser till höger.
 * C Glas:   ingen rad alls. Loggan står direkt på sidan och de tre knapparna ligger i en
 *           liten kapsel av frostat glas. När man skrollat flyter loggan i en egen glaskapsel.
 *
 * Loggan är SvallaLogo i sin fasta storlek (90 x 28, Max 2026-11-25), färg som i dag.
 * Flikraden Flöde · Forum · Topplista är den riktiga komponenten, oförändrad.
 * Inlägget under är en platshållare (grå streck, Svallas egen bild), ingen riktig användare.
 *
 * ?r=idag|A|B|C  &t=ljus|mork  &l=topp|skroll   (utan r visas alla)
 * &bild=1 visar bara en telefon i 1,6 gånger storlek, för skärmbilder.
 */
import type { CSSProperties, ReactNode } from 'react'
import SvallaLogo from '@/components/SvallaLogo'
import Icon from '@/components/Icon'
import FlodeFlikar from '@/components/FlodeFlikar'
import { RAKNARE_STIL, TOPPKNAPP_STIL } from '@/components/toppradStil'

const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif"

type P = {
  mork: boolean
  bg: string; white: string; sea: string; txt: string; txt3: string
  grad: string; gradTopp: string
  kort: string; streck: string
  glas: string; glasKant: string
  idagRad: string; idagKant: string
}
const LJUS: P = {
  mork: false,
  bg: '#f7f1e7', white: '#fffdf8', sea: '#1e5c82', txt: '#192830', txt3: '#52717f',
  // Flödets toning (feed/page.tsx, feed-ambient-top)
  grad: 'linear-gradient(180deg, #e9d9c4 0%, #e4dfd1 25%, #dbe6e7 55%, #f7f1e7 100%)', gradTopp: '#e9d9c4',
  kort: '#fffdf8', streck: 'rgba(25,40,48,0.10)',
  glas: 'rgba(255,253,248,0.72)', glasKant: 'rgba(25,40,48,0.10)',
  idagRad: 'rgba(255,255,255,0.55)', idagKant: 'rgba(10,123,140,0.10)',
}
const MORK: P = {
  mork: true,
  bg: '#070f18', white: '#0f1e2c', sea: '#4ab8d4', txt: '#d8eaf4', txt3: '#6a98aa',
  grad: 'linear-gradient(180deg, #07141f 0%, #091824 30%, #0c1e2e 60%, #070f18 100%)', gradTopp: '#07141f',
  kort: '#0f1e2c', streck: 'rgba(216,234,244,0.10)',
  glas: 'rgba(12,26,40,0.70)', glasKant: 'rgba(216,234,244,0.08)',
  // globals.css: [data-theme="dark"] header tvingar denna bakgrund och kant
  idagRad: 'rgba(9,21,37,0.97)', idagKant: 'rgba(74,184,212,0.10)',
}

/** Sidans färgvariabler, så att de riktiga komponenterna (loggan, flikarna) får rätt tema. */
function vars(p: P): CSSProperties {
  return {
    '--sea': p.sea, '--txt': p.txt, '--txt3': p.txt3, '--bg': p.bg, '--white': p.white,
    '--acc-knapp': '#b5591a',
  } as CSSProperties
}

// Nyare Lucide-former (ISC-licens): rundare pratbubbla och klocka än dagens.
const NY = {
  sok: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  prat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  klocka: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
}
function Ikon({ d, size = 24, w = 1.6 }: { d: string; size?: number; w?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={w}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'block' }}
    dangerouslySetInnerHTML={{ __html: d }} />
}

/** Räknaren i de nya riktningarna: lite mindre och tätare än i dag, samma orange. */
function Raknare({ n, kant }: { n: number; kant: string }) {
  return <span style={{
    position: 'absolute', top: 3, right: 1, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 8,
    background: '#b5591a', boxShadow: `0 0 0 2px ${kant}`, color: '#fff',
    fontSize: 10.5, fontWeight: 700, lineHeight: '16px', textAlign: 'center', boxSizing: 'border-box',
    fontFamily: SYS, letterSpacing: '-0.01em',
  }}>{n}</span>
}
function NyKnapp({ d, p, n, kant }: { d: string; p: P; n?: number; kant: string }) {
  return (
    <span style={{ width: 40, height: 40, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', color: p.txt }}>
      <Ikon d={d} />
      {n ? <Raknare n={n} kant={kant} /> : null}
    </span>
  )
}

function Statusrad({ p, bakgrund }: { p: P; bakgrund: string }) {
  return (
    <div style={{ height: 50, background: bakgrund, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 30px 0 34px', color: p.txt, fontFamily: SYS }}>
      <span style={{ fontSize: 16, fontWeight: 600, letterSpacing: '-0.01em' }}>9:41</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }} aria-hidden="true">
        <svg width="18" height="11" viewBox="0 0 18 11"><g fill="currentColor">{[0, 1, 2, 3].map(i => <rect key={i} x={i * 5} y={8 - i * 2.6} width="3.2" height={3 + i * 2.6} rx="1" />)}</g></svg>
        <svg width="16" height="11" viewBox="0 0 16 11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M1 4a10 10 0 0 1 14 0" /><path d="M3.6 6.6a6.3 6.3 0 0 1 8.8 0" /><path d="M6.3 9.2a2.4 2.4 0 0 1 3.4 0" /></svg>
        <svg width="26" height="12" viewBox="0 0 26 12"><rect x="0.6" y="0.6" width="22" height="10.8" rx="3.4" fill="none" stroke="currentColor" strokeOpacity=".4" /><rect x="2.2" y="2.2" width="16" height="7.6" rx="2" fill="currentColor" /><rect x="23.6" y="4" width="1.6" height="4" rx=".8" fill="currentColor" fillOpacity=".4" /></svg>
      </span>
    </div>
  )
}

/* ── Raderna ─────────────────────────────────────────────────────────────── */

/** Dagens rad, samma stilar som AppTopBar + TopBarAtgarder (Flödet skickar bakgrund 0.55 vit). */
function RadIdag({ p }: { p: P }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, padding: '2px 8px 2px 16px',
      background: p.idagRad, backdropFilter: 'saturate(1.4) blur(16px)', WebkitBackdropFilter: 'saturate(1.4) blur(16px)',
      borderBottom: `1px solid ${p.idagKant}`,
    }}>
      <div style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'inline-flex', alignItems: 'center', minHeight: 32 }}><SvallaLogo color="var(--sea)" /></span></div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <span style={{ ...TOPPKNAPP_STIL }}><Icon name="search" size={22} stroke={2} /></span>
        <span style={{ ...TOPPKNAPP_STIL }}><Icon name="messageCircle" size={22} stroke={2} /><span style={RAKNARE_STIL}>2</span></span>
        <span style={{ ...TOPPKNAPP_STIL }}><Icon name="bell" size={22} stroke={2} /><span style={RAKNARE_STIL}>3</span></span>
      </div>
    </div>
  )
}

function Hoger({ p, kant }: { p: P; kant: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      <NyKnapp d={NY.prat} p={p} n={2} kant={kant} />
      <NyKnapp d={NY.klocka} p={p} n={3} kant={kant} />
    </div>
  )
}

/** A Ren: samma placering som i dag. */
function RadA({ p }: { p: P }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', minHeight: 44, padding: '2px 10px 2px 18px', background: p.white }}>
      <div style={{ flex: 1 }}><SvallaLogo color="var(--sea)" /></div>
      <NyKnapp d={NY.sok} p={p} kant={p.white} />
      <Hoger p={p} kant={p.white} />
    </div>
  )
}

/** B Mitten: loggan i mitten. */
function RadB({ p }: { p: P }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', minHeight: 44, padding: '2px 10px', background: p.white }}>
      <div style={{ display: 'flex' }}><NyKnapp d={NY.sok} p={p} kant={p.white} /></div>
      <SvallaLogo color="var(--sea)" />
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><Hoger p={p} kant={p.white} /></div>
    </div>
  )
}

/** C Glas: ingen rad. Loggan på sidan, knapparna i en glaskapsel. Skrollat: loggan i egen kapsel. */
function Kapsel({ p, children, pad }: { p: P; children: ReactNode; pad: string }) {
  return (
    <span style={{
      display: 'flex', alignItems: 'center', height: 44, padding: pad, borderRadius: 22,
      background: p.glas, backdropFilter: 'saturate(1.8) blur(20px)', WebkitBackdropFilter: 'saturate(1.8) blur(20px)',
      boxShadow: p.mork
        ? `0 0 0 0.5px ${p.glasKant}, 0 6px 20px rgba(0,0,0,0.35)`
        : `0 0 0 0.5px ${p.glasKant}, 0 6px 20px rgba(20,40,60,0.10)`,
    }}>{children}</span>
  )
}
function RadC({ p, skroll }: { p: P; skroll: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 52, padding: '4px 12px 4px 18px' }}>
      {skroll
        ? <span style={{ marginLeft: -8 }}><Kapsel p={p} pad="0 14px"><SvallaLogo color="var(--sea)" /></Kapsel></span>
        : <SvallaLogo color="var(--sea)" />}
      <Kapsel p={p} pad="0 4px">
        <NyKnapp d={NY.sok} p={p} kant={p.white} />
        <NyKnapp d={NY.prat} p={p} n={2} kant={p.white} />
        <NyKnapp d={NY.klocka} p={p} n={3} kant={p.white} />
      </Kapsel>
    </div>
  )
}

/* ── Sidan under raden ───────────────────────────────────────────────────── */

function Streck({ w, h = 10, p, o = 1 }: { w: number | string; h?: number; p: P; o?: number }) {
  return <span style={{ display: 'block', width: w, height: h, borderRadius: h / 2, background: p.streck, opacity: o }} />
}

/** Ett inlägg som platshållare: grå streck och Svallas egen bild. */
function Inlagg({ p }: { p: P }) {
  return (
    <div style={{ margin: '0 12px 14px', borderRadius: 18, background: p.kort, overflow: 'hidden', boxShadow: p.mork ? 'none' : '0 1px 0 rgba(0,45,60,.04), 0 2px 8px rgba(0,45,60,.06)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px' }}>
        <span style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(140deg, #2d7d8a, #1e5c82)' }} />
        <span style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><Streck w={110} p={p} /><Streck w={70} h={8} p={p} o={0.7} /></span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/kreativ/scen-vastkust-kvall.webp" alt="" style={{ display: 'block', width: '100%', height: 250, objectFit: 'cover' }} />
      <div style={{ padding: '12px 14px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}><Streck w="80%" p={p} /><Streck w="55%" p={p} /></div>
    </div>
  )
}

type R = 'idag' | 'A' | 'B' | 'C'

/** En telefon, de översta 580 px av Flödet. */
function Telefon({ r, p, skroll }: { r: R; p: P; skroll: boolean }) {
  // Raden (och statusraden ovanför den) för varje riktning.
  let topp: ReactNode
  if (r === 'idag') {
    // I dag syns sidans bakgrund i statusraden (html har padding-top för notchen).
    topp = <><Statusrad p={p} bakgrund={p.bg} /><RadIdag p={p} /></>
  } else if (r === 'A') {
    topp = <div style={{ background: p.white }}><Statusrad p={p} bakgrund="transparent" /><RadA p={p} /></div>
  } else if (r === 'B') {
    topp = <div style={{ background: p.white }}><Statusrad p={p} bakgrund="transparent" /><RadB p={p} /></div>
  } else {
    // Skrollat: en mjuk toning bakom telefonens statusrad, så att klockan går att läsa över innehållet.
    const toning = skroll ? `linear-gradient(180deg, ${p.white} 0%, ${p.white}E6 55%, ${p.white}00 100%)` : 'transparent'
    topp = <div><Statusrad p={p} bakgrund={toning} /><RadC p={p} skroll={skroll} /></div>
  }

  return (
    <div data-telefon={`${r}-${p.mork ? 'mork' : 'ljus'}-${skroll ? 'skroll' : 'topp'}`} style={{
      ...vars(p), width: 390, height: 580, borderRadius: 44, overflow: 'hidden', position: 'relative', flexShrink: 0,
      background: p.bg, fontFamily: SYS, color: p.txt,
      boxShadow: p.mork ? '0 0 0 1px rgba(255,255,255,.08), 0 24px 60px rgba(0,0,0,.5)' : '0 0 0 1px rgba(0,0,0,.08), 0 24px 60px rgba(20,30,45,.18)',
    }}>
      {skroll ? (
        <>
          {/* Skrollat: flikraden har skrollat bort, raden har kommit tillbaka och bilden i ett inlägg
              passerar under den. */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: -80, bottom: 0, background: p.bg }}>
            <Inlagg p={p} />
            <Inlagg p={p} />
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, zIndex: 2 }}>{topp}</div>
        </>
      ) : (
        <div style={{ background: p.grad, height: '100%' }}>
          {topp}
          <FlodeFlikar aktiv="flode" bakgrund="var(--white)" />
          <div style={{ padding: '16px 18px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Streck w={150} h={14} p={p} /><Streck w={220} p={p} o={0.7} />
          </div>
          <Inlagg p={p} />
        </div>
      )}
    </div>
  )
}

const NAMN: Record<R, string> = { idag: 'I dag', A: 'A Ren', B: 'B Mitten', C: 'C Glas' }
const TEXT: Record<R, string> = {
  idag: 'Halvgenomskinlig vit rad med linje under, blå ikoner med tjocka streck.',
  A: 'Loggan till vänster som i dag. Raden har samma färg som flikraden, ingen linje, tunna mörka ikoner. Loggan blir det enda färgade.',
  B: 'Loggan i mitten. Sök till vänster, meddelanden och notiser till höger. Samma rena yta som A.',
  C: 'Ingen rad alls. Loggan står direkt på sidan och knapparna ligger i en liten kapsel av frostat glas. När man skrollat flyter loggan i en egen glaskapsel.',
}

export default function Riktningar({ r, t, l, bild }: { r?: string; t?: string; l?: string; bild?: string }) {
  if (bild === '1') {
    const rr: R = r === 'A' || r === 'B' || r === 'C' ? r : 'idag'
    return (
      <main style={{ background: '#d9dde2', minHeight: '100vh', padding: 0 }}>
        <div style={{ zoom: 1.6, width: 390, padding: 0 } as CSSProperties}>
          <Telefon r={rr} p={t === 'mork' ? MORK : LJUS} skroll={l === 'skroll'} />
        </div>
      </main>
    )
  }
  const valda: R[] = r === 'idag' || r === 'A' || r === 'B' || r === 'C' ? [r] : ['idag', 'A', 'B', 'C']
  const teman: P[] = t === 'mork' ? [MORK] : t === 'ljus' ? [LJUS] : [LJUS, MORK]
  const lagen: boolean[] = l === 'skroll' ? [true] : l === 'topp' ? [false] : [false, true]
  return (
    <main style={{ minHeight: '100vh', background: '#d9dde2', padding: '28px 0 60px', fontFamily: SYS }}>
      <div style={{ maxWidth: 1760, margin: '0 auto', padding: '0 20px' }}>
        <h1 style={{ fontSize: 22, margin: '0 0 4px', color: '#192830' }}>Toppraden: tre riktningar</h1>
        <p style={{ fontSize: 14, margin: '0 0 24px', color: '#3d5865' }}>Förhandsvisning. Bara bilder, den riktiga toppraden är orörd. Siffrorna 2 och 3 visar var olästa hamnar.</p>
        {valda.map(rr => (
          <section key={rr} style={{ marginBottom: 40 }}>
            <h2 style={{ fontSize: 18, margin: '0 0 4px', color: '#192830' }}>{NAMN[rr]}</h2>
            <p style={{ fontSize: 14, margin: '0 0 14px', color: '#3d5865', maxWidth: 640 }}>{TEXT[rr]}</p>
            <div style={{ display: 'flex', gap: 24, overflowX: 'auto', padding: '6px 4px 30px' }}>
              {teman.flatMap(p => lagen.map(s => <Telefon key={`${p.mork}-${s}`} r={rr} p={p} skroll={s} />))}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}
