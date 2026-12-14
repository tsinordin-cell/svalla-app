import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import AppTopBar from '@/components/AppTopBar'
import FlodeFlikar from '@/components/FlodeFlikar'
import FlodeToppHojd from '@/components/FlodeToppHojd'
import FeedWeatherRow from '@/components/FeedWeatherRow'
import VinterIFlodet from '@/components/VinterIFlodet'
import FeedTabs from '@/components/FeedTabs'
import { FLODE_TONING } from '@/lib/flodeToning'

/**
 * Förhandsvisning (2026-12-14, Tom: "Vilka grafiska förbättringar kan vi göra i detta område?"):
 * toppen av Flödet med de riktiga komponenterna. Flödet kräver inloggning, så toppen visas här
 * med en påhittad hälsning och utan inlägg. Vädret hämtas för Värmdö som i Toms bild.
 * Finns bara i förhandsversioner, aldrig på svalla.se. Före = Toms egen skärmbild från svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: toppen av Flödet',
  robots: { index: false, follow: false },
}

const VARMDO = { lat: 59.32, lng: 18.45 }

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <AppTopBar doljPaDesktop />
      <div className="flode-topp">
        <FlodeFlikar aktiv="flode" bakgrund="var(--white)" />
        <FlodeToppHojd />
      </div>
      <div className="feed-ambient-top" style={{ background: FLODE_TONING, backgroundAttachment: 'local' }}>
        <div style={{ maxWidth: 640, margin: '0 auto', padding: '8px 16px 2px' }}>
          <div className="feed-time-label" style={{ fontSize: 10.5, fontWeight: 600, color: 'rgba(22,45,58,0.45)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 5 }}>
            Natt
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--ink, #162d3a)', lineHeight: 1.1, letterSpacing: '-0.02em' }}>
            God natt, tsinordin
          </div>
        </div>
        <FeedWeatherRow position={VARMDO} />
        <div style={{ height: 4 }} />
      </div>
      <div className="feed-layout-wrap">
        <div className="feed-main-col">
          <VinterIFlodet manad={12} />
          <FeedTabs allTrips={[]} followingTrips={[]} isLoggedIn={false} />
        </div>
      </div>
    </div>
  )
}
