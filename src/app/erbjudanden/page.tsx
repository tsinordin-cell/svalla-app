import type { Metadata } from 'next'
import SidHuvud from '@/components/SidHuvud'
import PublicFooter from '@/components/PublicFooter'
import { aktuellaDatum } from '@/lib/skargardsdatum'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { OBILDER } from '@/app/o/obilder.generated'
import { byggKalender } from '@/lib/kalender'
import Kalender from './Kalender'

/**
 * /erbjudanden: VAD HÄNDER I SKÄRGÅRDEN (förhandsvisning 2026-12-03).
 *
 * En kalender med två entréer: besökaren ser vad som händer dag för dag, verksamheten
 * lägger in det som händer hos dem (/samarbete/erbjudanden). Skärgårdens datum är
 * riktiga och källgranskade. Alla erbjudanden är exempel tills riktiga finns, därför
 * noindex. Ta bort noindex först när sidan bara visar riktigt innehåll.
 */
export const metadata: Metadata = {
  title: { absolute: 'Vad händer i skärgården? Dag för dag | Svalla' },
  description: 'Det som händer i skärgården i dag, i helgen och de närmaste två veckorna. Skärgårdens datum med källa och erbjudanden från krogar, boenden och hamnar.',
  alternates: { canonical: 'https://svalla.se/erbjudanden' },
  robots: { index: false, follow: true },
}

export const revalidate = 3600

export default function ErbjudandenSida() {
  const idag = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
  const oar = ALL_ISLANDS.map(o => ({ slug: o.slug, name: o.name, region: o.region }))
  const bild = (slug: string) => {
    const b = OBILDER[slug]
    return b ? { url: b.url, fotograf: b.fotograf, licens: b.licens } : undefined
  }
  const poster = byggKalender(idag, aktuellaDatum(idag), oar, bild)
  const hero = bild('grinda') ?? bild('sandhamn')

  return (
    <div style={{ minHeight: '100vh', background: '#f3ece0' }}>
      <SidHuvud />
      <Kalender idag={idag} poster={poster} hero={hero ?? null} />
      <PublicFooter />
    </div>
  )
}
