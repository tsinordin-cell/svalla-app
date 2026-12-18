'use client'
/**
 * Tre riktningar för rutan bakom ⋯ på en annan användares profil (ProfileMoreMenu), 2026-12-14.
 * Tom: "Denna ruta kan bli mer premium". Samma stil som nya Inställningar B.
 * A Ark: glider upp nerifrån som iPhones åtgärdsark, profil överst, Avbryt för sig.
 * B Havskort: kort mitt på skärmen med en smal havsbalk och profilen i den.
 * C Två rutor: profilen centrerad, Blockera och Anmäl som två stora rutor bredvid varandra.
 * Bara bilder. Knapparna gör samma sak som i dag. Namnet är ett exempel.
 * ?r=A|B|C&t=ljus|mork
 */
import type { CSSProperties, ReactNode } from 'react'

const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif"
const DISPLAY = 'var(--font-display), Georgia, serif'
const NAMN = 'fredde123567'
// Texterna bygger på det som gäller i dag: blockeringens bekräftelse ("De kan inte längre se
// dina turer eller skicka meddelanden till dig") och anmälans kvitto ("Vi granskar din anmälan").
const BLOCK_TEXT = 'Kan inte se dina turer eller skriva till dig'
const ANMAL_TEXT = 'Svalla granskar det du anmäler'

type P = { kort: string; grupp: string; txt: string; txt2: string; txt3: string; linje: string; sea: string; fara: string; faraBg: string; mork: boolean }
const LJUS: P = { kort: '#ffffff', grupp: '#f2f4f7', txt: '#192830', txt2: '#52717f', txt3: '#8a9ea8', linje: 'rgba(25,40,48,0.08)', sea: '#1e5c82', fara: '#b03a2e', faraBg: 'rgba(176,58,46,0.09)', mork: false }
const MORK: P = { kort: '#132130', grupp: '#0b1622', txt: '#e6eef4', txt2: '#9ab3c2', txt3: '#6d8797', linje: 'rgba(255,255,255,0.08)', sea: '#4ab8d4', fara: '#f28577', faraBg: 'rgba(242,133,119,0.12)', mork: true }
const HAV = 'linear-gradient(165deg, #13202f 0%, #22384f 45%, #1e5c82 100%)'

const IK = {
  ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  flagga: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
  hoger: '<path d="m9 18 6-6-6-6"/>',
}
function Ikon({ d, size = 20, color = 'currentColor', w = 2 }: { d: string; size?: number; color?: string; w?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={w}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, display: 'block' }}
    dangerouslySetInnerHTML={{ __html: d }} />
}
function Avatar({ size, ring }: { size: number; ring?: string }) {
  return <span style={{ width: size, height: size, borderRadius: '50%', flexShrink: 0, background: 'linear-gradient(140deg, #6b4a3a, #c98a5a 55%, #2d7d8a)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: size * 0.4, boxShadow: ring ? `0 0 0 2px ${ring}` : 'none' }}>F</span>
}

/** Profilsidan bakom rutan, suddig och mörklagd som i dag. */
function Bakgrund({ p, children, nere }: { p: P; children: ReactNode; nere?: boolean }) {
  return (
    <div style={{ position: 'relative', height: '100%', overflow: 'hidden', fontFamily: SYS, background: p.mork ? '#0b1622' : '#f5f1ea' }}>
      <div style={{ position: 'absolute', inset: 0, filter: 'blur(5px)', transform: 'scale(1.04)' }}>
        <div style={{ height: 150, background: 'linear-gradient(160deg, #0d2240 0%, #1a4a5e 50%, #0a7b8c 100%)' }} />
        <div style={{ margin: '-40px 0 0 24px' }}><Avatar size={88} /></div>
        <div style={{ margin: '16px 24px', height: 22, width: 170, borderRadius: 6, background: p.mork ? '#2a3d50' : '#c9c2b6' }} />
        {[0, 1, 2].map(i => <div key={i} style={{ margin: '14px 16px', height: 90, borderRadius: 18, background: p.mork ? '#132130' : '#fffdf8' }} />)}
      </div>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,20,35,0.5)' }} />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: nere ? 'flex-end' : 'center', alignItems: 'center', padding: nere ? '0 10px 10px' : '0 22px' }}>
        {children}
      </div>
    </div>
  )
}

function Profil({ p, center }: { p: P; center?: boolean }) {
  return center ? (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <Avatar size={64} />
      <div style={{ fontFamily: DISPLAY, fontSize: 21, fontWeight: 700, color: p.txt }}>@{NAMN}</div>
    </div>
  ) : (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <Avatar size={46} />
      <div>
        <div style={{ fontSize: 18, fontWeight: 650, color: p.txt }}>@{NAMN}</div>
      </div>
    </div>
  )
}

function Rad({ p, ik, t, under, sista }: { p: P; ik: string; t: string; under: string; sista?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 13, padding: '12px 14px', minHeight: 60, borderBottom: sista ? 'none' : `1px solid ${p.linje}` }}>
      <span style={{ width: 36, height: 36, borderRadius: 11, background: p.faraBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={ik} size={19} color={p.fara} /></span>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 16, fontWeight: 600, color: p.fara }}>{t}</div>
        <div style={{ fontSize: 12.5, color: p.txt3, marginTop: 2 }}>{under}</div>
      </div>
      <Ikon d={IK.hoger} size={17} color={p.txt3} />
    </div>
  )
}

function A({ p }: { p: P }) {
  return (
    <Bakgrund p={p} nere>
      <div style={{ width: '100%', background: p.grupp, borderRadius: 24, padding: '10px 12px 12px' }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, background: p.txt3, opacity: 0.4, margin: '0 auto 14px' }} />
        <div style={{ padding: '0 6px 14px' }}><Profil p={p} /></div>
        <div style={{ background: p.kort, borderRadius: 16, overflow: 'hidden' }}>
          <Rad p={p} ik={IK.ban} t="Blockera" under={BLOCK_TEXT} />
          <Rad p={p} ik={IK.flagga} t="Anmäl" under={ANMAL_TEXT} sista />
        </div>
        <div style={{ marginTop: 10, background: p.kort, borderRadius: 16, height: 54, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 650, color: p.sea }}>Avbryt</div>
      </div>
    </Bakgrund>
  )
}

function B({ p }: { p: P }) {
  return (
    <Bakgrund p={p}>
      <div style={{ width: '100%', background: p.grupp, borderRadius: 24, overflow: 'hidden', boxShadow: '0 12px 40px rgba(0,20,35,0.3)' }}>
        <div style={{ background: HAV, padding: '18px 18px 34px', position: 'relative' }}>
          <svg viewBox="0 0 390 30" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 14, width: '100%', height: 22 }}>
            <path d="M0 30 C 30 16, 70 12, 104 24 C 124 18, 142 19, 160 30 Z" fill="#13202f" fillOpacity=".55" />
            <path d="M214 30 C 250 8, 296 6, 332 20 C 352 14, 374 16, 390 22 L390 30 Z" fill="#13202f" fillOpacity=".5" />
          </svg>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Avatar size={50} ring="rgba(239,228,204,0.85)" />
            <div>
              <div style={{ fontSize: 17, fontWeight: 650, color: '#fff' }}>@{NAMN}</div>
            </div>
          </div>
        </div>
        <div style={{ marginTop: -18, position: 'relative', background: p.grupp, borderRadius: '20px 20px 0 0', padding: '16px 14px 14px' }}>
          <div style={{ background: p.kort, borderRadius: 16, overflow: 'hidden' }}>
            <Rad p={p} ik={IK.ban} t="Blockera" under={BLOCK_TEXT} />
            <Rad p={p} ik={IK.flagga} t="Anmäl" under={ANMAL_TEXT} sista />
          </div>
          <div style={{ marginTop: 6, height: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 650, color: p.txt2 }}>Avbryt</div>
        </div>
      </div>
    </Bakgrund>
  )
}

function C({ p }: { p: P }) {
  const Ruta = ({ ik, t }: { ik: string; t: string }) => (
    <div style={{ flex: 1, background: p.kort, borderRadius: 18, padding: '18px 10px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, boxShadow: p.mork ? 'none' : '0 1px 2px rgba(0,0,0,0.05)' }}>
      <span style={{ width: 48, height: 48, borderRadius: '50%', background: p.faraBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={ik} size={22} color={p.fara} /></span>
      <span style={{ fontSize: 15.5, fontWeight: 650, color: p.fara }}>{t}</span>
    </div>
  )
  return (
    <Bakgrund p={p}>
      <div style={{ width: '100%', background: p.grupp, borderRadius: 26, padding: '24px 16px 14px', boxShadow: '0 12px 40px rgba(0,20,35,0.3)' }}>
        <Profil p={p} center />
        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <Ruta ik={IK.ban} t="Blockera" />
          <Ruta ik={IK.flagga} t="Anmäl" />
        </div>
        <p style={{ margin: '14px 6px 0', fontSize: 12.5, lineHeight: 1.5, color: p.txt3, textAlign: 'center' }}>
          Blockerade personer kan inte se dina turer eller skriva till dig. Svalla granskar det du anmäler.
        </p>
        <div style={{ marginTop: 8, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 650, color: p.txt2 }}>Avbryt</div>
      </div>
    </Bakgrund>
  )
}

const DOLJ = `.feedback-knapp, [aria-label="Skicka feedback eller tips till Svalla"]{display:none!important}`

function Skarm({ r, p, style }: { r: string; p: P; style?: CSSProperties }) {
  return (
    <div style={{ width: 390, height: 844, borderRadius: 44, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.25)', flexShrink: 0, ...style }}>
      {r === 'A' ? <A p={p} /> : r === 'B' ? <B p={p} /> : <C p={p} />}
    </div>
  )
}

export default function Riktningar({ r, t }: { r?: string; t?: string }) {
  const p = t === 'mork' ? MORK : LJUS
  if (r === 'A' || r === 'B' || r === 'C') {
    return (
      <div style={{ minHeight: '100vh', background: '#e8e4dc', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '28px 0' }}>
        <style dangerouslySetInnerHTML={{ __html: DOLJ }} />
        <Skarm r={r} p={p} />
      </div>
    )
  }
  return (
    <div style={{ minHeight: '100vh', background: '#e8e4dc', padding: 32, fontFamily: SYS }}>
      <style dangerouslySetInnerHTML={{ __html: DOLJ }} />
      {[LJUS, MORK].map((pp, i) => (
        <div key={i} style={{ display: 'flex', gap: 32, flexWrap: 'wrap', marginBottom: 40 }}>
          {['A', 'B', 'C'].map(rr => <Skarm key={rr} r={rr} p={pp} />)}
        </div>
      ))}
    </div>
  )
}
