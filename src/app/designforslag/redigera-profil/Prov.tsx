'use client'
import { useLayoutEffect, useEffect, useState } from 'react'
import type { User } from '@/lib/supabase'
import EditSheet, { type BortSvar } from '@/app/profil/RedigeraProfilArk'
import ProvBilder from './ProvBilder'

const TESTKONTO = {
  id: '00000000-0000-0000-0000-000000000000',
  username: 'svallatest',
  avatar: null,
  email: '',
  bio: '',
  public_fields: ['nationality', 'vessel_name', 'vessel_type', 'vessel_model', 'home_port', 'sailing_region'],
} as unknown as User

/** Vad servern låtsas svara när provbilden tas bort (?bort=). Texterna är de i api/profil/bild. */
const BORT: Record<string, BortSvar> = {
  ok: { dold: true },
  fil: { dold: true, fel: 'Bilden visas inte längre, men filen gick inte att radera. Tryck på Ta bort en gång till.' },
  nej: { dold: false, fel: 'Profilbilden gick inte att ta bort, så inget har ändrats. Försök igen om en stund.' },
}

/** Som iOS Safari: tangentbordet krymper den synliga ytan (visualViewport) men inte sidans fönster. */
function simuleraTangentbord(kb: number) {
  const falsk = new EventTarget()
  let h = window.innerHeight
  const falt: Record<string, () => number> = {
    height: () => h, width: () => window.innerWidth, offsetTop: () => 0, offsetLeft: () => 0,
    pageTop: () => window.scrollY, pageLeft: () => 0, scale: () => 1,
  }
  for (const [k, f] of Object.entries(falt)) Object.defineProperty(falsk, k, { get: f })
  Object.defineProperty(window, 'visualViewport', { get: () => falsk, configurable: true })
  return () => {
    h = window.innerHeight - kb
    falsk.dispatchEvent(new Event('resize'))
  }
}

export default function Prov({ kb, lage, fokus, skrollaTillBotten, provbilder = false, medBild = false, bort = 'ok' }: { provbilder?: boolean; medBild?: boolean; bort?: string; kb: number; lage: 'over' | 'krymper'; fokus: boolean; skrollaTillBotten: boolean }) {
  const [oppen, setOppen] = useState(false)
  const [visaTangentbord, setVisaTangentbord] = useState<null | (() => void)>(null)

  useLayoutEffect(() => {
    if (kb > 0 && lage === 'over') { const visa = simuleraTangentbord(kb); setVisaTangentbord(() => visa) }
    setOppen(true)
  }, [kb, lage])

  useEffect(() => {
    if (!oppen) return
    const t = setTimeout(() => {
      if (fokus) (document.getElementById('pf-bio') as HTMLTextAreaElement | null)?.focus()
      else (document.activeElement as HTMLElement | null)?.blur()
      visaTangentbord?.()
      if (skrollaTillBotten) {
        const sc = document.querySelector('[role=dialog] > div:nth-child(2)')
        if (sc) sc.scrollTop = sc.scrollHeight
      }
    }, 400)
    return () => clearTimeout(t)
  }, [oppen, fokus, skrollaTillBotten, visaTangentbord])

  return (
    <main style={{ minHeight: '100vh', padding: '24px 20px 140px', background: 'var(--bg)' }}>
      <h1 style={{ fontSize: 20, margin: '0 0 8px' }}>Kontrollsida: Redigera profil</h1>
      <p style={{ fontSize: 14, color: 'var(--txt2)', margin: '0 0 16px' }}>Samma ark som på din profil. Inget sparas här.</p>
      <button onClick={() => setOppen(true)} style={{ padding: '10px 16px', borderRadius: 12, border: '1.5px solid rgba(10,123,140,0.2)', background: 'var(--white)', fontWeight: 700, color: 'var(--sea)' }}>Öppna Redigera profil</button>
      {provbilder && <ProvBilder />}
      {oppen && <EditSheet user={medBild ? { ...TESTKONTO, avatar: '/thorkel-avatar.svg' } : TESTKONTO} provlage provBortSvar={() => new Promise(r => setTimeout(() => r(BORT[bort] ?? BORT.ok!), 600))} onClose={() => setOppen(false)} onSaved={() => setOppen(false)} />}
      {kb > 0 && lage === 'over' && (
        <div aria-hidden="true" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, height: kb, background: '#cfd3d9', zIndex: 2147483647, display: 'flex', alignItems: 'center', justifyContent: 'center', font: '600 14px system-ui', color: '#555', pointerEvents: 'none' }}>Tangentbord (simulerat)</div>
      )}
    </main>
  )
}
