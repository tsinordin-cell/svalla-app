import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import OnboardingFlow, { type Step } from '@/app/onboarding/OnboardingFlow'
import Fore from './Fore'

/**
 * Förhandsvisning av guiden för nya konton, 2026-12-24. Samma komponent som på
 * /onboarding, med ett påhittat konto. Inget sparas och inget laddas upp.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 *
 * ?steg=bild eller ?steg=hamn   börjar på det steget
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: guiden för nya konton',
  robots: { index: false, follow: false },
}

const STEG: Step[] = ['valkomst', 'visning', 'namn', 'bild', 'bat', 'hamn', 'folj', 'klar']
const PERSON = { avatar: null, vessel_model: null }

export default async function Page({ searchParams }: { searchParams: Promise<{ steg?: string; fore?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { steg, fore } = await searchParams
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #efe7d6 0%, #f7f1e7 60%)', display: 'flex', flexDirection: 'column', padding: '28px 18px 48px', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {fore ? <Fore forhandsvisning userId="x" halsning="Anna" nuvarandeNamn="anna-pa-sjon" namnForslag="anna-pa-sjon" avatar={null} suggestions={[]} /> : <OnboardingFlow
          forhandsvisning
          startSteg={STEG.find(s => s === steg) ?? 'valkomst'}
          userId="forhandsvisning"
          halsning="Anna"
          nuvarandeNamn="anna-pa-sjon"
          namnForslag="anna-pa-sjon"
          avatar={null}
          suggestions={[
            { ...PERSON, id: '1', username: 'exempel-ett', home_port: 'Sandhamn', boat_type: 'Motorbåt' },
            { ...PERSON, id: '2', username: 'exempel-tva', home_port: 'Vaxholm', boat_type: 'Segelbåt' },
            { ...PERSON, id: '3', username: 'exempel-tre', home_port: 'Karlskrona', boat_type: 'Segelbåt' },
          ]}
        />}
      </div>
    </div>
  )
}
