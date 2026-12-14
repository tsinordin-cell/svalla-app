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
 *
 * Runda 2 (Tom 18:57Z: "Såhär långt tycker jag B ser bäst ut. Men känns verkligen inte som att du
 * ansträngt dig"). Tre varianter av B, loggan i mitten i alla:
 * B1 Ordmärket: stort ordmärke i mitten på varmvitt, skeppsklocka för notiser. Raden krymper till
 *    dagens loggstorlek och blir frostat glas när man skrollar.
 * B2 Havet: djupblått havsband med vit logga och en våg som går över i flikraden.
 * B3 Havsljus: ljust havsband som tonar ut i flikraden, allt i havsblått.
 * Ordmärket är samma form som SvallaLogo, bara större (132 px brett i stället för 90). Storleken
 * är Max beslut (2026-11-25), så B1–B3 kräver hans ja innan något byggs.
 * &bild=1 visar bara en telefon i 1,6 gånger storlek, för skärmbilder.
 */
import type { CSSProperties, ReactNode } from 'react'
import SvallaLogo from '@/components/SvallaLogo'
import Icon from '@/components/Icon'
import FlodeFlikar from '@/components/FlodeFlikar'
import { RAKNARE_STIL, TOPPKNAPP_STIL } from '@/components/toppradStil'
import { ORDBILD_LITEN } from '@/components/svallaOrdbild'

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


/* ── Runda 2: B1–B3 ─────────────────────────────────────────────────────── */

/** Samma form som SvallaLogo (segel + SVALLA), ritad i en annan storlek. */
function Ordmarke({ color, bredd }: { color: string; bredd: number }) {
  return (
    // aria-label skiljer sig från loggans: globals.css låser svg[aria-label="Svalla"] till 90 x 28 px.
    <svg viewBox="0 0 90 28" width={bredd} height={bredd * 28 / 90} aria-label="Svalla ordmärke" style={{ display: 'block', flexShrink: 0 }}>
      <g transform="translate(0,2)">
        <line x1="9" y1="20" x2="9" y2="3" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
        <path d="M9,4 L18,18 L9,18 Z" fill={color} opacity="0.9" />
        <path d="M9,8 L1,17 L9,17 Z" fill={color} opacity="0.5" />
        <path d="M2,20 Q6,17.5 9,20 Q12,17.5 17,20" stroke={color} strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.7" />
      </g>
      <path transform="translate(23 20) scale(0.0155) translate(-55 0)" fill={color} d={ORDBILD_LITEN} />
    </svg>
  )
}

/** Skeppsklocka: klocka med krona och rep, i stället för en vanlig ringklocka. */
const SKEPPSKLOCKA = '<path d="M12 2.2v2.3"/><path d="M9.6 4.5h4.8"/><path d="M6.8 15.6c.2-5.6 2.1-9.1 5.2-9.1s5 3.5 5.2 9.1"/><path d="M5 16.2h14"/><path d="M12 16.6v2.2"/><circle cx="12" cy="19.9" r="1.15"/>'

function Knapp2({ d, farg, n, kant, w = 1.5 }: { d: string; farg: string; n?: number; kant: string; w?: number }) {
  return (
    <span style={{ width: 42, height: 42, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', color: farg }}>
      <Ikon d={d} size={25} w={w} />
      {n ? <Raknare n={n} kant={kant} /> : null}
    </span>
  )
}

/** Raden med loggan i mitten. Stor överst, liten när man skrollat. */
function MittRad({ farg, logga, kant, skroll, w }: { farg: string; logga: string; kant: string; skroll: boolean; w?: number }) {
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center',
      minHeight: skroll ? 44 : 62, padding: skroll ? '0 10px' : '0 10px 6px',
    }}>
      <div style={{ display: 'flex' }}><Knapp2 d={NY.sok} farg={farg} kant={kant} w={w} /></div>
      <Ordmarke color={logga} bredd={skroll ? 90 : 132} />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
        <Knapp2 d={NY.prat} farg={farg} n={2} kant={kant} w={w} />
        <Knapp2 d={SKEPPSKLOCKA} farg={farg} n={3} kant={kant} w={w} />
      </div>
    </div>
  )
}

const HAV_LJUS = 'linear-gradient(165deg, #13202f 0%, #22384f 45%, #1e5c82 100%)'
const HAV_MORK = 'linear-gradient(165deg, #060d16 0%, #0e2233 50%, #164a6a 100%)'

/** Vågkant längst ner i ett band: två vågor, den bakre halvgenomskinlig. */
function Vag({ fyll }: { fyll: string }) {
  return (
    <svg viewBox="0 0 390 24" preserveAspectRatio="none" aria-hidden="true" style={{ display: 'block', width: '100%', height: 24, marginTop: -23, position: 'relative' }}>
      <path d="M0 13 C 70 2, 140 4, 215 13 S 340 21, 390 10 L390 24 L0 24 Z" fill={fyll} fillOpacity=".35" />
      <path d="M0 16 C 55 6, 125 6, 190 15 S 320 24, 390 13 L390 24 L0 24 Z" fill={fyll} />
    </svg>
  )
}

function ToppB2({ p, skroll }: { p: P; skroll: boolean }) {
  const hav = p.mork ? HAV_MORK : HAV_LJUS
  if (skroll) {
    return (
      <div style={{ background: p.mork ? 'rgba(6,13,22,0.82)' : 'rgba(19,32,47,0.84)', backdropFilter: 'saturate(1.6) blur(20px)', WebkitBackdropFilter: 'saturate(1.6) blur(20px)' }}>
        <Statusrad p={{ ...p, txt: '#ffffff' }} bakgrund="transparent" />
        <MittRad farg="#ffffff" logga="#ffffff" kant="#1a2d40" skroll />
      </div>
    )
  }
  return (
    <div style={{ background: hav, position: 'relative' }}>
      {/* svaga ljuspunkter, samma bildspråk som havsbilden på inloggningssidan */}
      <svg viewBox="0 0 390 130" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        {[[34, 62, .5], [78, 30, .35], [118, 96, .3], [150, 18, .45], [206, 40, .25], [248, 104, .3], [272, 22, .4], [318, 70, .35], [356, 32, .5], [372, 98, .25], [96, 118, .2], [300, 120, .2]].map(([x, y, o], i) =>
          <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.1 : 0.8} fill="#ffffff" fillOpacity={o} />)}
      </svg>
      <Statusrad p={{ ...p, txt: '#ffffff' }} bakgrund="transparent" />
      <div style={{ paddingBottom: 16 }}><MittRad farg="#ffffff" logga="#ffffff" kant="#1a3a55" skroll={false} /></div>
      <Vag fyll={p.white} />
    </div>
  )
}

/**
 * Flikraden, tre förslag (Tom 2026-12-14 19:56Z: "Jag skulle vilja hitta en annan plats eller
 * lösning Flöde - Forum - Topplista. Den smälter inte in bra just nu").
 * F1 I bandet: flikarna står i det blåa bandet under loggan, vit text och ett kort vitt streck.
 * F2 Segmentknapp: en rundad knapprad av glas i bandet, den valda fliken är vit.
 * F3 Kapslar under vågen: ingen vit list. Tre små kapslar direkt på sidan under vågen.
 * Tom 20:08Z: "inte tar mer plats än vad befintlig lösning gör". Alla tre är lika höga som i dag eller lägre.
 */
type F = 'F1' | 'F2' | 'F3'
const FLIKNAMN = ['Flöde', 'Forum', 'Topplista']

function BandFlikar({ p }: { p: P }) {
  return (
    <nav aria-label="Flöde, Forum och Topplista" style={{ display: 'flex', padding: '0 12px' }}>
      {FLIKNAMN.map((n, i) => {
        const ar = i === 0
        return (
          <span key={n} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '8px 0 4px' }}>
            <span style={{ fontSize: 14.5, fontWeight: ar ? 700 : 600, letterSpacing: '.01em', color: ar ? '#ffffff' : (p.mork ? 'rgba(216,234,244,0.62)' : 'rgba(255,255,255,0.66)') }}>{n}</span>
            <span style={{ width: 22, height: 3, borderRadius: 2, background: ar ? '#ffffff' : 'transparent' }} />
          </span>
        )
      })}
    </nav>
  )
}

function SegmentFlikar({ p }: { p: P }) {
  return (
    <nav aria-label="Flöde, Forum och Topplista" style={{
      display: 'flex', margin: '0 20px', padding: 3, borderRadius: 999,
      background: 'rgba(255,255,255,0.10)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.14)',
    }}>
      {FLIKNAMN.map((n, i) => {
        const ar = i === 0
        return (
          <span key={n} style={{
            flex: 1, textAlign: 'center', padding: '6px 0', borderRadius: 999,
            fontSize: 14, fontWeight: ar ? 700 : 600,
            color: ar ? (p.mork ? '#0e2233' : '#13202f') : 'rgba(255,255,255,0.80)',
            background: ar ? (p.mork ? 'rgba(232,242,247,0.94)' : '#ffffff') : 'transparent',
            boxShadow: ar ? '0 2px 8px rgba(0,0,0,0.22)' : 'none',
          }}>{n}</span>
        )
      })}
    </nav>
  )
}

function KapselFlikar({ p }: { p: P }) {
  return (
    <nav aria-label="Flöde, Forum och Topplista" style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '4px 16px 2px', position: 'relative' }}>
      {FLIKNAMN.map((n, i) => {
        const ar = i === 0
        return (
          <span key={n} style={{
            padding: '8px 18px', borderRadius: 999, fontSize: 14, fontWeight: ar ? 700 : 600,
            color: ar ? (p.mork ? '#06141e' : '#ffffff') : p.txt3,
            background: ar ? (p.mork ? '#4ab8d4' : '#1e5c82') : (p.mork ? 'rgba(216,234,244,0.07)' : 'rgba(25,40,48,0.06)'),
          }}>{n}</span>
        )
      })}
    </nav>
  )
}

/** B2 som den är live, med flikarna i ett av de tre förslagen. */
function ToppFlik({ p, f }: { p: P; f: F }) {
  const hav = p.mork ? HAV_MORK : HAV_LJUS
  return (
    <div style={{ background: hav, position: 'relative' }}>
      <svg viewBox="0 0 390 130" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        {[[34, 62, .5], [78, 30, .35], [118, 96, .3], [150, 18, .45], [206, 40, .25], [248, 104, .3], [272, 22, .4], [318, 70, .35], [356, 32, .5], [372, 98, .25]].map(([x, y, o], i) =>
          <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.1 : 0.8} fill="#ffffff" fillOpacity={o} />)}
      </svg>
      <Statusrad p={{ ...p, txt: '#ffffff' }} bakgrund="transparent" />
      <div style={{ paddingBottom: f === 'F3' ? 16 : 4 }}><MittRad farg="#ffffff" logga="#ffffff" kant="#1a3a55" skroll={false} /></div>
      {f === 'F1' && <div style={{ paddingBottom: 10, position: 'relative' }}><BandFlikar p={p} /></div>}
      {f === 'F2' && <div style={{ paddingBottom: 12, position: 'relative' }}><SegmentFlikar p={p} /></div>}
      <Vag fyll={p.gradTopp} />
    </div>
  )
}

function ToppB3({ p, skroll }: { p: P; skroll: boolean }) {
  const farg = p.mork ? '#4ab8d4' : '#1e5c82'
  if (skroll) {
    return (
      <div style={{ background: p.glas, backdropFilter: 'saturate(1.8) blur(20px)', WebkitBackdropFilter: 'saturate(1.8) blur(20px)', boxShadow: `0 0.5px 0 ${p.glasKant}` }}>
        <Statusrad p={p} bakgrund="transparent" />
        <MittRad farg={farg} logga={farg} kant={p.white} skroll w={1.6} />
      </div>
    )
  }
  const band = p.mork
    ? 'linear-gradient(180deg, #0d2b40 0%, #0f2536 55%, #0f1e2c 100%)'
    : 'linear-gradient(180deg, #cfe3ec 0%, #e3eef0 50%, #fffdf8 100%)'
  return (
    <div style={{ background: band, position: 'relative' }}>
      <Statusrad p={p} bakgrund="transparent" />
      <MittRad farg={farg} logga={farg} kant={p.mork ? '#0f2536' : '#e9f1f1'} skroll={false} w={1.6} />
      {/* två tunna vågstreck, som vattenlinjen i loggan */}
      <svg viewBox="0 0 390 14" preserveAspectRatio="none" aria-hidden="true" style={{ display: 'block', width: '100%', height: 14 }}>
        <path d="M0 6 C 60 1, 120 1, 195 6 S 330 11, 390 5" fill="none" stroke={farg} strokeOpacity=".22" strokeWidth="1.2" />
        <path d="M0 10 C 70 5, 140 6, 210 10 S 340 13, 390 9" fill="none" stroke={farg} strokeOpacity=".12" strokeWidth="1.2" />
      </svg>
    </div>
  )
}

function ToppB1({ p, skroll }: { p: P; skroll: boolean }) {
  if (skroll) {
    return (
      <div style={{ background: p.glas, backdropFilter: 'saturate(1.8) blur(20px)', WebkitBackdropFilter: 'saturate(1.8) blur(20px)', boxShadow: `0 0.5px 0 ${p.glasKant}` }}>
        <Statusrad p={p} bakgrund="transparent" />
        <MittRad farg={p.txt} logga={p.sea} kant={p.white} skroll />
      </div>
    )
  }
  return (
    <div style={{ background: p.white }}>
      <Statusrad p={p} bakgrund="transparent" />
      <MittRad farg={p.txt} logga={p.sea} kant={p.white} skroll={false} />
    </div>
  )
}

type R = 'idag' | 'A' | 'B' | 'C' | 'B1' | 'B2' | 'B3' | F

/** En telefon, de översta 580 px av Flödet. */
function Telefon({ r, p, skroll }: { r: R; p: P; skroll: boolean }) {
  // Raden (och statusraden ovanför den) för varje riktning.
  let topp: ReactNode
  if (r === 'idag') {
    // I dag syns sidans bakgrund i statusraden (html har padding-top för notchen).
    topp = <><Statusrad p={p} bakgrund={p.bg} /><RadIdag p={p} /></>
  } else if (r === 'A') {
    topp = <div style={{ background: p.white }}><Statusrad p={p} bakgrund="transparent" /><RadA p={p} /></div>
  } else if (r === 'B1') {
    topp = <ToppB1 p={p} skroll={skroll} />
  } else if (r === 'B2') {
    topp = <ToppB2 p={p} skroll={skroll} />
  } else if (r === 'F1' || r === 'F2' || r === 'F3') {
    topp = <ToppFlik p={p} f={r} />
  } else if (r === 'B3') {
    topp = <ToppB3 p={p} skroll={skroll} />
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
        r === 'F1' || r === 'F2' || r === 'F3' ? (
          // Flikförslagen: Flödets toning börjar under bandet, så att vågen möter samma färg.
          <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {topp}
            {/* 2 px över bandets underkant, så att ingen kantlinje syns vid 1,6 gångers zoom */}
            <div style={{ background: p.grad, flex: 1, position: 'relative', marginTop: -2, paddingTop: 2 }}>
              {r === 'F3' && <KapselFlikar p={p} />}
              <div style={{ padding: '16px 18px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Streck w={150} h={14} p={p} /><Streck w={220} p={p} o={0.7} />
              </div>
              <Inlagg p={p} />
            </div>
          </div>
        ) : (
        <div style={{ background: p.grad, height: '100%' }}>
          {topp}
          <FlodeFlikar aktiv="flode" bakgrund="var(--white)" />
          <div style={{ padding: '16px 18px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Streck w={150} h={14} p={p} /><Streck w={220} p={p} o={0.7} />
          </div>
          <Inlagg p={p} />
        </div>
        )
      )}
    </div>
  )
}

const NAMN: Record<R, string> = { idag: 'I dag', A: 'A Ren', B: 'B Mitten', C: 'C Glas', B1: 'B1 Ordmärket', B2: 'B2 Havet', B3: 'B3 Havsljus', F1: 'F1 I bandet', F2: 'F2 Segmentknapp', F3: 'F3 Kapslar under vågen' }
const TEXT: Record<R, string> = {
  F1: 'Flikarna står i det blåa bandet under loggan. Vit text, den valda fliken med ett kort vitt streck under. Vågen kommer efter flikarna.',
  F2: 'En rundad knapprad av glas i bandet under loggan. Den valda fliken är en vit kapsel, som en segmentknapp i iOS.',
  F3: 'Bandet som i dag. Den vita listen försvinner, i stället tre små kapslar direkt på sidan under vågen. Den valda är blå.',
  B1: 'Stort ordmärke i mitten på varmvitt, tunna mörka ikoner och en skeppsklocka för notiser. När man skrollar krymper raden till dagens loggstorlek och blir frostat glas.',
  B2: 'Djupblått havsband med vit logga och vita ikoner. En våg går över i flikraden. När man skrollar blir bandet en smal mörk glasrad.',
  B3: 'Ljust havsband som tonar ut i flikraden, med två tunna vågstreck. Loggan och ikonerna i havsblått.',
  idag: 'Halvgenomskinlig vit rad med linje under, blå ikoner med tjocka streck.',
  A: 'Loggan till vänster som i dag. Raden har samma färg som flikraden, ingen linje, tunna mörka ikoner. Loggan blir det enda färgade.',
  B: 'Loggan i mitten. Sök till vänster, meddelanden och notiser till höger. Samma rena yta som A.',
  C: 'Ingen rad alls. Loggan står direkt på sidan och knapparna ligger i en liten kapsel av frostat glas. När man skrollat flyter loggan i en egen glaskapsel.',
}

export default function Riktningar({ r, t, l, bild }: { r?: string; t?: string; l?: string; bild?: string }) {
  if (bild === '1') {
    const rr: R = (['A', 'B', 'C', 'B1', 'B2', 'B3', 'F1', 'F2', 'F3'] as string[]).includes(r ?? '') ? r as R : 'idag'
    return (
      <main style={{ background: '#d9dde2', minHeight: '100vh', padding: 0 }}>
        <div style={{ zoom: 1.6, width: 390, padding: 0 } as CSSProperties}>
          <Telefon r={rr} p={t === 'mork' ? MORK : LJUS} skroll={l === 'skroll'} />
        </div>
      </main>
    )
  }
  const alla: R[] = ['idag', 'A', 'B', 'C', 'B1', 'B2', 'B3', 'F1', 'F2', 'F3']
  const valda: R[] = alla.includes(r as R) ? [r as R] : r === 'runda1' ? ['idag', 'A', 'B', 'C'] : r === 'flikar' ? ['B2', 'F1', 'F2', 'F3'] : ['idag', 'B1', 'B2', 'B3']
  const teman: P[] = t === 'mork' ? [MORK] : t === 'ljus' ? [LJUS] : [LJUS, MORK]
  const lagen: boolean[] = r === 'flikar' || ['F1', 'F2', 'F3'].includes(r ?? '') ? [false] : l === 'skroll' ? [true] : l === 'topp' ? [false] : [false, true]
  return (
    <main style={{ minHeight: '100vh', background: '#d9dde2', padding: '28px 0 60px', fontFamily: SYS }}>
      <div style={{ maxWidth: 1760, margin: '0 auto', padding: '0 20px' }}>
        <h1 style={{ fontSize: 22, margin: '0 0 4px', color: '#192830' }}>{r === 'flikar' ? 'Flikarna Flöde, Forum, Topplista: tre förslag' : 'Toppraden: tre varianter av B'}</h1>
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
