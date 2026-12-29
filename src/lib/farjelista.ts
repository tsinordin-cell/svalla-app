/** Öarna på Färjor-sidan, per område, med ett kort svar på hur man tar sig dit. */
import { ALL_ISLANDS, type Island } from '@/app/o/island-data'
import { getBatvag } from '@/lib/batvag'
import { getLandvag } from '@/lib/landvag'
import { getIslandTransit } from '@/lib/transit-stops'
import type { FarjeOmrade } from '@/lib/farjelista-sok'

const OMRADEN: [string, (o: Island) => boolean][] = [
  ['Stockholm: mellersta skärgården', o => o.region === 'mellersta'],
  ['Stockholm: norra skärgården och Roslagen', o => o.region === 'norra' || o.regionLabel === 'Roslagen'],
  ['Stockholm: södra skärgården', o => o.region === 'södra'],
  ['Göteborg', o => o.region === 'goteborg'],
  ['Bohuslän', o => o.region === 'bohuslan'],
  ['Halland och Skåne', o => /Halland|Skåne|Öresund/.test(o.regionLabel ?? '')],
  ['Blekinge, Kalmar och Öland', o => /Blekinge|Kalmar|Öland/.test(o.regionLabel ?? '')],
  ['Gotland', o => o.regionLabel === 'Gotland'],
  ['Östergötland och Sörmland', o => /Östergötland|Sörmland/.test(o.regionLabel ?? '')],
  ['Norrland', o => /Gävleborg|Västernorrland|Höga Kusten|Västerbotten|Norrbotten/.test(o.regionLabel ?? '')],
  ['Åland', o => o.regionLabel === 'Åland'],
  ['Vänern, Vättern, Hjälmaren och Mälaren', o => /Vänern|Vättern|Hjälmaren|Mälaren/.test(o.regionLabel ?? '')],
]

const utanParentes = (s: string) => s.replace(/\s*\([^()]*\)/g, '').replace(/ \+ /g, ' och ').trim()

/** Det korta svaret. Tom sträng när vi saknar källa: hellre inget än en gissning. */
export function vagKort(o: Island): string {
  const besked = getLandvag(o.slug)?.kort ?? getBatvag(o.slug)?.kort
  if (besked) return besked
  if (getIslandTransit(o.slug)?.stangd) return 'Ingen båt just nu'
  const g = o.getting_there[0]
  if (!g) return ''
  const satt = utanParentes(g.method)
  return !g.from || /från /i.test(satt) ? satt : `${satt} från ${utanParentes(g.from)}`
}

export function farjeOmraden(): FarjeOmrade[] {
  const kvar = new Set(ALL_ISLANDS)
  const ut = OMRADEN.map(([namn, passar]) => {
    const oar = [...kvar].filter(passar)
    oar.forEach(o => kvar.delete(o))
    return { namn, oar }
  })
  if (kvar.size) ut.push({ namn: 'Fler öar', oar: [...kvar] })
  return ut.map(({ namn, oar }) => ({
    namn,
    oar: oar
      .sort((a, b) => a.name.localeCompare(b.name, 'sv'))
      .map(o => ({ slug: o.slug, namn: o.name, kort: vagKort(o), lank: o.getting_there.length ? `/o/${o.slug}/komma-dit` : `/o/${o.slug}` })),
  }))
}
