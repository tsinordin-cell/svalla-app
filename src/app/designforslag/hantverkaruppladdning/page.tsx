import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { HANTVERKARE, synligaYrken } from '@/app/o/hantverkare-data'
import HantverkarBilder from '@/app/admin/hantverkare/HantverkarBilder'
import { tillAdmin } from '@/app/admin/hantverkare/tillAdmin'
import Mork from '../forum/Mork'

/**
 * Förhandsvisning (2026-12-28) av /admin/hantverkare utan inloggning. Allt går att prova,
 * men inget skickas eller sparas. Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: ladda upp hantverkarnas bilder',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ mork?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { mork } = await searchParams
  return (
    <main className="ha-sida">
      {mork === '1' && <Mork />}
      <p style={{ margin: '0 0 12px', fontSize: 14, color: 'var(--txt3)' }}>Provsida: du kan testa allt, men inget sparas och inget läggs ut.</p>
      <HantverkarBilder prov foretag={HANTVERKARE.filter(h => synligaYrken(h).length > 0).map(h => tillAdmin(h))} />
    </main>
  )
}
