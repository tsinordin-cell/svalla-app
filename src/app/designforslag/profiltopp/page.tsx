import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import AppTopBar from '@/components/AppTopBar'

/**
 * Kontroll (2026-12-14, Tom: "Jag bad dig aldrig ändra denna. Ändra tillbaka"): profilsidans topprad
 * med samma komponent och samma mörka yta som /profil. /profil kräver inloggning, så toppen visas här
 * med en påhittad avatar och utan användardata. Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Kontroll: profilsidans topprad',
  robots: { index: false, follow: false },
}

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return (
    <div style={{ minHeight: '200vh', background: 'var(--bg)' }}>
      <AppTopBar variant="profil" doljPaDesktop overMorkYta />
      <div className="profil-hero" data-topprad-mork-yta="32" style={{
        height: 140,
        background: 'linear-gradient(160deg, #0d2240 0%, #1a4a5e 50%, #0a7b8c 100%)',
        position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 80% 80% at 60% 120%, rgba(45,125,138,0.5) 0%, transparent 60%)' }} />
        <div style={{ position: 'absolute', bottom: -1, left: 0, right: 0, height: 32, background: 'var(--bg)', clipPath: 'ellipse(55% 100% at 50% 100%)' }} />
      </div>
      <div style={{ maxWidth: 520, margin: '0 auto', padding: '0 16px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, marginTop: -44, marginBottom: 14 }}>
          <div style={{
            width: 88, height: 88, borderRadius: '50%', flexShrink: 0, background: 'var(--grad-sea)',
            border: '4px solid var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 32, fontWeight: 600, color: '#fff', boxShadow: '0 4px 20px rgba(0,45,60,0.22)',
          }}>T</div>
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--txt)', margin: '0 0 4px' }}>tsinordin</h1>
      </div>
    </div>
  )
}
