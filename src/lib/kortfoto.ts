import { OBILDER } from '@/app/o/obilder.generated'
import { commonsThumb } from '@/lib/commonsBild'
import { delningsbild } from '@/lib/platsbilder'

/**
 * Fotot på öns kort i listorna (/oar, kategorierna och rutter).
 *
 * I första hand det valda Commons-fotot (OBILDER). Saknas det används öns toppbild
 * ur platsbilder.ts, alltså samma foto som överst på ösidan. Förut visade listorna en
 * teckning även för öar som hade ett riktigt foto på sin egen sida (2026-12-29).
 * Finns inget foto alls returneras undefined, och kortet visar den ritade vinjetten.
 */
export type Kortfoto = { url: string; fotograf: string; licens: string; licensUrl?: string | null; kalla?: string }

/** Källsidan för foton som inte ligger på Commons, när den går att räkna ut ur bildadressen. */
export function kallsida(fil: string): string | undefined {
  const flickr = fil.match(/^https:\/\/live\.staticflickr\.com\/\d+\/(\d+)_/)
  if (flickr) return `https://www.flickr.com/photo.gne?id=${flickr[1]}`
  const raa = fil.match(/^(https:\/\/pub\.raa\.se\/dokumentation\/[0-9a-f-]+)\//)
  return raa ? raa[1] : undefined
}

export function kortfoto(slug: string, bredd: 120 | 250 | 330 | 500 = 250): Kortfoto | undefined {
  const o = OBILDER[slug]
  if (o) return { url: commonsThumb(o.url, bredd), fotograf: o.fotograf, licens: o.licens, licensUrl: o.licensUrl, kalla: o.kalla }
  const b = delningsbild(slug)
  if (!b) return undefined
  const url = b.url.startsWith('/_next/image')
    // Museibilder går via Next bildoptimering. 256 och 640 är bredder som den tar emot.
    ? b.url.replace(/&w=\d+/, `&w=${bredd > 330 ? 640 : 256}`)
    : b.url.includes('staticflickr.com')
      ? b.url.replace(/_b\.jpg$/, '_n.jpg')
      : commonsThumb(b.url, bredd)
  return { url, fotograf: b.fotograf, licens: b.licens, licensUrl: b.licensUrl, kalla: b.kalla ?? kallsida(b.fil) }
}
