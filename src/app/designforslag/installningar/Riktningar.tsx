'use client'
/**
 * Tre riktningar för Inställningar (/profil/installningar), 2026-12-14.
 * Tom: "Denna sida behöver snyggas till, ger ingen premium känsla".
 * A Lista: Apples inställningar, grupperade listor, reglage för tema och språk.
 * B Förhandsbild: havsbalk med profilen, temat väljs på små bilder av appen.
 * C Ren: inga kort, raka rader med värde och pil; valen öppnas i ett ark.
 * Bara bilder att välja mellan. Namn och e-post är exempel, inte riktiga uppgifter.
 * ?r=A&t=ljus|mork visar en skärm (&data=1 visar Konto och data, C har också &ark=1).
 */
import type { CSSProperties, ReactNode } from 'react'

const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif"
const DISPLAY = 'var(--font-display), Georgia, serif'
const NAMN = 'Anna Seglare'
// Radera konto ligger ett steg ner (Tom 2026-12-14: inte så tillgängligt). Apples regel 5.1.1(v)
// kräver att kontoradering går att hitta i appen, så den göms inte helt.
const DATA_TEXT = 'Nästa steg visar vad som raderas, och du skriver RADERA för att bekräfta.'
const EPOST = 'anna@exempel.se'

type P = { bg: string; kort: string; txt: string; txt2: string; txt3: string; linje: string; sea: string; fara: string; spar: string; mork: boolean }
const LJUS: P = { bg: '#f2f4f7', kort: '#ffffff', txt: '#192830', txt2: '#52717f', txt3: '#8a9ea8', linje: 'rgba(25,40,48,0.08)', sea: '#1e5c82', fara: '#b03a2e', spar: 'rgba(25,40,48,0.07)', mork: false }
const MORK: P = { bg: '#0b1622', kort: '#132130', txt: '#e6eef4', txt2: '#9ab3c2', txt3: '#6d8797', linje: 'rgba(255,255,255,0.08)', sea: '#4ab8d4', fara: '#f28577', spar: 'rgba(255,255,255,0.08)', mork: true }

const IK = {
  bak: '<path d="m15 18-6-6 6-6"/>',
  hoger: '<path d="m9 18 6-6-6-6"/>',
  bock: '<path d="M20 6 9 17l-5-5"/>',
  auto: '<path d="M12 8a2.83 2.83 0 0 0 4 4 4 4 0 1 1-4-4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/>',
  mane: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sprak: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  ladda: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  ut: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  soptunna: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  data: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  penna: '<path d="M21.2 6.8a1 1 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8l-1.3 4.4a.5.5 0 0 0 .6.6l4.4-1.3a2 2 0 0 0 .8-.5z"/>',
}
function Ikon({ d, size = 20, color = 'currentColor', w = 2 }: { d: string; size?: number; color?: string; w?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={w}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, display: 'block' }}
    dangerouslySetInnerHTML={{ __html: d }} />
}

function Statusrad({ ljus }: { ljus?: boolean }) {
  const c = ljus ? '#fff' : '#111'
  return (
    <div style={{ height: 47, flexShrink: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '0 30px 8px 34px', fontFamily: SYS, fontSize: 16, fontWeight: 600, color: c }}>
      <span>9:41</span>
      <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <svg width="18" height="11" viewBox="0 0 18 11" fill={c}><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="5" y="5" width="3" height="6" rx="1"/><rect x="10" y="2.5" width="3" height="8.5" rx="1"/><rect x="15" y="0" width="3" height="11" rx="1"/></svg>
        <svg width="26" height="12" viewBox="0 0 26 12" fill="none"><rect x=".5" y=".5" width="22" height="11" rx="3" stroke={c} opacity=".4"/><rect x="2" y="2" width="17" height="8" rx="1.8" fill={c}/></svg>
      </span>
    </div>
  )
}
/** Bottenmenyn rörs inte; här står bara en platshållare i samma höjd. */
function Meny({ p }: { p: P }) {
  return (
    <div style={{ height: 84, flexShrink: 0, borderTop: `1px solid ${p.linje}`, background: p.mork ? '#0f1e2c' : '#fffdf8', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 16 }}>
      <span style={{ fontSize: 12, color: p.txt3, letterSpacing: '0.04em' }}>Bottenmenyn (oförändrad)</span>
    </div>
  )
}
function Avatar({ size, p }: { size: number; p: P }) {
  return <span style={{ width: size, height: size, borderRadius: '50%', flexShrink: 0, background: 'linear-gradient(140deg, #1e5c82, #2d7d8a)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: size * 0.4, boxShadow: p.mork ? 'none' : '0 0 0 2px #fff' }}>A</span>
}

// ═════════════ A · LISTA (Apples inställningar) ═════════════
function A({ p, data }: { p: P; data?: boolean }) {
  const Grupp = ({ rubrik, children }: { rubrik?: string; children: ReactNode }) => (
    <div style={{ marginBottom: 22 }}>
      {rubrik && <div style={{ fontSize: 13, color: p.txt2, padding: '0 16px 7px', fontWeight: 500 }}>{rubrik}</div>}
      <div style={{ background: p.kort, borderRadius: 14, overflow: 'hidden' }}>{children}</div>
    </div>
  )
  const Ruta = ({ d, f }: { d: string; f: string }) => <span style={{ width: 30, height: 30, borderRadius: 8, background: f, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={d} size={17} color="#fff" /></span>
  const Rad = ({ ik, f, t, farg, sista, pil = true }: { ik: string; f: string; t: string; farg?: string; sista?: boolean; pil?: boolean }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingLeft: 14, minHeight: 50 }}>
      <Ruta d={ik} f={f} />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', minHeight: 50, paddingRight: 14, borderBottom: sista ? 'none' : `1px solid ${p.linje}` }}>
        <span style={{ flex: 1, fontSize: 16.5, color: farg ?? p.txt }}>{t}</span>
        {pil && <Ikon d={IK.hoger} size={17} color={p.txt3} />}
      </div>
    </div>
  )
  const Segment = ({ val, aktiv }: { val: { t: string; d?: string }[]; aktiv: number }) => (
    <div style={{ display: 'flex', background: p.spar, borderRadius: 10, padding: 3 }}>
      {val.map((v, i) => (
        <span key={v.t} style={{ flex: 1, height: 34, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 14.5, fontWeight: i === aktiv ? 650 : 500, color: p.txt, background: i === aktiv ? (p.mork ? '#2a3b4d' : '#fff') : 'transparent', boxShadow: i === aktiv && !p.mork ? '0 1px 3px rgba(0,0,0,0.12)' : 'none' }}>
          {v.d && <Ikon d={v.d} size={15} />}{v.t}
        </span>
      ))}
    </div>
  )
  const topp = (bak: string, titel: string) => (
    <div style={{ height: 44, display: 'flex', alignItems: 'center', position: 'relative', padding: '0 8px' }}>
      <span style={{ display: 'flex', alignItems: 'center', color: p.sea, fontSize: 17 }}><Ikon d={IK.bak} size={26} w={2.3} />{bak}</span>
      <span style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', fontSize: 17, fontWeight: 650, color: p.txt, pointerEvents: 'none' }}>{titel}</span>
    </div>
  )
  if (data) return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: p.bg, fontFamily: SYS }}>
      <Statusrad ljus={p.mork} />
      {topp('Inställningar', 'Konto och data')}
      <div style={{ flex: 1, overflow: 'hidden', padding: '22px 16px 0' }}>
        <Grupp rubrik="Dina uppgifter">
          <Rad ik={IK.ladda} f="#1e5c82" t="Ladda ner mina uppgifter" sista />
        </Grupp>
        <Grupp>
          <div style={{ minHeight: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16.5, color: p.fara, fontWeight: 500 }}>Radera mitt konto</div>
        </Grupp>
        <p style={{ margin: '-12px 16px 0', fontSize: 13, lineHeight: 1.45, color: p.txt2 }}>{DATA_TEXT}</p>
      </div>
      <Meny p={p} />
    </div>
  )
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: p.bg, fontFamily: SYS }}>
      <Statusrad ljus={p.mork} />
      {topp('Profil', 'Inställningar')}
      <div style={{ flex: 1, overflow: 'hidden', padding: '14px 16px 0' }}>
        <Grupp>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px' }}>
            <Avatar size={58} p={p} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 19, fontWeight: 650, color: p.txt }}>{NAMN}</div>
              <div style={{ fontSize: 14, color: p.txt2, marginTop: 2 }}>{EPOST}</div>
            </div>
            <Ikon d={IK.hoger} size={17} color={p.txt3} />
          </div>
        </Grupp>
        <Grupp rubrik="Utseende">
          <div style={{ padding: 12 }}><Segment aktiv={0} val={[{ t: 'Auto', d: IK.auto }, { t: 'Ljust', d: IK.sol }, { t: 'Mörkt', d: IK.mane }]} /></div>
        </Grupp>
        <Grupp rubrik="Språk">
          <div style={{ padding: 12 }}><Segment aktiv={0} val={[{ t: '🇸🇪  Svenska' }, { t: '🇬🇧  English' }]} /></div>
        </Grupp>
        <Grupp rubrik="Konto">
          <Rad ik={IK.data} f="#64748b" t="Konto och data" />
          <Rad ik={IK.ut} f="#64748b" t="Logga ut" sista pil={false} />
        </Grupp>
      </div>
      <Meny p={p} />
    </div>
  )
}

// ═════════════ B · FÖRHANDSBILD (havsbalk, temat på bilder) ═════════════
const HAV = 'linear-gradient(165deg, #13202f 0%, #22384f 45%, #1e5c82 100%)'
function MiniSkarm({ typ }: { typ: 'ljus' | 'mork' | 'auto' }) {
  const ljus = (
    <g><rect width="64" height="96" fill="#f2f4f7" /><rect width="64" height="20" fill="#1e5c82" /><rect x="7" y="28" width="50" height="14" rx="4" fill="#fff" /><rect x="7" y="46" width="50" height="14" rx="4" fill="#fff" /><rect x="7" y="64" width="34" height="14" rx="4" fill="#fff" /><rect x="11" y="33" width="22" height="4" rx="2" fill="#c7d2da" /><rect x="11" y="51" width="28" height="4" rx="2" fill="#c7d2da" /></g>
  )
  const mork = (
    <g><rect width="64" height="96" fill="#0b1622" /><rect width="64" height="20" fill="#13202f" /><rect x="7" y="28" width="50" height="14" rx="4" fill="#1a2b3d" /><rect x="7" y="46" width="50" height="14" rx="4" fill="#1a2b3d" /><rect x="7" y="64" width="34" height="14" rx="4" fill="#1a2b3d" /><rect x="11" y="33" width="22" height="4" rx="2" fill="#3a5068" /><rect x="11" y="51" width="28" height="4" rx="2" fill="#3a5068" /></g>
  )
  return (
    <svg viewBox="0 0 64 96" width="64" height="96" style={{ borderRadius: 12, display: 'block' }} aria-hidden="true">
      <defs><clipPath id={`halv-${typ}`}><rect x="32" width="32" height="96" /></clipPath><clipPath id={`rund-${typ}`}><rect width="64" height="96" rx="12" /></clipPath></defs>
      <g clipPath={`url(#rund-${typ})`}>
        {typ === 'mork' ? mork : ljus}
        {typ === 'auto' && <g clipPath={`url(#halv-${typ})`}>{mork}</g>}
      </g>
    </svg>
  )
}
function B({ p, data }: { p: P; data?: boolean }) {
  const Rubrik = ({ t }: { t: string }) => <div style={{ fontSize: 13, fontWeight: 650, color: p.txt2, margin: '0 4px 9px' }}>{t}</div>
  const Rad = ({ ik, t, sista, farg, under }: { ik: string; t: string; sista?: boolean; farg?: string; under?: string }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 13, padding: '0 14px', minHeight: 54, borderBottom: sista ? 'none' : `1px solid ${p.linje}` }}>
      <Ikon d={ik} size={20} color={farg ?? p.sea} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 16, color: farg ?? p.txt, fontWeight: 550 }}>{t}</div>
        {under && <div style={{ fontSize: 12.5, color: p.txt3, marginTop: 1 }}>{under}</div>}
      </div>
      <Ikon d={IK.hoger} size={17} color={p.txt3} />
    </div>
  )
  if (data) return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: p.bg, fontFamily: SYS }}>
      <div style={{ background: HAV, color: '#fff', paddingBottom: 40, position: 'relative', overflow: 'hidden', flexShrink: 0 }}>
        <Statusrad ljus />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 12px 0' }}>
          <span style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={IK.bak} size={22} color="#fff" w={2.4} /></span>
          <span style={{ fontFamily: DISPLAY, fontSize: 21, fontWeight: 700 }}>Konto och data</span>
        </div>
      </div>
      <div style={{ flex: 1, marginTop: -24, position: 'relative', background: p.bg, borderRadius: '24px 24px 0 0', padding: '22px 16px 0', overflow: 'hidden' }}>
        <div style={{ background: p.kort, borderRadius: 16, overflow: 'hidden', marginBottom: 12 }}>
          <Rad ik={IK.ladda} t="Ladda ner mina uppgifter" under="Allt Svalla har om dig, som en fil" sista />
        </div>
        <div style={{ background: p.kort, borderRadius: 16, overflow: 'hidden' }}>
          <Rad ik={IK.soptunna} t="Radera mitt konto" farg={p.fara} sista />
        </div>
        <p style={{ margin: '10px 6px 0', fontSize: 13, lineHeight: 1.45, color: p.txt2 }}>{DATA_TEXT}</p>
      </div>
      <Meny p={p} />
    </div>
  )
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: p.bg, fontFamily: SYS }}>
      <div style={{ background: HAV, color: '#fff', paddingBottom: 42, position: 'relative', overflow: 'hidden', flexShrink: 0 }}>
        <svg viewBox="0 0 390 30" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 22, width: '100%', height: 26 }}>
          <path d="M0 30 C 30 16, 70 12, 104 24 C 124 18, 142 19, 160 30 Z" fill="#13202f" fillOpacity=".55" />
          <path d="M214 30 C 250 8, 296 6, 332 20 C 352 14, 374 16, 390 22 L390 30 Z" fill="#13202f" fillOpacity=".5" />
        </svg>
        <div style={{ position: 'relative' }}>
          <Statusrad ljus />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 12px 0' }}>
            <span style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={IK.bak} size={22} color="#fff" w={2.4} /></span>
            <span style={{ fontFamily: DISPLAY, fontSize: 21, fontWeight: 700 }}>Inställningar</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 13, padding: '18px 18px 0' }}>
            <span style={{ borderRadius: '50%', boxShadow: '0 0 0 2px rgba(239,228,204,0.85)', display: 'inline-flex' }}><Avatar size={54} p={MORK} /></span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 18, fontWeight: 650 }}>{NAMN}</div>
              <div style={{ fontSize: 13.5, color: 'rgba(239,228,204,0.85)', marginTop: 2 }}>{EPOST}</div>
            </div>
            <span style={{ height: 34, padding: '0 13px', borderRadius: 999, background: 'rgba(255,255,255,0.14)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600 }}><Ikon d={IK.penna} size={14} color="#fff" />Profil</span>
          </div>
        </div>
      </div>
      <div style={{ flex: 1, marginTop: -24, position: 'relative', background: p.bg, borderRadius: '24px 24px 0 0', padding: '22px 16px 0', overflow: 'hidden' }}>
        <Rubrik t="Utseende" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 22 }}>
          {([['auto', 'Auto'], ['ljus', 'Ljust'], ['mork', 'Mörkt']] as const).map(([typ, t], i) => (
            <div key={typ} style={{ background: p.kort, borderRadius: 16, padding: '12px 0 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 9, boxShadow: i === 0 ? `0 0 0 2px ${p.sea}` : `0 1px 2px rgba(0,0,0,0.05)` }}>
              <span style={{ borderRadius: 12, boxShadow: '0 0 0 1px rgba(0,0,0,0.08)' }}><MiniSkarm typ={typ} /></span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 14, fontWeight: 600, color: p.txt }}>
                <span style={{ width: 18, height: 18, borderRadius: '50%', border: i === 0 ? 'none' : `1.5px solid ${p.txt3}`, background: i === 0 ? p.sea : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i === 0 && <Ikon d={IK.bock} size={12} color={p.mork ? '#0b1622' : '#fff'} w={3} />}</span>
                {t}
              </span>
            </div>
          ))}
        </div>
        <Rubrik t="Språk" />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 22 }}>
          {[['🇸🇪', 'Svenska'], ['🇬🇧', 'English']].map(([f, t], i) => (
            <div key={t} style={{ background: p.kort, borderRadius: 16, height: 54, display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', boxShadow: i === 0 ? `0 0 0 2px ${p.sea}` : '0 1px 2px rgba(0,0,0,0.05)' }}>
              <span style={{ fontSize: 22 }}>{f}</span>
              <span style={{ flex: 1, fontSize: 15.5, fontWeight: 600, color: p.txt }}>{t}</span>
              {i === 0 && <Ikon d={IK.bock} size={18} color={p.sea} w={2.6} />}
            </div>
          ))}
        </div>
        <div style={{ background: p.kort, borderRadius: 16, overflow: 'hidden' }}>
          <Rad ik={IK.ut} t="Logga ut" />
          <Rad ik={IK.data} t="Konto och data" farg={p.txt2} sista />
        </div>
      </div>
      <Meny p={p} />
    </div>
  )
}

// ═════════════ C · REN (rader utan kort, valen i ett ark) ═════════════
function C({ p, ark, data }: { p: P; ark?: boolean; data?: boolean }) {
  const Sektion = ({ t }: { t: string }) => <div style={{ fontSize: 13, fontWeight: 650, color: p.txt3, letterSpacing: '0.02em', padding: '22px 20px 6px' }}>{t}</div>
  const Rad = ({ ik, t, varde, farg, pil = true }: { ik: string; t: string; varde?: string; farg?: string; pil?: boolean }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '0 20px', minHeight: 56, borderBottom: `1px solid ${p.linje}` }}>
      <Ikon d={ik} size={22} color={farg ?? p.txt2} w={1.8} />
      <span style={{ flex: 1, fontSize: 17, color: farg ?? p.txt }}>{t}</span>
      {varde && <span style={{ fontSize: 16, color: p.txt2 }}>{varde}</span>}
      {pil && <Ikon d={IK.hoger} size={18} color={p.txt3} />}
    </div>
  )
  if (data) return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: p.kort, fontFamily: SYS }}>
      <Statusrad ljus={p.mork} />
      <div style={{ padding: '4px 8px 0' }}><span style={{ display: 'inline-flex', color: p.txt }}><Ikon d={IK.bak} size={28} w={2.2} /></span></div>
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <h2 style={{ fontFamily: DISPLAY, fontSize: 34, fontWeight: 700, color: p.txt, margin: '6px 20px 10px', letterSpacing: '-0.01em' }}>Konto och data</h2>
        <Rad ik={IK.ladda} t="Ladda ner mina uppgifter" />
        <Rad ik={IK.soptunna} t="Radera mitt konto" farg={p.fara} />
        <p style={{ margin: '12px 20px 0', fontSize: 13.5, lineHeight: 1.45, color: p.txt2 }}>{DATA_TEXT}</p>
      </div>
      <Meny p={p} />
    </div>
  )
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: p.kort, fontFamily: SYS, position: 'relative' }}>
      <Statusrad ljus={p.mork} />
      <div style={{ padding: '4px 8px 0' }}><span style={{ display: 'inline-flex', color: p.txt }}><Ikon d={IK.bak} size={28} w={2.2} /></span></div>
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <h2 style={{ fontFamily: DISPLAY, fontSize: 34, fontWeight: 700, color: p.txt, margin: '6px 20px 18px', letterSpacing: '-0.01em' }}>Inställningar</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '4px 20px 20px', borderBottom: `1px solid ${p.linje}` }}>
          <Avatar size={52} p={p} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 650, color: p.txt }}>{NAMN}</div>
            <div style={{ fontSize: 14, color: p.txt2, marginTop: 2 }}>Visa och ändra profilen</div>
          </div>
          <Ikon d={IK.hoger} size={18} color={p.txt3} />
        </div>
        <Sektion t="Appen" />
        <Rad ik={IK.auto} t="Utseende" varde="Auto" />
        <Rad ik={IK.sprak} t="Språk" varde="Svenska" />
        <Sektion t="Konto" />
        <Rad ik={IK.ut} t="Logga ut" pil={false} />
        <Rad ik={IK.data} t="Konto och data" />
      </div>
      <Meny p={p} />
      {ark && <>
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(5,12,20,0.45)' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, background: p.kort, borderRadius: '24px 24px 0 0', padding: '10px 20px 34px', boxShadow: '0 -10px 40px rgba(0,0,0,0.2)' }}>
          <span style={{ display: 'block', width: 38, height: 5, borderRadius: 3, background: p.spar, margin: '0 auto 18px' }} />
          <div style={{ fontSize: 20, fontWeight: 700, color: p.txt, marginBottom: 12 }}>Utseende</div>
          {([[IK.auto, 'Auto', 'Följer telefonens inställning'], [IK.sol, 'Ljust', ''], [IK.mane, 'Mörkt', '']] as const).map(([d, t, u], i) => (
            <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 14, minHeight: 58, borderBottom: i < 2 ? `1px solid ${p.linje}` : 'none' }}>
              <Ikon d={d} size={22} color={p.txt2} w={1.8} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 17, color: p.txt }}>{t}</div>
                {u && <div style={{ fontSize: 13, color: p.txt3, marginTop: 1 }}>{u}</div>}
              </div>
              {i === 0 && <Ikon d={IK.bock} size={20} color={p.sea} w={2.6} />}
            </div>
          ))}
        </div>
      </>}
    </div>
  )
}

const NAMN_R = { A: 'A · Lista', B: 'B · Förhandsbild', C: 'C · Ren' } as const
function Skarm({ r, p, ark, data, style }: { r: 'A' | 'B' | 'C'; p: P; ark?: boolean; data?: boolean; style?: CSSProperties }) {
  return (
    <div style={{ width: 390, height: 844, borderRadius: 46, overflow: 'hidden', flexShrink: 0, boxShadow: '0 0 0 1px rgba(0,0,0,.08), 0 24px 60px rgba(20,30,45,.22)', background: p.bg, ...style }}>
      {r === 'A' ? <A p={p} data={data} /> : r === 'B' ? <B p={p} data={data} /> : <C p={p} ark={ark} data={data} />}
    </div>
  )
}
const DOLJ = <style>{`button[aria-label="Skicka feedback eller tips till Svalla"]{display:none!important}`}</style>

export default function Riktningar({ r, t, ark, data }: { r?: string; t?: string; ark?: string; data?: string }) {
  const p = t === 'mork' ? MORK : LJUS
  if (r === 'A' || r === 'B' || r === 'C') {
    return (
      <div style={{ minHeight: '100vh', background: '#e7e3dc', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 0' }}>
        <Skarm r={r} p={p} ark={ark === '1'} data={data === '1'} />{DOLJ}
      </div>
    )
  }
  return (
    <div style={{ minHeight: '100vh', background: '#e7e3dc', padding: '40px 24px 80px', fontFamily: SYS }}>
      {DOLJ}
      <h1 style={{ fontSize: 26, margin: '0 0 6px', color: '#192830' }}>Inställningar: tre riktningar</h1>
      <p style={{ margin: '0 0 36px', color: '#3d5865' }}>Bara förslag. Sidan på svalla.se är orörd. Namn och e-post är exempel.</p>
      {([[LJUS, false, 'Ljust läge'], [MORK, false, 'Mörkt läge'], [LJUS, true, 'Konto och data, ett steg ner']] as const).map(([pp, dd, rubrik], i) => (
        <section key={i} style={{ marginBottom: 56 }}>
          <h2 style={{ fontSize: 18, color: '#192830', margin: '0 0 18px' }}>{rubrik}</h2>
          <div style={{ display: 'flex', gap: 32, overflowX: 'auto', paddingBottom: 20 }}>
            {(['A', 'B', 'C'] as const).map(k => (
              <div key={k}><div style={{ fontWeight: 700, marginBottom: 12, color: '#192830' }}>{NAMN_R[k]}</div><Skarm r={k} p={pp} data={dd} /></div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
