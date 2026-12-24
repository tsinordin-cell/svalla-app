/**
 * Tar bort profilbilden utan att en ny väljs (2026-12-24). Körs på servern med
 * tjänsteklienten, så att alla steg görs klart även om telefonen tappar nätet på vägen.
 *
 * Ordningen är hela poängen: kontot slutar peka på bilden innan filen raderas. Tar det stopp
 * på vägen visas ingen bild, men kontot pekar aldrig på en fil som inte finns.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { taBortEgnaFiler, type RaderingsDb } from './kontoRadering'

export type Borttagning = {
  /** false: filen ligger kvar i lagringen trots tre försök. Bilden visas ändå inte längre. */
  filenBorta: boolean
  /** Adressen kontot pekade på, om det hade någon bild. */
  tidigare: string | null
  anvandarnamn: string | null
  fel?: unknown
}

/** Kastar bara när inget har ändrats: kontot gick inte att läsa eller spara. */
export async function taBortProfilbild(
  db: Pick<SupabaseClient, 'from' | 'storage'>,
  userId: string,
  vanta: (ms: number) => Promise<void> = ms => new Promise(r => setTimeout(r, ms)),
): Promise<Borttagning> {
  const { data: konto, error: lasFel } = await db.from('users').select('avatar, username').eq('id', userId).maybeSingle()
  if (lasFel || !konto) throw new Error(`konto: ${lasFel?.message ?? 'saknas'}`)
  const om = { tidigare: (konto.avatar as string | null) || null, anvandarnamn: (konto.username as string | null) ?? null }

  // select() efteråt: en uppdatering som inte träffar någon rad ger annars inget fel.
  const { data: sparat, error: sparFel } = await db.from('users').update({ avatar: null }).eq('id', userId).select('id')
  if (sparFel || !sparat?.length) throw new Error(`konto: ${sparFel?.message ?? 'sparades inte'}`)

  for (let forsok = 1; ; forsok++) {
    try {
      // Listar om tills mappen är tom på personens filer, så "borta" är kontrollerat.
      await taBortEgnaFiler(db as unknown as RaderingsDb, 'images', 'avatars', userId)
      break
    } catch (fel) {
      if (forsok >= 3) return { filenBorta: false, ...om, fel }
      await vanta(forsok * 500)
    }
  }
  await slappSaknadFil(db, userId)
  return { filenBorta: true, ...om }
}

/**
 * Sparades en ny bild från en annan enhet medan den gamla togs bort kan den nya filen ha
 * följt med. Då pekar kontot på en fil som inte finns, och den adressen tas bort igen.
 */
async function slappSaknadFil(db: Pick<SupabaseClient, 'from' | 'storage'>, userId: string): Promise<void> {
  const { data } = await db.from('users').select('avatar').eq('id', userId).maybeSingle()
  const adress = data?.avatar as string | null | undefined
  const fil = adress?.split('?')[0]?.split('/images/avatars/')[1]
  if (!adress || !fil?.startsWith(`${userId}.`)) return
  const { data: filer, error } = await db.storage.from('images').list('avatars', { search: userId })
  if (error || filer?.some(f => f.name === fil)) return
  // Bara om adressen är densamma: en bild som hunnit sparas efteråt rörs inte.
  await db.from('users').update({ avatar: null }).eq('id', userId).eq('avatar', adress)
}
