/**
 * Svallas egen kartbild (Tom 2026-12-25): turkort, platskort, rutternas miniatyrer och
 * delningsbilden. En ritare för alla.
 *
 * Förut byggdes varje karta av rutor från tile.openstreetmap.org: nio på ett kort, upp till 40 på en
 * delningsbild. OSM:s server ger ingen garanti, kartan hade andra färger än Utforska, och turens läge
 * skickades till en utomstående server. Nu ritar vår egen server en färdig bild ur OpenFreeMaps
 * kartdata. Här står måtten och adressen; bilden ritas i src/app/api/kartbild/rita.tsx.
 */

/** Höj när utseendet ändras: bilderna ligger annars kvar i cachen i ett år. */
export const KARTBILD_VERSION = 1

/** De enda storlekarna servern ritar (så att ingen kan beställa hur många varianter som helst). Talet är ortnamnens storlek; 0 = miniatyr med bara vatten och land. 2560x540 är turens stora karta på dator, 400x300 och 2560x400 profilens topp. */
export const KARTBILD_STORLEKAR = { '78x78': 0, '300x300': 19, '400x300': 0, '2560x400': 0, '600x262': 19, '600x300': 19, '720x540': 20, '2560x540': 20, '640x188': 13 } as const
export type KartbildStorlek = keyof typeof KARTBILD_STORLEKAR
export type KartbildTema = 'ljus' | 'mork'
export type Utsnitt = { lat: number; lng: number; z: number }

const MIN_Z = 3, MAX_Z = 16, STEG = 0.25

/** Longitud och latitud till bildpunkter i världskartan vid zoom z (256 px per ruta). */
export const varldX = (lng: number, z: number) => ((lng + 180) / 360) * 256 * 2 ** z
export const varldY = (lat: number, z: number) => {
  const r = (lat * Math.PI) / 180
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 256 * 2 ** z
}

/** Latituden vid en bildpunkt i höjdled, varldY baklänges. */
export const latVidY = (y: number, z: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / (256 * 2 ** z)))) * 180) / Math.PI

/**
 * Mitten flyttad till närmaste punkt i ett rutnät, på platskortet 32 bildpunkter (cirka 150 meter).
 * Adressen till bilden hamnar i loggar, och där ska det inte stå exakt var någon varit eller delat
 * sin position. Rutten och nålen ritas av telefonen och ligger ändå rätt. Närliggande kartor delar bild.
 */
export function grovMitt(lat: number, lng: number, z: number, steg: number): Utsnitt {
  const nat = (n: number) => Math.round(n / steg) * steg, rund = (n: number) => Math.round(n * 1e5) / 1e5
  return { lat: rund(latVidY(nat(varldY(lat, z)), z)), lng: rund((nat(varldX(lng, z)) / (256 * 2 ** z)) * 360 - 180), z }
}

/** Utsnitt där hela rutten syns med luft omkring. nederluft: hur stor del av kartans höjd som täcks av text nedtill;
 *  rutten läggs då i den fria ytan ovanför. overluft: samma sak upptill, under en genomskinlig topprad. */
export function utsnittForRutt(punkter: { lat: number; lng: number }[], w: number, h: number, maxZ = MAX_Z, nederluft = 0, overluft = 0): Utsnitt {
  const fri = h * (1 - nederluft - overluft)
  let s = 90, n = -90, v = 180, o = -180
  for (const p of punkter) { s = Math.min(s, p.lat); n = Math.max(n, p.lat); v = Math.min(v, p.lng); o = Math.max(o, p.lng) }
  const steg = Math.min(w, h) < 100 ? 4 : 16 // rutnätet i grovMitt; rutten ska få plats även när mitten flyttas
  const fyll = overluft ? 0.95 : 0.66 // är båda kanterna täckta finns luften redan där
  let z = maxZ
  while (z > MIN_Z && (varldX(o, z) - varldX(v, z) > w * 0.74 - steg || varldY(s, z) - varldY(n, z) > fri * fyll - steg)) z -= STEG
  // Mitten räknas i kartans projektion, annars hamnar långa rutter snett i höjdled.
  const lat = latVidY((varldY(s, 0) + varldY(n, 0)) / 2, 0)
  return grovMitt(nederluft || overluft ? latVidY(varldY(lat, z) + (h * (nederluft - overluft)) / 2, z) : lat, (v + o) / 2, z, steg)
}

/** Från lat/lng till bildpunkt i kartbilden. Samma räkning som när servern ritar. */
export function projektion(u: Utsnitt, w: number, h: number): (lat: number, lng: number) => [number, number] {
  const x0 = varldX(u.lng, u.z) - w / 2, y0 = varldY(u.lat, u.z) - h / 2
  return (lat, lng) => [varldX(lng, u.z) - x0, varldY(lat, u.z) - y0]
}

export function kartbildUrl(u: Utsnitt, storlek: KartbildStorlek, tema: KartbildTema): string {
  return `/api/kartbild?v=${KARTBILD_VERSION}&lat=${u.lat}&lng=${u.lng}&z=${u.z}&s=${storlek}&t=${tema}`
}

/** Läser adressen. Null om något är fel, saknas eller är tillagt. */
export function lasKartbild(q: URLSearchParams): (Utsnitt & { storlek: KartbildStorlek; tema: KartbildTema }) | null {
  const tal = (k: string) => { const v = q.get(k); return v && /^-?\d{1,3}(\.\d{1,5})?$/.test(v) ? Number(v) : NaN }
  const lat = tal('lat'), lng = tal('lng'), z = tal('z'), storlek = q.get('s') ?? '', tema = q.get('t')
  if (q.get('v') !== String(KARTBILD_VERSION) || [...q.keys()].length !== 6) return null
  if (!(Math.abs(lat) <= 85) || !(Math.abs(lng) <= 180) || !(z >= MIN_Z && z <= MAX_Z) || !Number.isInteger(z / STEG)) return null
  if (!Object.hasOwn(KARTBILD_STORLEKAR, storlek) || (tema !== 'ljus' && tema !== 'mork')) return null
  return { lat, lng, z, storlek: storlek as KartbildStorlek, tema }
}
