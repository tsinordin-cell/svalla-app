import { AVATAR_MAX_PX, ritaOmBildUtanMetadata } from './komprimeraBild'

/**
 * Profilbilden, samma väg i guiden för nya konton och i "Redigera profil" (2026-12-24):
 * läs bilden när den väljs, ladda upp den när man sparar. Kastar ett fel med en text som går
 * att visa, så att guiden aldrig går vidare som om en bild som inte sparades är sparad.
 */
type Fel = { message: string } | null
type Klient = {
  storage: { from: (hink: string) => {
    upload: (sokvag: string, fil: File, val: { upsert: boolean; contentType: string }) => PromiseLike<{ error: Fel }>
    getPublicUrl: (sokvag: string) => { data: { publicUrl: string } }
  } }
  from: (tabell: 'users') => { update: (rad: { avatar: string }) => { eq: (kolumn: 'id', id: string) => PromiseLike<{ error: Fel }> } }
}

export const FEL_LASA = 'Den filen går inte att läsa som bild. Välj en annan, gärna JPG eller PNG.'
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
  let fel: Fel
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
}
