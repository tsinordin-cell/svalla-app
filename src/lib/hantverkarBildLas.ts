/**
 * Läser filen som väljs på /admin/hantverkare, i webbläsaren (2026-12-28).
 * Allt ritas om, så platsdata och andra dolda uppgifter följer aldrig med.
 */
import { FEL_BILD, ritaOmBildUtanMetadata } from './komprimeraBild'
import { innehallsruta, vitaHorn } from './hantverkarBildRegler'

export type LastBild = { fil: File; url: string; liten: boolean }

const matt = async (fil: Blob) => {
  const url = URL.createObjectURL(fil)
  const img = new Image()
  await new Promise((ok, fel) => { img.onload = ok; img.onerror = () => fel(new Error(FEL_BILD)); img.src = url })
  return { url, img }
}

/** Fotot som JPEG, högst 1920 px. Kortet visar det i upp till 316 px bredd, tre gånger så tätt på en telefon. */
export async function lasFoto(fil: File): Promise<LastBild> {
  let ren: File
  try { ren = await ritaOmBildUtanMetadata(fil, 1920, 0.86, '#fff') } catch { throw new Error(FEL_BILD) }
  const { url, img } = await matt(ren)
  return { fil: ren, url, liten: img.naturalWidth < 900 }
}

/** SVG saknar ofta storlek, eller är 40 px. Den får en stor, så att loggan blir skarp. */
async function storSvg(fil: File): Promise<File> {
  const dok = new DOMParser().parseFromString(await fil.text(), 'image/svg+xml')
  const rot = dok.documentElement
  if (rot.nodeName.toLowerCase() !== 'svg') throw new Error(FEL_BILD)
  const ruta = (rot.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number)
  const b = ruta[2] || parseFloat(rot.getAttribute('width') ?? '') || 300
  const h = ruta[3] || parseFloat(rot.getAttribute('height') ?? '') || 300
  if (!rot.hasAttribute('viewBox')) rot.setAttribute('viewBox', `0 0 ${b} ${h}`)
  const skala = 1024 / Math.max(b, h)
  rot.setAttribute('width', String(Math.round(b * skala)))
  rot.setAttribute('height', String(Math.round(h * skala)))
  return new File([new XMLSerializer().serializeToString(dok)], 'logga.svg', { type: 'image/svg+xml' })
}

export const LOGGA_PX = 512
const LUFT = 32

/**
 * Loggan i en kvadrat. Vit luft runt om skärs bort först, så att loggan blir så stor som
 * möjligt i den lilla rutan. En logga med egen färgad botten behåller den ut till kanten.
 */
export async function lasLogga(fil: File): Promise<LastBild> {
  const svg = fil.type === 'image/svg+xml'
  let ren: File
  try { ren = await ritaOmBildUtanMetadata(svg ? await storSvg(fil) : fil, 1024, 0.96, '#fff') } catch { throw new Error(FEL_BILD) }
  const { url, img } = await matt(ren)
  const b = img.naturalWidth, h = img.naturalHeight
  const yta = document.createElement('canvas')
  yta.width = b; yta.height = h
  const c = yta.getContext('2d')
  if (!c) throw new Error(FEL_BILD)
  c.drawImage(img, 0, 0)
  URL.revokeObjectURL(url)
  const p = c.getImageData(0, 0, b, h).data
  const vit = vitaHorn(p, b, h)
  const ruta = vit ? innehallsruta(p, b, h) : { x: 0, y: 0, b, h }
  if (!ruta) throw new Error('Loggan är vit och syns inte mot den vita rutan. Be företaget om en i färg.')
  const plats = LOGGA_PX - (vit ? LUFT * 2 : 0)
  const skala = plats / Math.max(ruta.b, ruta.h)
  const ut = document.createElement('canvas')
  ut.width = ut.height = LOGGA_PX
  const u = ut.getContext('2d')
  if (!u) throw new Error(FEL_BILD)
  u.fillStyle = '#fff'
  u.fillRect(0, 0, LOGGA_PX, LOGGA_PX)
  u.imageSmoothingQuality = 'high'
  const bb = ruta.b * skala, hh = ruta.h * skala
  u.drawImage(yta, ruta.x, ruta.y, ruta.b, ruta.h, (LOGGA_PX - bb) / 2, (LOGGA_PX - hh) / 2, bb, hh)
  const blob = await new Promise<Blob | null>(ok => ut.toBlob(ok, 'image/png'))
  if (!blob) throw new Error(FEL_BILD)
  return { fil: new File([blob], 'logga.png', { type: 'image/png' }), url: URL.createObjectURL(blob), liten: Math.max(ruta.b, ruta.h) < 160 }
}
