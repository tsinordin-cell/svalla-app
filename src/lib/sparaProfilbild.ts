/**
 * Laddar upp profilbilden från guiden och skriver den på kontot (2026-12-24).
 * Samma plats i lagringen som "Redigera profil". Kastar ett fel med en text som går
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

export const FEL_UPPLADDNING = 'Bilden gick inte att ladda upp. Kolla uppkopplingen och försök igen, eller hoppa över så länge.'
export const FEL_SPARA = 'Kunde inte spara bilden. Försök igen, eller hoppa över så länge.'

/** Ger bildens adress. Bilden ska redan vara omritad till JPEG (ritaOmBildUtanMetadata). */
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
  return hink.getPublicUrl(sokvag).data.publicUrl
}

export async function sparaProfilbild(supabase: Klient, userId: string, fil: File): Promise<void> {
  const avatar = await laddaUppProfilbild(supabase, userId, fil)
  const { error } = await supabase.from('users').update({ avatar }).eq('id', userId)
  if (error) throw new Error(FEL_SPARA)
}
