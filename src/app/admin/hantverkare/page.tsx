import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { HANTVERKARE, synligaYrken } from '@/app/o/hantverkare-data'
import { adminRad } from '@/lib/adminRad'
import { senaste, tillPost } from '@/lib/hantverkarBildRegler'
import { lasBildrader } from '@/lib/hantverkarBilderData'
import { logger } from '@/lib/logger'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import HantverkarBilder from './HantverkarBilder'
import { tillAdmin } from './tillAdmin'

export const metadata: Metadata = {
  title: 'Hantverkarnas bilder: Admin',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

/**
 * /admin/hantverkare (Tom 2026-12-28): här lägger teamet in bilden och loggan som ett
 * företag har skickat och sagt ja till. Syns direkt på företagets kort.
 */
export default async function Page() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/logga-in?next=/admin/hantverkare')
  const { data: rad } = await adminRad(supabase)
  if (!rad?.is_admin) redirect('/feed')

  // Ett läsfel får inte se ut som "ingen har skickat något": då kan någon lägga in samma bild igen.
  const rader = await lasBildrader().catch(e => { logger.error('hantverkarbilder', 'admin', { fel: String(e) }); return null })
  const poster = senaste((rader ?? []).map(tillPost))
  const foretag = HANTVERKARE.filter(h => synligaYrken(h).length > 0).map(h => tillAdmin(h, poster.get(h.slug)))

  return (
    <main className="ha-sida">
      <Link href="/admin" className="ha-tillbaka">← Admin</Link>
      {rader
        ? <HantverkarBilder foretag={foretag} />
        : <p role="alert" className="ha-fel">Bilderna gick inte att läsa just nu. Ladda om sidan.</p>}
    </main>
  )
}
