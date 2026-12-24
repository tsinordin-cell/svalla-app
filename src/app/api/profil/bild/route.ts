export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { dangerouslyDeleteBySrcImage } from '@vercel/functions'
import * as Sentry from '@sentry/nextjs'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAdminClient } from '@/lib/supabase-admin'
import { checkRateLimit } from '@/lib/rateLimit'
import { logger } from '@/lib/logger'
import { taBortProfilbild } from '@/lib/taBortProfilbild'

function rapportera(steg: string, fel: unknown, userId: string) {
  const err = fel instanceof Error ? fel : new Error(String(fel))
  logger.error('profilbild', `${steg} failed`, { e: err.message, userId })
  Sentry.captureException(err, { tags: { scope: 'profilbild', steg }, extra: { userId } })
}

/**
 * DELETE /api/profil/bild: tar bort den inloggades egen profilbild (lib/taBortProfilbild.ts).
 * Kontot tas bara ur sessionen, aldrig ur anropet.
 *
 * 200 { ok }                      bilden är borta
 * 502 { error, doltPaProfilen }   bilden visas inte längre, men filen gick inte att radera
 * 500 { error }                   inget har ändrats
 */
export async function DELETE() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Du är utloggad. Logga in igen och försök på nytt.' }, { status: 401 })
  if (!(await checkRateLimit(`profilbild-bort:${user.id}`, 10, 10 * 60_000))) {
    return NextResponse.json({ error: 'För många försök. Försök igen om en stund.' }, { status: 429 })
  }

  let utfall
  try {
    utfall = await taBortProfilbild(getAdminClient(), user.id)
  } catch (fel) {
    rapportera('konto', fel, user.id)
    return NextResponse.json({ error: 'Profilbilden gick inte att ta bort, så inget har ändrats. Försök igen om en stund.' }, { status: 500 })
  }

  // Den egna sidan och flödet cachas i upp till en minut och skulle annars visa en tom ruta.
  try {
    revalidatePath('/feed')
    if (utfall.anvandarnamn) revalidatePath(`/u/${encodeURIComponent(utfall.anvandarnamn)}`)
  } catch (fel) { rapportera('sidcache', fel, user.id) }

  if (!utfall.filenBorta) {
    rapportera('fil', utfall.fel, user.id)
    return NextResponse.json({
      error: 'Bilden visas inte längre, men filen gick inte att radera. Tryck på Ta bort en gång till.',
      doltPaProfilen: true,
    }, { status: 502 })
  }

  // Förminskade kopior sparas annars i 31 dagar på sin gamla adress (next.config: minimumCacheTTL).
  if (utfall.tidigare) {
    try { await dangerouslyDeleteBySrcImage(utfall.tidigare) } catch (fel) { rapportera('bildcache', fel, user.id) }
  }
  return NextResponse.json({ ok: true })
}
