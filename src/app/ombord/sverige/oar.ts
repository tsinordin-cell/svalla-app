/**
 * Thorkels öar längs hela kusten: tio nya inspelningar och de sex ansiktena från Vaxholmsturen.
 * Läses på servern, så att turernas texter inte följer med till telefonen en gång till.
 */
import { ALL_ISLANDS } from '@/app/o/island-data'
import { OBILDER } from '@/app/o/obilder.generated'
import { ISLAND_COORDS } from '@/lib/islandCoords'
import { GRINDA, GRINDA_FRAN, GRINDA_PLATS, GRINDA_TILL, type Foto } from '../data'
import { dela } from '../dela'
import { BARA_OMBORD, meningar, meningVid } from '../linje'
import { LJUD, VAXHOLM } from '../linjer'
import { ljudnyckel } from '../linjetyp'
import { OLJUD } from '../oljud'

export type Berattelse = {
  id: string; namn: string; var: string; lat: number; lng: number
  /** Ligger tätt med andra: en prick när hela kusten syns. */
  liten: boolean
  /** Meningarna och var i inspelningen de börjar. Han börjar med mening `fran` och hoppar över `hopp`. */
  rader: string[]; ljud: { src: string; tider: number[]; sek: number }; fran: number; hopp: Array<[number, number | null]>
  foto: Foto | null
  /** Öns egen sida på Svalla, om den finns. */
  sida: string | null
}

/** Inspelningens namn och öns sida. Från Koster i norr, runt kusten, till Arholma. */
const NYA: Array<[id: string, slug: string, plats: string]> = [
  ['koster', 'sydkoster', 'Bohuslän'], ['marstrand', 'marstrand', 'Bohuslän'], ['vinga', 'vinga', 'Göteborgs skärgård'],
  ['landsort', 'landsort', 'Stockholms skärgård'], ['musko', 'musko', 'Stockholms skärgård'], ['uto', 'uto', 'Stockholms skärgård'],
  ['dalaro', 'dalaro', 'Stockholms skärgård'], ['moja', 'moja', 'Stockholms skärgård'], ['siaro', 'siarofortet', 'Stockholms skärgård'],
  ['arholma', 'arholma', 'Stockholms skärgård'],
]
const NAMN: Record<string, string> = { koster: 'Koster' }

const sidan = (slug: string) => (ALL_ISLANDS.some(o => o.slug === slug) ? `/o/${slug}` : null)
const bilden = (slug: string): Foto | null => {
  const b = OBILDER[slug]
  return b ? { url: b.url, kalla: b.kalla, fotograf: b.fotograf ?? '', licens: b.licens } : null
}

const nya = (): Berattelse[] => NYA.map(([id, slug, plats]) => {
  const o = ALL_ISLANDS.find(i => i.slug === slug), p = ISLAND_COORDS.find(c => c.slug === slug), l = OLJUD[id]!
  const lat = p?.lat ?? o?.lat, lng = p?.lng ?? o?.lng
  if (!o || lat === undefined || lng === undefined) throw new Error(`Ombord: ${slug} saknar plats`)
  return { id, namn: NAMN[id] ?? o.name, var: plats, lat, lng, liten: false, rader: l.text.flatMap(dela), ljud: { src: l.src, tider: l.tider, sek: l.sek }, fran: 0, hopp: [], foto: bilden(slug), sida: sidan(slug) }
})

/** De första sex talar till den som står på en båt. Hälsningen, sidan och det som bara stämmer ombord hoppas över. */
const ombord = (): Berattelse[] => [...VAXHOLM.ansikten!, 'grinda'].map(id => {
  const k = VAXHOLM.klipp.find(x => x.id === id), grinda = id === 'grinda'
  const rader = grinda ? GRINDA : meningar(k!, 'sv', 'ut'), { src, tider, sek } = LJUD[grinda ? 'sv-grinda' : ljudnyckel(VAXHOLM, 'sv', id, 'ut')]!
  const hopp = rader.flatMap((r, i): Array<[number, number | null]> => (BARA_OMBORD.test(r) ? [[tider[i]!, tider[i + 1] ?? null]] : []))
  if (grinda) hopp.push([tider[GRINDA_TILL]!, null])
  const slug = { fjader: 'fjaderholmarna' }[id] ?? id
  return {
    id, namn: grinda ? 'Grinda' : k!.namn.sv, var: 'Stockholms skärgård', lat: grinda ? GRINDA_PLATS.lat : k!.lat!, lng: grinda ? GRINDA_PLATS.lng : k!.lng!, liten: id !== 'vaxholm',
    rader, ljud: { src, tider, sek }, fran: grinda ? GRINDA_FRAN : meningVid(k!, 'sv', 'ut', false, 1), hopp,
    foto: k?.foto ?? bilden(slug), sida: sidan(slug),
  }
})

export const berattelser = (): Berattelse[] => [...nya(), ...ombord()]
