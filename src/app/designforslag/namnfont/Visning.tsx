'use client'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useTheme } from '@/components/ThemeProvider'

const NAMN = 'fredde123567'

/** Det som skiljer: före ärver rubrikfonten (Playfair), efter har vanlig font och raka siffror. */
function namnStil(ny: boolean, fore: CSSProperties, efter: CSSProperties): CSSProperties {
  return ny ? { ...fore, fontFamily: 'inherit', fontVariantNumeric: 'lining-nums', ...efter } : fore
}

function Rubrik({ children }: { children: ReactNode }) {
  return <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '1.2px', textTransform: 'uppercase', color: 'var(--txt3)', margin: '22px 16px 8px' }}>{children}</div>
}

function Profil({ ny, annan }: { ny: boolean; annan?: boolean }) {
  return (
    <div style={{ background: 'var(--bg)' }}>
      <div style={{ height: 96, background: 'linear-gradient(160deg, #0d2240 0%, #1a4a5e 50%, #0a7b8c 100%)' }} />
      <div style={{ padding: '0 16px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div style={{ width: 76, height: 76, borderRadius: '50%', marginTop: -38, background: 'linear-gradient(140deg, #1e5c82, #2d7d8a)', border: '3px solid var(--white)' }} />
          {annan && <div style={{ padding: '8px 18px', borderRadius: 20, background: '#1e5c82', color: '#fff', fontSize: 14, fontWeight: 600 }}>Följ</div>}
        </div>
        <div style={{ marginTop: 12 }}>
          <h1 style={namnStil(ny,
            { fontSize: 22, fontWeight: 700, color: 'var(--txt)', margin: '0 0 4px', letterSpacing: '-0.3px', ...(annan ? { display: 'flex', alignItems: 'center', gap: 7 } : {}) },
            { letterSpacing: '-0.4px' })}>{NAMN}</h1>
          <p style={{ fontSize: 14, color: 'var(--txt2)', lineHeight: 1.55, margin: 0 }}>Seglar en Hallberg-Rassy 31 från Saltsjöbaden.</p>
        </div>
      </div>
    </div>
  )
}

function MinSkargard({ ny }: { ny: boolean }) {
  return (
    <div style={{ background: 'linear-gradient(165deg, var(--sea-l, #1e5c82) 0%, var(--sea, #2d7d8a) 100%)', padding: '28px 20px 32px', color: '#fff' }}>
      <div style={{ fontSize: 12, opacity: 0.85, letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 8 }}>Min skärgård</div>
      <h1 style={ny
        ? { fontSize: 34, fontWeight: 700, margin: '0 0 8px', letterSpacing: '-0.6px', fontFamily: 'inherit', fontVariantNumeric: 'lining-nums' }
        : { fontSize: 36, fontWeight: 700, margin: '0 0 8px', fontFamily: "'Playfair Display', Georgia, serif" }}>Hej {NAMN}</h1>
      <p style={{ fontSize: 16, opacity: 0.85, margin: 0 }}>Här är din skärgårds-resa. Spara öar du vill besöka. Logga öar du har varit på.</p>
    </div>
  )
}

function Wrapped({ ny }: { ny: boolean }) {
  return (
    <div style={{ background: 'linear-gradient(160deg, #0d2240 0%, #1a4a5e 50%, #0a7b8c 100%)', padding: '30px 20px 28px', textAlign: 'center' }}>
      <p style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.55)', textTransform: 'uppercase', letterSpacing: '1.5px', margin: '0 0 10px' }}>Säsongsrecap 2026</p>
      <h1 style={namnStil(ny, { fontSize: 28, fontWeight: 800, color: '#fff', margin: '0 0 6px' }, { letterSpacing: '-0.5px' })}>{NAMN}s 2026</h1>
      <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.65)', margin: 0 }}>Saltsjöbaden</p>
    </div>
  )
}

function Bakgrund({ children }: { children: ReactNode }) {
  return <div style={{ background: 'rgba(0,20,30,0.45)', padding: '22px 22px' }}>{children}</div>
}

function Blockera({ ny }: { ny: boolean }) {
  return (
    <Bakgrund>
      <div style={{ maxWidth: 340, margin: '0 auto', background: 'var(--bg)', borderRadius: 20, padding: 24, boxShadow: '0 8px 40px rgba(0,20,30,0.2)' }}>
        <h2 style={namnStil(ny, { fontSize: 17, fontWeight: 700, color: 'var(--txt)', textAlign: 'center', margin: '0 0 10px' }, { letterSpacing: '-0.2px' })}>Blockera @{NAMN}?</h2>
        <p style={{ fontSize: 13, color: 'var(--txt3)', textAlign: 'center', lineHeight: 1.5, margin: '0 0 20px' }}>De kan inte längre se dina turer eller skicka meddelanden till dig. Du kan avblockera när som helst.</p>
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ flex: 1, padding: '12px 14px', borderRadius: 12, border: '1px solid rgba(10,123,140,0.20)', background: 'var(--white)', color: 'var(--txt)', fontWeight: 600, fontSize: 14, textAlign: 'center' }}>Avbryt</div>
          <div style={{ flex: 1, padding: '12px 14px', borderRadius: 12, background: 'linear-gradient(135deg,#c03,#e03030)', color: '#fff', fontWeight: 600, fontSize: 14, textAlign: 'center' }}>Blockera</div>
        </div>
      </div>
    </Bakgrund>
  )
}

function Notiser({ ny }: { ny: boolean }) {
  return (
    <div style={{ background: 'rgba(0,0,0,0.5)', paddingTop: 22 }}>
      <div style={{ background: 'var(--white)', borderRadius: '20px 20px 0 0', padding: 20, paddingBottom: 26 }}>
        <div style={{ width: 40, height: 4, background: 'rgba(10,123,140,0.20)', borderRadius: 2, margin: '0 auto 16px' }} />
        <h2 style={namnStil(ny, { fontSize: 18, fontWeight: 600, color: 'var(--txt)', margin: '0 0 4px' }, { fontWeight: 650, letterSpacing: '-0.2px' })}>Notiser från @{NAMN}</h2>
        <p style={{ fontSize: 12, color: 'var(--txt3)', margin: 0 }}>Filtrera vilka pushnotiser du får när denna seglare loggar en tur.</p>
      </div>
    </div>
  )
}

export default function Visning({ vy, t, ram }: { vy?: string; t?: string; ram?: string }) {
  const { setTheme } = useTheme()
  useEffect(() => { setTheme(t === 'mork' ? 'dark' : 'light') }, [t]) // eslint-disable-line react-hooks/exhaustive-deps
  const ny = vy !== 'fore'
  // Blockera- och Notiser-rutan skapas i webbläsaren först när man trycker, precis som på
  // sajten. Det spelar roll: en gammal regel i globals.css matchar bara serverns stilsträng.
  const [klar, setKlar] = useState(false)
  useEffect(() => { setKlar(true) }, [])
  // ?ram=390 visar sidan i en ram som är exakt 390 px bred (iPhone), eftersom
  // webbläsaren som tar bilderna inte kan bli smalare än 500 px.
  if (ram) {
    const q = new URLSearchParams({ ...(vy ? { vy } : {}), ...(t ? { t } : {}) }).toString()
    return (
      <div style={{ minHeight: '100vh', background: '#e8e4dc', display: 'flex', justifyContent: 'center', padding: '20px 0' }}>
        <iframe title="390 px" src={`/designforslag/namnfont?${q}`} style={{ width: Number(ram) || 390, height: 1720, border: 'none', background: '#fff' }} />
      </div>
    )
  }
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 24 }}>
      <style dangerouslySetInnerHTML={{ __html: '[aria-label="Skicka feedback eller tips till Svalla"]{display:none!important}' }} />
      <div style={{ padding: '18px 16px 0', fontSize: 15, fontWeight: 700, color: 'var(--txt)' }}>{ny ? 'Efter: vanlig font' : 'Före: rubrikfonten'}</div>
      <Rubrik>1. Din profil</Rubrik><Profil ny={ny} />
      <Rubrik>2. Någon annans profil</Rubrik><Profil ny={ny} annan />
      <Rubrik>3. Min skärgård</Rubrik><MinSkargard ny={ny} />
      <Rubrik>4. Säsongsrecap</Rubrik><Wrapped ny={ny} />
      <Rubrik>5. Blockera-rutan</Rubrik>{klar && <Blockera ny={ny} />}
      <Rubrik>6. Notiser-rutan</Rubrik>{klar && <Notiser ny={ny} />}
    </div>
  )
}
