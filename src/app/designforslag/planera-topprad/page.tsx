import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Jamforelse from './Jamforelse'

/**
 * Före och efter för Planera utan topprad (2026-12-15, Tom: "Funderar på att skippa
 * top baren helt på denna sida"). Visar /designforslag/planera-lista i telefonbredd,
 * med toppraden (?fore=1) och utan, överst och skrollat. ?app=1 lägger till 47 px
 * överst som telefonens statusrad i appen (html:s safe area-padding, ritad).
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: Planera utan topprad',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function Page({ searchParams }: { searchParams: Promise<{ b?: string; app?: string; sida?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { b, app, sida } = await searchParams
  const bredd = Math.min(Math.max(Number(b) || 390, 320), 500)
  // ?sida=/rutter visar bara efter-läget för en annan sida (Rutter, Öar, Färjor).
  const egen = sida && /^\/rutter(\?vy=(oar|farjor))?$/.test(sida) ? sida : null
  return <Jamforelse bredd={bredd} app={app === '1'} sida={egen} />
}
