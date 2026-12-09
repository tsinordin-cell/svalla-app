import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import FeedWeatherRow from '@/components/FeedWeatherRow'
import VaderradFore from './VaderradFore'

/**
 * Förhandsvisning (2026-12-09): väder- och vindraden under hälsningen i Flödet
 * försvann för den som har GPS på utanför Norden (SMHI täcker bara Norden).
 * Flödet kräver inloggning, så toppen visas här. Finns bara i
 * förhandsversioner, aldrig på svalla.se. ?v=fore visar dagens läge,
 * standard visar rättelsen. Positionen tvingas till Texas respektive Sverige.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: väderraden i Flödet',
  robots: { index: false, follow: false },
}

const TEXAS = { lat: 30.27, lng: -97.74 }
const SVERIGE = { lat: 59.33, lng: 18.07 }

function Topp({ rubrik, children }: { rubrik: string; children: ReactNode }) {
  return (
    <section style={{ marginBottom: 28 }}>
      <p style={{ fontSize: 12, color: 'var(--txt3)', margin: '0 auto 6px', maxWidth: 640, padding: '0 20px' }}>{rubrik}</p>
      <div className="feed-ambient-top" style={{
        background: 'linear-gradient(180deg, #e9d9c4 0%, #e4dfd1 25%, #dbe6e7 55%, var(--bg) 100%)',
        paddingBottom: 12,
      }}>
        <div style={{ maxWidth: 640, margin: '0 auto', padding: '8px 20px 2px' }}>
          <div className="feed-time-label" style={{ fontSize: 10.5, fontWeight: 600, color: 'rgba(22,45,58,0.45)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 5 }}>
            NATT
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--ink, #162d3a)', lineHeight: 1.1, letterSpacing: '-0.02em' }}>
            God natt, Tom
          </div>
        </div>
        {children}
      </div>
    </section>
  )
}

export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { v } = await searchParams
  const fore = v === 'fore'
  return (
    <main style={{ background: 'var(--bg)', minHeight: '100vh', paddingTop: 12 }}>
      <p style={{ fontSize: 12, color: 'var(--txt3)', margin: '0 auto 12px', maxWidth: 640, padding: '0 20px' }}>
        Förhandsvisning: {fore ? 'före (som på svalla.se i dag)' : 'efter (rättelsen)'}
      </p>
      {fore ? (
        <>
          <Topp rubrik="GPS i USA (Texas)"><VaderradFore position={TEXAS} /></Topp>
          <Topp rubrik="GPS i Sverige"><VaderradFore position={SVERIGE} /></Topp>
        </>
      ) : (
        <>
          <Topp rubrik="GPS i USA (Texas)"><FeedWeatherRow position={TEXAS} /></Topp>
          <Topp rubrik="GPS i Sverige"><FeedWeatherRow position={SVERIGE} /></Topp>
        </>
      )}
    </main>
  )
}
