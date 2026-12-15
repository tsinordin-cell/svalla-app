import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Telefoner from './Telefoner'

/**
 * Dagens Planera bredvid de tre förslagen, i iPhone-storlek (390 x 844).
 * ?app=1 ritar telefonens statusrad (47 px) som i appen.
 * Finns bara i förhandsversioner.
 */
export const metadata: Metadata = { title: 'Planera: dagens sida och tre förslag', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function Page({ searchParams }: { searchParams: Promise<{ app?: string; visa?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { app, visa } = await searchParams
  return <Telefoner app={app === '1'} visa={visa ?? null} />
}
