'use client'
/**
 * Tre riktningar för Thorkel-chattsidan, ritade som iPhone-skärmar (390 × 844).
 * A Luft: inga bubblor för Thorkel, stor text, flytande skrivfält.
 * B Havet: havsgradient upptill, chatten i ett vitt ark som i Apple Maps.
 * C Kajutan: mörk sida, krämfärg och glöd från pipan.
 * Tre lägen per riktning: 1 tom sida, 2 Toms skärmbild (frågan om fika), 3 svar med platskort.
 * ?r=A&s=2 visar en enda skärm (för bilderna), utan parametrar visas alla nio.
 */
import type { CSSProperties, ReactNode } from 'react'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import ThorkelPlatskort from '@/components/thorkel/ThorkelPlatskort'
import type { Platskort } from '@/lib/thorkel/platskort'

// ── Innehåll (exempeltext; samma i alla riktningar) ──
const FRAGA1 = 'Var kan man ta en varm fika vintertid?'
const SVAR1 = 'Gärna. Var är du någonstans? Då vet jag vilka ställen som ligger nära dig.'
const FRAGA2 = 'Finns det boende på Björkö i Öckerö?'
const SVAR2 = 'Solhem Björkö har vandrarhem och camping. Öppettiderna har jag inte, så hör med dem innan.'
const FOLJD2 = ['Hur tar jag mig dit?', 'Var kan man äta på Björkö?']

// Lucide-ikoner (samma bibliotek som resten av sajten)
const IK = {
  bak: '<path d="m15 18-6-6 6-6"/>',
  ny: '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.4 2.6a1 1 0 0 1 3 3l-9 9a2 2 0 0 1-.85.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.85z"/>',
  upp: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  hoger: '<path d="m9 18 6-6-6-6"/>',
  stad: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
  segel: '<path d="M22 18H2a4 4 0 0 0 4 4h12a4 4 0 0 0 4-4Z"/><path d="M21 14 10 2 3 14h18Z"/><path d="M10 2v16"/>',
  nal: '<path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  kaffe: '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M6 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/>',
  bestick: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  sno: '<path d="M2 12h20"/><path d="M12 2v20"/><path d="m4.9 4.9 14.2 14.2"/><path d="m19.1 4.9-14.2 14.2"/><path d="m9 4 3 3 3-3"/><path d="m9 20 3-3 3 3"/><path d="m4 9 3 3-3 3"/><path d="m20 9-3 3 3 3"/>',
  hjarta: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>',
  skepp: '<path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.4 19.6 22 13H2l2.6 6.6"/><path d="M12 2v11"/><path d="M12 5h5l-5 5"/>',
}
function Ikon({ d, size = 20, color = 'currentColor', w = 2 }: { d: string; size?: number; color?: string; w?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={w}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, display: 'block' }}
    dangerouslySetInnerHTML={{ __html: d }} />
}

const VAL = [
  { t: 'I Stockholm inne', ik: IK.stad },
  { t: 'I skärgården', ik: IK.segel },
  { t: 'Någon annan plats', ik: IK.nal },
]
const FORSLAG = [
  { t: 'Varm fika', ik: IK.kaffe, f: '#c2410c' },
  { t: 'Öppet i vinter', ik: IK.bestick, f: '#1e5c82' },
  { t: 'Is och snö', ik: IK.sno, f: '#0e7490' },
  { t: 'Helg för två', ik: IK.hjarta, f: '#9f1239' },
]

type Lage = '1' | '2' | '3'
const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif"
const DISPLAY = 'var(--font-display), Georgia, serif'

function Statusrad({ ljus }: { ljus?: boolean }) {
  const c = ljus ? '#fff' : '#111'
  return (
    <div style={{ height: 47, flexShrink: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '0 30px 8px 34px', fontFamily: SYS, fontSize: 16, fontWeight: 600, color: c }}>
      <span>9:41</span>
      <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <svg width="18" height="11" viewBox="0 0 18 11" fill={c}><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="5" y="5" width="3" height="6" rx="1"/><rect x="10" y="2.5" width="3" height="8.5" rx="1"/><rect x="15" y="0" width="3" height="11" rx="1"/></svg>
        <svg width="26" height="12" viewBox="0 0 26 12" fill="none"><rect x=".5" y=".5" width="22" height="11" rx="3" stroke={c} opacity=".4"/><rect x="2" y="2" width="17" height="8" rx="1.8" fill={c}/><rect x="23.5" y="4" width="1.6" height="4" rx=".8" fill={c} opacity=".4"/></svg>
      </span>
    </div>
  )
}
function Hemrad({ ljus }: { ljus?: boolean }) {
  return <div style={{ height: 30, flexShrink: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 8 }}>
    <span style={{ width: 134, height: 5, borderRadius: 3, background: ljus ? 'rgba(255,255,255,.85)' : '#111' }} />
  </div>
}

// ═════════════════════════════ A · LUFT ═════════════════════════════
function A({ s, kort }: { s: Lage; kort: Platskort[] }) {
  const bg = '#fbf9f5'
  const Thorkel = ({ children }: { children: ReactNode }) => (
    <div style={{ marginBottom: 22 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <ThorkelAvatar size={26} />
        <span style={{ fontSize: 13.5, fontWeight: 650, color: '#2b3e56' }}>Thorkel</span>
      </div>
      {children}
    </div>
  )
  const Du = ({ t }: { t: string }) => (
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 22 }}>
      <div style={{ maxWidth: '80%', background: '#eaeef3', color: '#192830', borderRadius: 22, padding: '11px 16px', fontSize: 16, lineHeight: 1.45 }}>{t}</div>
    </div>
  )
  const Text = ({ t }: { t: string }) => <p style={{ margin: 0, fontSize: 17, lineHeight: 1.55, color: '#192830', letterSpacing: '-0.005em' }}>{t}</p>
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: bg, fontFamily: SYS }}>
      <div style={{ background: 'rgba(251,249,245,0.88)', backdropFilter: 'blur(20px)', borderBottom: s === '1' ? 'none' : '1px solid rgba(25,40,48,0.07)', flexShrink: 0 }}>
        <Statusrad />
        <div style={{ height: 52, display: 'flex', alignItems: 'center', padding: '0 12px' }}>
          <span style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2b3e56' }}><Ikon d={IK.bak} size={26} w={2.2} /></span>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {s !== '1' && <>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <ThorkelAvatar size={24} />
                <span style={{ fontSize: 16, fontWeight: 650, color: '#192830' }}>Thorkel</span>
              </span>
            </>}
          </div>
          <span style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2b3e56', opacity: s === '1' ? 0.35 : 1 }}><Ikon d={IK.ny} size={22} w={2} /></span>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'hidden', padding: s === '1' ? '0 20px' : '22px 20px 0', display: 'flex', flexDirection: 'column' }}>
        {s === '1' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}>
              <span style={{ borderRadius: '50%', boxShadow: '0 0 0 6px #fff, 0 12px 32px rgba(26,39,56,0.18)' }}><ThorkelAvatar size={92} priority /></span>
            </div>
            <h2 style={{ fontFamily: DISPLAY, fontSize: 30, lineHeight: 1.15, fontWeight: 700, color: '#192830', textAlign: 'center', margin: '0 0 8px', letterSpacing: '-0.01em' }}>Vad vill du göra<br />i skärgården?</h2>
            <p style={{ margin: '0 0 30px', textAlign: 'center', fontSize: 15, color: '#52717f' }}>Thorkel, skeppare från Möja</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {FORSLAG.map(f => (
                <div key={f.t} style={{ background: '#fff', borderRadius: 18, padding: '14px 14px 15px', boxShadow: '0 1px 2px rgba(25,40,48,.05), 0 6px 18px rgba(25,40,48,.06)', display: 'flex', flexDirection: 'column', gap: 18 }}>
                  <span style={{ width: 34, height: 34, borderRadius: 11, background: f.f, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={f.ik} size={19} color="#fff" /></span>
                  <span style={{ fontSize: 15.5, fontWeight: 650, color: '#192830' }}>{f.t}</span>
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'center', marginTop: 16, fontSize: 14.5, fontWeight: 600, color: '#1e5c82' }}>Fler förslag</div>
          </div>
        )}
        {s === '2' && <>
          <Du t={FRAGA1} />
          <Thorkel>
            <Text t={SVAR1} />
            <div style={{ marginTop: 16, background: '#fff', borderRadius: 18, boxShadow: '0 1px 2px rgba(25,40,48,.05), 0 6px 18px rgba(25,40,48,.06)', overflow: 'hidden' }}>
              {VAL.map((v, i) => (
                <div key={v.t} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 14px', height: 56, borderTop: i ? '1px solid rgba(25,40,48,.07)' : 'none' }}>
                  <span style={{ width: 34, height: 34, borderRadius: 10, background: '#eaeef3', color: '#2b3e56', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={v.ik} size={19} /></span>
                  <span style={{ flex: 1, fontSize: 16, fontWeight: 600, color: '#192830' }}>{v.t}</span>
                  <Ikon d={IK.hoger} size={18} color="#9aabb5" />
                </div>
              ))}
            </div>
          </Thorkel>
        </>}
        {s === '3' && <>
          <Du t={FRAGA2} />
          <Thorkel>
            <Text t={SVAR2} />
            <div style={{ marginTop: 14 }}><ThorkelPlatskort kort={kort} /></div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              {FOLJD2.map(q => <span key={q} style={{ padding: '9px 14px', borderRadius: 999, background: '#fff', border: '1px solid rgba(25,40,48,.12)', fontSize: 14.5, fontWeight: 600, color: '#2b3e56' }}>{q}</span>)}
            </div>
          </Thorkel>
        </>}
      </div>

      <div style={{ flexShrink: 0, padding: '8px 14px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', borderRadius: 28, padding: '6px 6px 6px 18px', boxShadow: '0 1px 2px rgba(25,40,48,.06), 0 8px 28px rgba(25,40,48,.12)', border: '1px solid rgba(25,40,48,.06)' }}>
          <span style={{ flex: 1, fontSize: 16, color: '#7e939e' }}>Fråga Thorkel</span>
          <span style={{ width: 40, height: 40, borderRadius: '50%', background: '#2b3e56', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={IK.upp} size={20} color="#fff" w={2.4} /></span>
        </div>
      </div>
      <Hemrad />
    </div>
  )
}

// ═════════════════════════════ B · HAVET ═════════════════════════════
const HAV = 'linear-gradient(165deg, #13202f 0%, #22384f 45%, #1e5c82 100%)'
function Vagor({ opacity = 0.09 }: { opacity?: number }) {
  return (
    <svg viewBox="0 0 390 200" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden="true">
      {[30, 62, 94, 126, 158, 190].map((y, i) => (
        <path key={y} d={`M-10 ${y} C 60 ${y - 14}, 120 ${y + 14}, 195 ${y} S 330 ${y - 14}, 400 ${y}`} fill="none" stroke="#fff" strokeOpacity={opacity * (1 - i * 0.1)} strokeWidth="1.2" />
      ))}
    </svg>
  )
}
function Scen() {
  // Kvällshimmel, öar och vatten. Ingen riktig plats, bara stämning.
  return (
    <svg viewBox="0 0 390 330" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden="true">
      <defs>
        <linearGradient id="himmel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#13202f" /><stop offset=".62" stopColor="#2b3e56" /><stop offset=".9" stopColor="#8a6a58" /><stop offset="1" stopColor="#c98a5a" />
        </linearGradient>
        <linearGradient id="vatten" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24425f" /><stop offset="1" stopColor="#13202f" />
        </linearGradient>
      </defs>
      <rect width="390" height="330" fill="url(#himmel)" />
      <circle cx="322" cy="78" r="15" fill="#efe4cc" opacity=".92" />
      <circle cx="322" cy="78" r="34" fill="#efe4cc" opacity=".06" />
      <path d="M0 292 C 40 274, 84 270, 124 286 C 150 279, 172 280, 196 292 Z" fill="#1a2b3d" />
      <path d="M226 292 C 262 266, 306 262, 342 280 C 362 274, 380 277, 390 283 L390 292 Z" fill="#16263a" />
      <rect y="292" width="390" height="38" fill="url(#vatten)" />
      {[300, 310, 322].map((y, i) => <path key={y} d={`M${40 + i * 20} ${y} h${310 - i * 40}`} stroke="#efe4cc" strokeOpacity={0.14 - i * 0.03} strokeWidth="1.3" strokeLinecap="round" />)}
    </svg>
  )
}
function B({ s, kort }: { s: Lage; kort: Platskort[] }) {
  const Thorkel = ({ children }: { children: ReactNode }) => (
    <div style={{ display: 'flex', gap: 10, marginBottom: 18, alignItems: 'flex-start' }}>
      <ThorkelAvatar size={32} />
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
    </div>
  )
  const Kort = ({ t }: { t: string }) => (
    <div style={{ background: '#fff', borderRadius: '6px 20px 20px 20px', padding: '13px 16px', fontSize: 16.5, lineHeight: 1.5, color: '#192830', boxShadow: '0 1px 2px rgba(19,32,47,.06), 0 6px 20px rgba(19,32,47,.08)' }}>{t}</div>
  )
  const Du = ({ t }: { t: string }) => (
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 18 }}>
      <div style={{ maxWidth: '78%', background: 'linear-gradient(160deg, #2b3e56, #1e5c82)', color: '#fff', borderRadius: '20px 20px 6px 20px', padding: '11px 16px', fontSize: 16, lineHeight: 1.45, boxShadow: '0 6px 18px rgba(30,92,130,.25)' }}>{t}</div>
    </div>
  )
  const skrivfalt = (
    <div style={{ flexShrink: 0, background: '#fff', borderTop: '1px solid rgba(19,32,47,.06)', padding: '10px 14px 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#eef2f6', borderRadius: 24, padding: '5px 5px 5px 18px' }}>
        <span style={{ flex: 1, fontSize: 16, color: '#6f8794' }}>Fråga Thorkel</span>
        <span style={{ width: 38, height: 38, borderRadius: '50%', background: HAV, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={IK.upp} size={19} color="#fff" w={2.4} /></span>
      </div>
      <Hemrad />
    </div>
  )

  if (s === '1') return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', fontFamily: SYS, background: '#f5f7fa' }}>
      <div style={{ position: 'relative', height: 360, flexShrink: 0, color: '#fff' }}>
        <Scen />
        <div style={{ position: 'relative' }}>
          <Statusrad ljus />
          <div style={{ height: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px' }}>
            <span style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,.14)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={IK.bak} size={22} color="#fff" w={2.4} /></span>
          </div>
          <div style={{ textAlign: 'center', marginTop: 34 }}>
            <span style={{ display: 'inline-block', borderRadius: '50%', boxShadow: '0 0 0 3px rgba(239,228,204,.9), 0 14px 36px rgba(0,0,0,.35)' }}><ThorkelAvatar size={86} priority /></span>
            <div style={{ fontFamily: DISPLAY, fontSize: 30, fontWeight: 700, marginTop: 14, letterSpacing: '-0.01em' }}>Thorkel</div>
            <div style={{ fontSize: 14, color: 'rgba(239,228,204,.85)', marginTop: 4 }}>Skeppare från Möja · 30 år på vattnet</div>
          </div>
        </div>
      </div>
      <div style={{ flex: 1, marginTop: -26, position: 'relative', background: '#f5f7fa', borderRadius: '26px 26px 0 0', padding: '12px 18px 0', display: 'flex', flexDirection: 'column' }}>
        <span style={{ alignSelf: 'center', width: 38, height: 5, borderRadius: 3, background: 'rgba(19,32,47,.15)', marginBottom: 16 }} />
        <div style={{ fontSize: 22, fontWeight: 700, color: '#192830', marginBottom: 14, letterSpacing: '-0.01em' }}>Vad vill du göra?</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {FORSLAG.map(f => (
            <div key={f.t} style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#fff', borderRadius: 16, height: 54, padding: '0 14px', boxShadow: '0 1px 2px rgba(19,32,47,.05)' }}>
              <span style={{ width: 32, height: 32, borderRadius: '50%', background: f.f, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={f.ik} size={17} color="#fff" /></span>
              <span style={{ flex: 1, fontSize: 16, fontWeight: 600, color: '#192830' }}>{f.t}</span>
              <Ikon d={IK.hoger} size={18} color="#9aabb5" />
            </div>
          ))}
        </div>
      </div>
      {skrivfalt}
    </div>
  )

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', fontFamily: SYS, background: '#f5f7fa' }}>
      <div style={{ position: 'relative', flexShrink: 0, color: '#fff', paddingBottom: 40, background: HAV, overflow: 'hidden' }}>
        <Vagor />
        <svg viewBox="0 0 390 30" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 14, width: '100%', height: 30 }} aria-hidden="true">
          <path d="M0 30 C 30 16, 70 12, 104 24 C 124 18, 142 19, 160 30 Z" fill="#13202f" fillOpacity=".55" />
          <path d="M214 30 C 250 8, 296 6, 332 20 C 352 14, 374 16, 390 22 L390 30 Z" fill="#13202f" fillOpacity=".5" />
        </svg>
        <div style={{ position: 'relative' }}>
          <Statusrad ljus />
          <div style={{ height: 60, display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px' }}>
            <span style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={IK.bak} size={22} color="#fff" w={2.4} /></span>
            <span style={{ borderRadius: '50%', boxShadow: '0 0 0 2px rgba(239,228,204,.85)' }}><ThorkelAvatar size={42} /></span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: DISPLAY, fontSize: 20, fontWeight: 700, lineHeight: 1.1 }}>Thorkel</div>
              <div style={{ fontSize: 12.5, color: 'rgba(239,228,204,.85)', marginTop: 2 }}>Skeppare från Möja</div>
            </div>
            <span style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={IK.ny} size={19} color="#fff" /></span>
          </div>
        </div>
      </div>
      <div style={{ flex: 1, marginTop: -18, position: 'relative', background: '#f5f7fa', borderRadius: '24px 24px 0 0', padding: '22px 16px 0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {s === '2' && <>
          <Du t={FRAGA1} />
          <Thorkel>
            <Kort t={SVAR1} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 10 }}>
              {VAL.map(v => (
                <div key={v.t} style={{ background: '#fff', borderRadius: 16, padding: '14px 8px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 9, boxShadow: '0 1px 2px rgba(19,32,47,.06)', border: '1px solid rgba(30,92,130,.12)' }}>
                  <span style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(30,92,130,.10)', color: '#1e5c82', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={v.ik} size={21} /></span>
                  <span style={{ fontSize: 13.5, fontWeight: 650, color: '#192830', textAlign: 'center', lineHeight: 1.25 }}>{v.t}</span>
                </div>
              ))}
            </div>
          </Thorkel>
        </>}
        {s === '3' && <>
          <Du t={FRAGA2} />
          <Thorkel>
            <Kort t={SVAR2} />
            <div style={{ marginTop: 10 }}><ThorkelPlatskort kort={kort} /></div>
            <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
              {FOLJD2.map(q => <span key={q} style={{ padding: '9px 14px', borderRadius: 999, background: 'rgba(30,92,130,.10)', fontSize: 14.5, fontWeight: 600, color: '#1e5c82' }}>{q}</span>)}
            </div>
          </Thorkel>
        </>}
      </div>
      {skrivfalt}
    </div>
  )
}

// ═════════════════════════════ C · KAJUTAN ═════════════════════════════
const CREAM = '#efe4cc'
const GLOD = '#e08a3c'
function C({ s, kort }: { s: Lage; kort: Platskort[] }) {
  const Thorkel = ({ children }: { children: ReactNode }) => (
    <div style={{ marginBottom: 22 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 9 }}>
        <span style={{ borderRadius: '50%', boxShadow: `0 0 0 1.5px ${CREAM}` }}><ThorkelAvatar size={24} /></span>
        <span style={{ fontFamily: DISPLAY, fontSize: 15, fontWeight: 700, color: CREAM }}>Thorkel</span>
      </div>
      {children}
    </div>
  )
  const Du = ({ t }: { t: string }) => (
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 22 }}>
      <div style={{ maxWidth: '80%', background: CREAM, color: '#13202f', borderRadius: 22, padding: '11px 16px', fontSize: 16, lineHeight: 1.45, fontWeight: 500 }}>{t}</div>
    </div>
  )
  const Text = ({ t }: { t: string }) => <p style={{ margin: 0, fontSize: 17, lineHeight: 1.6, color: '#e6ecf2' }}>{t}</p>
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', fontFamily: SYS, background: 'radial-gradient(120% 70% at 50% 0%, #243a54 0%, #15233a 45%, #0c1522 100%)', color: '#e6ecf2' }}>
      <div style={{ flexShrink: 0 }}>
        <Statusrad ljus />
        <div style={{ height: 52, display: 'flex', alignItems: 'center', padding: '0 12px' }}>
          <span style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={IK.bak} size={25} color={CREAM} w={2.2} /></span>
          <div style={{ flex: 1, textAlign: 'center' }}>
            {s !== '1' && <span style={{ fontSize: 12, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(239,228,204,.7)', fontWeight: 600 }}>Skepparen från Möja</span>}
          </div>
          <span style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: s === '1' ? 0.4 : 1 }}><Ikon d={IK.ny} size={21} color={CREAM} /></span>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'hidden', padding: s === '1' ? '0 22px' : '18px 20px 0', display: 'flex', flexDirection: 'column' }}>
        {s === '1' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 22 }}>
              <span style={{ borderRadius: '50%', boxShadow: `0 0 0 2px ${CREAM}, 0 0 60px 10px rgba(224,138,60,.28)` }}><ThorkelAvatar size={96} priority /></span>
            </div>
            <div style={{ textAlign: 'center', fontSize: 12, letterSpacing: '0.18em', textTransform: 'uppercase', color: GLOD, fontWeight: 700, marginBottom: 10 }}>Thorkel · 30 år på vattnet</div>
            <h2 style={{ fontFamily: DISPLAY, fontSize: 31, lineHeight: 1.15, fontWeight: 700, color: CREAM, textAlign: 'center', margin: '0 0 30px' }}>Vad vill du göra<br />i skärgården?</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {FORSLAG.map(f => (
                <div key={f.t} style={{ display: 'flex', alignItems: 'center', gap: 13, height: 54, padding: '0 16px', borderRadius: 16, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(239,228,204,.12)' }}>
                  <Ikon d={f.ik} size={20} color={GLOD} />
                  <span style={{ flex: 1, fontSize: 16, fontWeight: 600, color: '#eef2f6' }}>{f.t}</span>
                  <Ikon d={IK.hoger} size={18} color="rgba(239,228,204,.45)" />
                </div>
              ))}
            </div>
          </div>
        )}
        {s === '2' && <>
          <Du t={FRAGA1} />
          <Thorkel>
            <Text t={SVAR1} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 }}>
              {VAL.map(v => (
                <div key={v.t} style={{ display: 'flex', alignItems: 'center', gap: 12, height: 52, padding: '0 16px', borderRadius: 999, border: '1px solid rgba(239,228,204,.3)', background: 'rgba(255,255,255,.04)' }}>
                  <Ikon d={v.ik} size={19} color={GLOD} />
                  <span style={{ fontSize: 16, fontWeight: 600, color: CREAM }}>{v.t}</span>
                </div>
              ))}
            </div>
          </Thorkel>
        </>}
        {s === '3' && <>
          <Du t={FRAGA2} />
          <Thorkel>
            <Text t={SVAR2} />
            <div style={{ marginTop: 14 }}><ThorkelPlatskort kort={kort} /></div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              {FOLJD2.map(q => <span key={q} style={{ padding: '9px 14px', borderRadius: 999, border: '1px solid rgba(239,228,204,.3)', fontSize: 14.5, fontWeight: 600, color: CREAM }}>{q}</span>)}
            </div>
          </Thorkel>
        </>}
      </div>

      <div style={{ flexShrink: 0, padding: '8px 14px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,.08)', border: '1px solid rgba(239,228,204,.16)', borderRadius: 28, padding: '6px 6px 6px 18px', backdropFilter: 'blur(16px)' }}>
          <span style={{ flex: 1, fontSize: 16, color: 'rgba(230,236,242,.55)' }}>Fråga Thorkel</span>
          <span style={{ width: 40, height: 40, borderRadius: '50%', background: GLOD, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ikon d={IK.upp} size={20} color="#13202f" w={2.6} /></span>
        </div>
      </div>
      <Hemrad ljus />
    </div>
  )
}

// ═════════════════════════════ Ram och sida ═════════════════════════════
// Tipsa-knappen finns inte på /guide, så den döljs här också.
const DOLJ = <style>{`button[aria-label="Skicka feedback eller tips till Svalla"]{display:none!important}`}</style>
const RIKTNING = { A, B, C } as const
const NAMN = { A: 'A · Luft', B: 'B · Havet', C: 'C · Kajutan' } as const
const LAGEN: Record<Lage, string> = { '1': 'Tom sida', '2': 'Din skärmbild', '3': 'Svar med platskort' }

function Skarm({ r, s, kort, style }: { r: keyof typeof RIKTNING; s: Lage; kort: Platskort[]; style?: CSSProperties }) {
  const R = RIKTNING[r]
  return (
    <div style={{ width: 390, height: 844, borderRadius: 46, overflow: 'hidden', flexShrink: 0, boxShadow: '0 0 0 1px rgba(0,0,0,.08), 0 24px 60px rgba(20,30,45,.22)', background: '#fff', position: 'relative', ...style }}>
      <R s={s} kort={kort} />
    </div>
  )
}

export default function Riktningar({ kort, r, s }: { kort: Platskort[]; r?: string; s?: string }) {
  const rr = (r && r in RIKTNING ? r : null) as keyof typeof RIKTNING | null
  const ss = (s === '1' || s === '2' || s === '3' ? s : null) as Lage | null
  if (rr && ss) {
    return (
      <div style={{ minHeight: '100vh', background: '#e7e3dc', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 0' }}>
        <Skarm r={rr} s={ss} kort={kort} />{DOLJ}
      </div>
    )
  }
  return (
    <div style={{ minHeight: '100vh', background: '#e7e3dc', padding: '40px 24px 80px', fontFamily: SYS }}>
      {DOLJ}
      <h1 style={{ fontSize: 26, margin: '0 0 6px', color: '#192830' }}>Thorkel-chatten: tre riktningar</h1>
      <p style={{ margin: '0 0 36px', color: '#3d5865' }}>Bara förslag. /guide är orörd. Texten i bubblorna är exempeltext, platskortet är riktigt.</p>
      {(['1', '2', '3'] as Lage[]).map(l => (
        <section key={l} style={{ marginBottom: 56 }}>
          <h2 style={{ fontSize: 18, color: '#192830', margin: '0 0 18px' }}>{LAGEN[l]}</h2>
          <div style={{ display: 'flex', gap: 32, overflowX: 'auto', paddingBottom: 20 }}>
            {(Object.keys(RIKTNING) as (keyof typeof RIKTNING)[]).map(k => (
              <div key={k}>
                <div style={{ fontWeight: 700, marginBottom: 12, color: '#192830' }}>{NAMN[k]}</div>
                <Skarm r={k} s={l} kort={kort} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
