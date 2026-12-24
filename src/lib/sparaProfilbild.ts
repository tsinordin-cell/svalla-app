import type { SupabaseClient } from '@supabase/supabase-js'
import { AVATAR_MAX_PX, FEL_BILD, ritaOmBildUtanMetadata } from './komprimeraBild'

/**
 * Profilbilden, samma väg i guiden för nya konton och i "Redigera profil" (2026-12-24):
 * läs bilden när den väljs, ladda upp den när man sparar. Kastar ett fel med en text som går
 * att visa, så att guiden aldrig går vidare som om en bild som inte sparades är sparad.
 */
type Klient = Pick<SupabaseClient, 'storage' | 'from'>

export const FEL_LASA = FEL_BILD
export const FEL_UPPLADDNING = 'Bilden gick inte att ladda upp. Kolla uppkopplingen och försök igen, eller hoppa över så länge.'
export const FEL_SPARA = 'Kunde inte spara bilden. Försök igen, eller hoppa över så länge.'

/**
 * Gör om den valda filen till en liten JPEG utan platsdata. Ger aldrig tillbaka
 * originalet: går filen inte att läsa (HEIC i en webbläsare som inte kan det, trasig
 * fil) kastas FEL_LASA. Genomskinliga bilder får vit botten i stället för svart.
 */
export async function lasProfilbild(fil: File): Promise<File> {
  try {
    return await ritaOmBildUtanMetadata(fil, AVATAR_MAX_PX, undefined, '#fff')
  } catch {
    throw new Error(FEL_LASA)
  }
}

/** Ger bildens adress. Bilden ska redan ha gått genom lasProfilbild. */
export async function laddaUppProfilbild(supabase: Pick<Klient, 'storage'>, userId: string, fil: File): Promise<string> {
  const hink = supabase.storage.from('images')
  const sokvag = `avatars/${userId}.jpg`
  let fel: { message: string } | null
  try {
    fel = (await hink.upload(sokvag, fil, { upsert: true, contentType: 'image/jpeg' })).error
  } catch {
    throw new Error(FEL_UPPLADDNING)
  }
  if (fel) throw new Error(FEL_UPPLADDNING)
  // Filen skrivs över på samma sökväg, och bildoptimeringen sparar varje adress i 31 dagar
  // (next.config: minimumCacheTTL). Med ny adress per uppladdning syns den nya bilden direkt.
  return `${hink.getPublicUrl(sokvag).data.publicUrl}?v=${Date.now()}`
}

export async function sparaProfilbild(supabase: Klient, userId: string, fil: File): Promise<void> {
  const avatar = await laddaUppProfilbild(supabase, userId, fil)
  const { error } = await supabase.from('users').update({ avatar }).eq('id', userId)
  if (error) throw new Error(FEL_SPARA)
  void stadaGamlaProfilbilder(supabase, userId)
}

/**
 * Tar bort användarens egna tidigare profilbilder (2026-12-24). Före 2026-12-24 fick filen
 * originalets ändelse (.jpeg, .png), så efter ett byte låg den gamla kvar på sin adress.
 *
 * Kontot läses först: bara när det pekar på avatars/{id}.jpg tas filerna med andra ändelser
 * bort. Nya bilder sparas alltid som .jpg, så varken den som visas eller en som just laddas
 * upp från en annan enhet kan träffas. Kastar aldrig: går något fel ligger den gamla filen
 * kvar till nästa gång den egna profilen öppnas (app/profil/page.tsx).
 */
export async function stadaGamlaProfilbilder(supabase: Klient, userId: string): Promise<void> {
  try {
    const { data: konto, error } = await supabase.from('users').select('avatar').eq('id', userId).maybeSingle()
    if (error || !konto?.avatar?.split('?')[0]?.endsWith(`/images/avatars/${userId}.jpg`)) return
    const hink = supabase.storage.from('images')
    const { data: filer } = await hink.list('avatars', { search: userId })
    const gamla = (filer ?? []).map(f => f.name).filter(n => n.startsWith(`${userId}.`) && n !== `${userId}.jpg`)
    if (gamla.length > 0) await hink.remove(gamla.map(n => `avatars/${n}`))
  } catch { /* bytet är redan sparat, städningen får vänta till nästa gång */ }
}
