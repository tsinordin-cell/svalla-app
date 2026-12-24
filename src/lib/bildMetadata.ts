/**
 * Tar bort dolda uppgifter ur en bildfil utan att röra själva bilden (2026-12-24).
 *
 * Bildens data kopieras byte för byte, så kvaliteten är exakt densamma. Kvar blir det
 * som behövs för att visa bilden rätt: färgprofilen och åt vilket håll den ska vridas.
 * Allt annat (Exif, XMP, IPTC, kommentarer, inbäddade extrabilder) följer inte med.
 *
 * Klarar JPEG, PNG, WebP och GIF. Ger null för andra format och för trasiga filer, så att
 * anroparen kan rita om bilden eller stoppa den. Fungerar i webbläsaren och på servern.
 */

const ascii = (b: Uint8Array, fran: number, langd: number) => {
  let s = ''
  for (let i = fran; i < fran + langd && i < b.length; i++) s += String.fromCharCode(b[i]!)
  return s
}
const bytes = (s: string) => Uint8Array.from(s, c => c.charCodeAt(0))

function ihop(delar: Uint8Array[]): Uint8Array {
  const ut = new Uint8Array(delar.reduce((n, d) => n + d.length, 0))
  let i = 0
  for (const d of delar) { ut.set(d, i); i += d.length }
  return ut
}

/** Vridningen (1–8) ur ett TIFF-block. 1 = ingen vridning, även när den saknas. */
function vridning(tiff: Uint8Array): number {
  if (tiff.length < 14) return 1
  const v = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength)
  const lilla = ascii(tiff, 0, 2) === 'II'
  if (!lilla && ascii(tiff, 0, 2) !== 'MM') return 1
  const ifd = v.getUint32(4, lilla)
  if (ifd + 2 > tiff.length) return 1
  const antal = v.getUint16(ifd, lilla)
  for (let i = 0; i < antal; i++) {
    const p = ifd + 2 + i * 12
    if (p + 12 > tiff.length) return 1
    if (v.getUint16(p, lilla) === 0x0112) {
      const o = v.getUint16(p + 8, lilla)
      return o >= 1 && o <= 8 ? o : 1
    }
  }
  return 1
}

/** Ett TIFF-block som bara säger åt vilket håll bilden ska vridas. */
const baraVridning = (o: number) => Uint8Array.of(
  0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, // MM, 42, första katalogen på plats 8
  0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, // en post: Orientation
  0, 0, 0, 0,
)

const EXIF = 'Exif\0\0'

function jpeg(b: Uint8Array): Uint8Array | null {
  const huvud: Uint8Array[] = []
  const resten: Uint8Array[] = []
  let jfif: Uint8Array | null = null
  let vrid = 1
  let sagBild = false
  let i = 2
  while (i < b.length) {
    if (b[i] !== 0xff) return null
    while (b[i] === 0xff) i++ // utfyllnad mellan segment är tillåten
    const markor = b[i++]
    if (markor === undefined) return null
    if (markor === 0xd9) { // slut på bilden: det som ligger efter tas inte med
      if (!sagBild) return null
      const exif = vrid > 1 ? segment(0xe1, ihop([bytes(EXIF), baraVridning(vrid)])) : null
      return ihop([
        Uint8Array.of(0xff, 0xd8), ...(jfif ? [jfif] : []), ...(exif ? [exif] : []),
        ...huvud, ...resten, Uint8Array.of(0xff, 0xd9),
      ])
    }
    if (i + 2 > b.length) return null
    const langd = (b[i]! << 8) | b[i + 1]!
    if (langd < 2 || i + langd > b.length) return null
    const data = b.subarray(i + 2, i + langd)
    const hela = ihop([Uint8Array.of(0xff, markor), b.subarray(i, i + langd)])
    i += langd
    if (markor === 0xe0 && ascii(data, 0, 5) === 'JFIF\0') jfif ??= segment(0xe0, utanMiniatyr(data))
    else if (markor === 0xe1) { if (ascii(data, 0, 6) === EXIF) vrid = Math.max(vrid, vridning(data.subarray(6))) }
    else if (markor === 0xe2) { if (ascii(data, 0, 12) === 'ICC_PROFILE\0') huvud.push(hela) }
    else if (markor === 0xee) { if (ascii(data, 0, 5) === 'Adobe') huvud.push(hela) }
    else if ((markor >= 0xe0 && markor <= 0xef) || markor === 0xfe) continue
    else if (markor === 0xda) {
      sagBild = true
      // Bilddatan slutar vid nästa riktiga markör (FF00 och FFD0–FFD7 hör till datan).
      const start = i
      while (i < b.length && !(b[i] === 0xff && b[i + 1] !== 0 && b[i + 1] !== 0xff && !(b[i + 1]! >= 0xd0 && b[i + 1]! <= 0xd7))) i++
      if (i >= b.length) return null
      resten.push(hela, b.subarray(start, i))
    } else resten.push(hela)
  }
  return null
}
function segment(markor: number, data: Uint8Array): Uint8Array {
  const n = data.length + 2
  return ihop([Uint8Array.of(0xff, markor, n >> 8, n & 0xff), data])
}
/** JFIF-huvudet kan bära en miniatyr av originalet. */
function utanMiniatyr(jfif: Uint8Array): Uint8Array {
  const ut = jfif.slice(0, 14)
  if (ut.length === 14) { ut[12] = 0; ut[13] = 0 }
  return ut
}

// Bara det som påverkar hur bilden ser ut, även rörliga PNG.
const PNG_KVAR = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'cICP', 'mDCV', 'cLLI', 'sBIT', 'bKGD', 'pHYs', 'acTL', 'fcTL', 'fdAT'])

function png(b: Uint8Array): Uint8Array | null {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const ut = [b.subarray(0, 8)]
  let i = 8
  while (i + 12 <= b.length) {
    const langd = v.getUint32(i)
    const typ = ascii(b, i + 4, 4)
    const slut = i + 12 + langd
    if (slut > b.length) return null
    if (PNG_KVAR.has(typ)) ut.push(b.subarray(i, slut))
    if (typ === 'IEND') return ihop(ut)
    i = slut
  }
  return null
}

function webp(b: Uint8Array): Uint8Array | null {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const slutet = 8 + v.getUint32(4, true)
  if (slutet > b.length) return null
  const ut: Uint8Array[] = []
  let vp8x: Uint8Array | null = null
  let bild = false
  let vrid = 1
  let i = 12
  while (i + 8 <= slutet) {
    const typ = ascii(b, i, 4)
    const langd = v.getUint32(i + 4, true)
    const slut = i + 8 + langd + (langd & 1)
    if (i + 8 + langd > slutet) return null
    const del = b.slice(i, Math.min(slut, slutet))
    if (typ === 'VP8X') { vp8x = del; ut.push(del) }
    else if (typ === 'EXIF') {
      const d = b.subarray(i + 8, i + 8 + langd)
      vrid = vridning(ascii(d, 0, 6) === EXIF ? d.subarray(6) : d)
    } else if (['VP8 ', 'VP8L', 'ALPH', 'ANIM', 'ANMF', 'ICCP'].includes(typ)) {
      if (typ !== 'ICCP' && typ !== 'ANIM') bild = true
      ut.push(del)
    }
    i = slut
  }
  if (!bild) return null
  if (vp8x) {
    vp8x[8] = vp8x[8]! & ~0x0c // varken Exif eller XMP i filen
    if (vrid > 1) {
      vp8x[8] = vp8x[8]! | 0x08
      ut.push(bytes('EXIF'), le32(26), baraVridning(vrid))
    }
  }
  const innehall = ihop(ut)
  return ihop([bytes('RIFF'), le32(innehall.length + 4), bytes('WEBP'), innehall])
}

function gif(b: Uint8Array): Uint8Array | null {
  const tabell = (flaggor: number) => (flaggor & 0x80 ? 3 * (2 << (flaggor & 7)) : 0)
  const efterBlock = (p: number) => { // hoppar över delblocken, som slutar med ett tomt
    while (p < b.length && b[p] !== 0) p += b[p]! + 1
    return p + 1
  }
  let i = 13 + tabell(b[10] ?? 0)
  const ut = [b.subarray(0, i)]
  while (i < b.length) {
    const start = i
    if (b[i] === 0x3b) { ut.push(Uint8Array.of(0x3b)); return ihop(ut) }
    let kvar = true
    if (b[i] === 0x2c) i = efterBlock(i + 10 + tabell(b[i + 9] ?? 0) + 1)
    else if (b[i] === 0x21) {
      const sort = b[i + 1]
      const app = sort === 0xff ? ascii(b, i + 3, 11) : ''
      kvar = sort === 0xf9 || sort === 0x01 || app === 'NETSCAPE2.0' || app === 'ANIMEXTS1.0'
      i = efterBlock(i + 2)
    } else return null
    if (i > b.length) return null
    if (kvar) ut.push(b.subarray(start, i))
  }
  return null
}
const le32 = (n: number) => Uint8Array.of(n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff)

export type BildFormat = 'jpeg' | 'png' | 'webp' | 'gif' | 'heic'

/** Formatet ur filens första byte, inte ur namnet eller det webbläsaren säger. */
export function bildFormat(b: Uint8Array): BildFormat | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg'
  if (b[0] === 0x89 && ascii(b, 1, 3) === 'PNG') return 'png'
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'webp'
  if (ascii(b, 0, 4) === 'GIF8') return 'gif'
  if (ascii(b, 4, 4) === 'ftyp') return 'heic'
  return null
}

export function utanMetadata(b: Uint8Array): Uint8Array | null {
  switch (bildFormat(b)) {
    case 'jpeg': return jpeg(b)
    case 'png': return png(b)
    case 'webp': return webp(b)
    case 'gif': return gif(b)
    default: return null
  }
}
