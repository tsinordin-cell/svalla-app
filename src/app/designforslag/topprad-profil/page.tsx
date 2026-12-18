import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import AppTopBar from '@/components/AppTopBar'

/**
 * Testsida för Profilens topprad (2026-12-16): samma rad som /profil, över en mörk yta
 * som på profilen, med kort under så att det skrollade läget kan fotograferas utan
 * inloggning. Bara förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: Profilens topprad',
  robots: { index: false, follow: false },
}

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return (
    <main style={{ background: 'var(--bg)', minHeight: '200vh' }}>
      <AppTopBar variant="profil" doljPaDesktop overMorkYta />
      <div data-topprad-mork-yta="32" style={{
        marginTop: -45, height: 300,
        background: 'linear-gradient(160deg, #13202f 0%, #22384f 55%, #1e5c82 100%)',
        borderRadius: '0 0 32px 32px',
      }} />
      <div style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {['Mina turer', 'Sparade platser', 'Mina annonser', 'Sparade annonser', 'Följare', 'Följer', 'Märken', 'Statistik', 'Loggbok', 'Inställningar', 'Hjälp', 'Om Svalla'].map(t => (
          <div key={t} style={{ background: 'var(--white, #fff)', borderRadius: 20, padding: '28px 18px', fontWeight: 700, color: 'var(--txt)' }}>{t}</div>
        ))}
      </div>
    </main>
  )
}
