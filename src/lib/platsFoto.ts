/**
 * Google Places-foton (New) heter places/{placeId}/photos/{photoRef}.
 * Namnet klistras in i https://places.googleapis.com/v1/${photoName}/media,
 * så allt utom de tecknen avvisas: ../, ?, #, extra snedstreck och bakstreck.
 */
const FOTO_NAMN = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/

export function giltigtFotoNamn(photoName: string): boolean {
  return FOTO_NAMN.test(photoName)
}

/**
 * ref i URL:en är base64url (så att "/" inte ligger i sökvägen) eller redan
 * ett namn. Returnerar namnet bara om det har den exakta formen.
 */
export function lasFotoNamn(ref: string): string | null {
  let photoName: string
  try {
    photoName = ref.includes('/') ? ref : Buffer.from(ref, 'base64url').toString('utf-8')
  } catch {
    photoName = ref
  }
  return giltigtFotoNamn(photoName) ? photoName : null
}
