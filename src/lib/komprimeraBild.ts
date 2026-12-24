/**
 * Skalar ned och komprimerar en bild i webbläsaren innan den laddas upp.
 *
 * BAKGRUND (2026-08-02): tre uppladdningsvägar skickade filen precis som den
 * kom från telefonen — `/profil` (avatar), `/check-in` och `/meddelanden`.
 * Uppmätt på riktiga rader i produktionen: snitt 839 kB per bild, värsta
 * fallet 3024x4032 px / 2,7 MB. En avatar som visas i 32x24 px lagrades
 * alltså som en flera megabyte stor JPEG.
 *
 * Det kostar tre gånger: uppladdningen tar lång tid på mobildata (våra
 * användare är ute på sjön med dålig täckning), lagringen växer i onödan,
 * och varje `next/image`-förfrågan måste hämta hela originalet från Supabase
 * innan den kan skala ned det.
 *
 * `/logga/manuell` och `/spara` gjorde redan precis det här — funktionen låg
 * bara kopierad inne i `/logga/manuell`. Den bor här nu så att alla
 * uppladdningsvägar delar samma beteende.
 *
 * Vinner komprimeringen inget behålls originalet, med samma kvalitet men utan dolda
 * uppgifter i filen (bildMetadata.ts, 2026-12-24). En fil som varken går att rita om
 * eller rensa stoppas med FEL_BILD, så att anroparen kan be om en annan bild.
 */
import { utanMetadata } from './bildMetadata'

export const FEL_BILD = 'Den filen går inte att läsa som bild. Välj en annan, gärna JPG eller PNG.'

/** Samma bild utan metadata, eller null om formatet inte går att rensa (HEIC, trasig fil). */
async function rensad(file: File): Promise<File | null> {
  const ren = utanMetadata(new Uint8Array(await file.arrayBuffer()))
  return ren && new File([ren as BlobPart], file.name, { type: file.type })
}

/**
 * Bilden i full kvalitet men utan metadata, för uppladdningar som inte förminskas.
 * HEIC går inte att rensa på plats och ritas om, om webbläsaren kan läsa det.
 */
export async function bildUtanMetadata(file: File): Promise<File> {
  const ren = await rensad(file)
  if (ren) return ren
  // 4096 px: större ytor än så kan iPhone inte alltid rita.
  try { return await ritaOmBildUtanMetadata(file, 4096, 0.92) } catch { throw new Error(FEL_BILD) }
}

/** Foton: 1920 px räcker för allt vi visar, även lightbox på stor skärm. */
export const FOTO_MAX_PX = 1920
/** Avatarer visas aldrig större än ~200 px — 512 ger marginal för retina. */
export const AVATAR_MAX_PX = 512

export async function komprimeraBild(
  file: File,
  maxPx = FOTO_MAX_PX,
  kvalitet = 0.82,
): Promise<File> {
  const utanAttKrympa = async (omritad?: File) => {
    const ut = (await rensad(file)) ?? omritad
    if (!ut) throw new Error(FEL_BILD)
    return ut
  }
  if (!file.type.startsWith('image/')) return utanAttKrympa()
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      let { width, height } = img
      if (width > maxPx || height > maxPx) {
        if (width >= height) { height = Math.round(height * maxPx / width); width = maxPx }
        else                 { width = Math.round(width * maxPx / height);  height = maxPx }
      }
      const canvas = document.createElement('canvas')
      canvas.width = width; canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) { utanAttKrympa().then(resolve, reject); return }
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        (blob) => {
          if (!blob) { utanAttKrympa().then(resolve, reject); return }
          const omritad = new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' })
          // Om komprimeringen inte vann något (redan liten, eller PNG med
          // transparens som blir större som JPEG): behåll originalets bild.
          if (blob.size >= file.size) { utanAttKrympa(omritad).then(resolve, reject); return }
          resolve(omritad)
        },
        'image/jpeg', kvalitet,
      )
    }
    img.onerror = () => { URL.revokeObjectURL(url); utanAttKrympa().then(resolve, reject) }
    img.src = url
  })
}

/**
 * Som komprimeraBild, men ritar ALLTID om bilden.
 *
 * Används för bilder i direktmeddelanden (2026-11-25). Originalfilen från
 * telefonen bär ofta platsdata (GPS) i EXIF. Att rita om bilden på en canvas
 * och spara den som ny JPEG tar bort all sådan metadata. Om det inte går
 * kastas ett fel, så att anroparen kan stoppa uppladdningen i stället för att
 * skicka originalet med platsdata.
 *
 * JPEG saknar genomskinlighet: utan `bakgrund` blir genomskinliga delar svarta.
 */
export async function ritaOmBildUtanMetadata(
  file: File,
  maxPx = FOTO_MAX_PX,
  kvalitet = 0.82,
  bakgrund?: string,
): Promise<File> {
  if (!file.type.startsWith('image/')) throw new Error('Inte en bild')
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      let { width, height } = img
      if (!width || !height) { reject(new Error('Bilden kunde inte läsas')); return }
      if (width > maxPx || height > maxPx) {
        if (width >= height) { height = Math.round(height * maxPx / width); width = maxPx }
        else                 { width = Math.round(width * maxPx / height);  height = maxPx }
      }
      const canvas = document.createElement('canvas')
      canvas.width = width; canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) { reject(new Error('Canvas saknas')); return }
      if (bakgrund) { ctx.fillStyle = bakgrund; ctx.fillRect(0, 0, width, height) }
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        (blob) => {
          if (!blob) { reject(new Error('Bilden kunde inte sparas')); return }
          resolve(new File([blob], 'bild.jpg', { type: 'image/jpeg' }))
        },
        'image/jpeg', kvalitet,
      )
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Bilden kunde inte läsas')) }
    img.src = url
  })
}
