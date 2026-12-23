/** Svarsrutan på platssidan: är det öppet, hur tar jag mig dit och hur kommer jag hem? Bara uppgifter vi har källa för. */
import { ALL_ISLANDS } from '@/app/o/island-data'
import { HEM_BAT, getBatvag } from '@/lib/batvag'
import { vagKort } from '@/lib/farjelista'
import { getLandvag } from '@/lib/landvag'
import { oppettidKort } from '@/lib/oppettidKort'
import { getIslandNoTransitReason, getIslandTransit } from '@/lib/transit-stops'

export type SvarRad = { ikon: 'clock' | 'ship' | 'sailboat' | 'car' | 'home'; rubrik: string; varde: string; under?: string; lank?: { text: string; href: string }; /** Månaderna då det är stängt för säsongen. Beskedet visas under namnet, tiderna i rutan. */ stangdaManader?: number[] }

export function oppetRad(p: { tider: string | null; kontrollerad: string | null; hemsida: string | null }): SvarRad | null {
  const tider = p.kontrollerad ? p.tider?.replace(/\s+/g, ' ').trim() : null
  if (tider) {
    const dag = new Date(p.kontrollerad!).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Stockholm' })
    const stangdaManader = Array.from({ length: 12 }, (_, i) => i + 1).filter(m => oppettidKort(tider, m)?.stangt)
    return { ikon: 'clock', rubrik: 'Öppettider', varde: tider, under: `Kontrollerat ${dag}.`, stangdaManader }
  }
  if (!p.hemsida) return null
  return { ikon: 'clock', rubrik: 'Öppettider', varde: 'Vi har inga kontrollerade tider', lank: { text: 'Kolla på hemsidan', href: p.hemsida } }
}

export function resRader(slug: string | null, namn: string): SvarRad[] {
  const o = slug ? ALL_ISLANDS.find(i => i.slug === slug) : undefined
  if (!o) return []
  const kort = vagKort(o)
  if (!kort) return []
  const land = getLandvag(o.slug)
  const bat = land ? null : getBatvag(o.slug)
  const cfg = getIslandTransit(o.slug)
  const komma = o.getting_there.length ? { text: 'Så tar du dig dit', href: `/o/${o.slug}/komma-dit` } : undefined
  const ikon = land || /^(bil|buss|spårvagn)/i.test(kort) ? 'car' as const : bat && bat.satt !== 'tur' ? 'sailboat' as const : 'ship' as const
  const dit: SvarRad = { ikon, rubrik: `Till ${namn}`, varde: kort, lank: komma }
  if (cfg?.stangd) return [{ ...dit, under: cfg.stangd }]

  const hem = (varde: string, under?: string, lank?: SvarRad['lank']): SvarRad => ({ ikon: 'home', rubrik: 'Hem igen', varde, under, lank })
  if (land?.satt === 'vag') return [dit, hem('Ingen sista båt att passa', 'Åker du buss, kolla sista turen.')]
  if (land) return [dit, hem(land.hem?.kort ?? 'Kolla när sista färjan går', land.hem?.mer, land.led ? { text: 'Färjan hos Trafikverket', href: land.led } : undefined)]
  if (bat) {
    const h = bat.hem ?? HEM_BAT[bat.satt]
    return [dit, hem(h.kort, h.mer, bat.turer ? { text: 'Turer och bokning', href: bat.turer } : undefined)]
  }
  if (cfg && !getIslandNoTransitReason(o.slug)) return [dit, hem('Kolla sista resan innan du åker', undefined, { text: 'Se dagens sista resa', href: `/o/${o.slug}` })]
  return [dit, hem('Kolla sista turen innan du åker', 'Vi har inga tider för hemresan ännu.')]
}
