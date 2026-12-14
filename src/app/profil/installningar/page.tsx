import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import InstallningarInnehall from './InstallningarInnehall'

export const metadata: Metadata = {
  title: 'Inställningar',
  robots: { index: false, follow: false },
}

/**
 * Inställningar för inloggade: utseende, språk, Logga ut och Konto och data
 * (menyförslaget 2026-11-23, riktning B 2026-12-14). Namn och bild hämtas för
 * profilraden i havsbalken.
 */
export default async function InstallningarPage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/logga-in?returnTo=/profil/installningar')
  const { data: profil } = await supabase.from('users').select('username, avatar').eq('id', user.id).maybeSingle()
  return (
    <InstallningarInnehall
      namn={profil?.username ?? user.email?.split('@')[0] ?? 'Ditt konto'}
      epost={user.email ?? null}
      avatar={profil?.avatar ?? null}
    />
  )
}
