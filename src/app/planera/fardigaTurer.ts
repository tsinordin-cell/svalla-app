/**
 * Färdiga turer för Planera när man inte har några egna rutter (2026-12-15,
 * Tom: "Kör" på punkt 1). Vid lansering har alla noll rutter, så det här är det
 * första en ny användare ser.
 *
 * Tre av turerna under Utvalda turer (tabellen tours), med start och mål som
 * finns i ruttplaneraren. Tidsangivelsen är turens egen ur tours. Fotot är
 * målöns bild från Wikimedia Commons, och fotograf och licens visas på bilden.
 */
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import { hamnMedId } from '@/lib/planner-client'
import { OBILDER } from '@/app/o/obilder.generated'
import { commonsThumb } from '@/lib/commonsBild'

const FARDIGA: { slug: string; fran: string; till: string; o: string }[] = [
  { slug: 'stockholm-vaxholm', fran: 'stromkajen', till: 'vaxholm', o: 'vaxholm' },
  { slug: 'stockholm-sandhamn', fran: 'stromkajen', till: 'sandhamn', o: 'sandhamn' },
  { slug: 'nynäshamn-utö', fran: 'nynashamn', till: 'uto', o: 'uto' },
]

export type FardigTur = {
  slug: string
  fran: string
  till: string
  franNamn: string
  tillNamn: string
  tid: string | null
  bild: { url: string; url2x: string; fotograf: string; licens: string } | null
}

export async function hamtaFardigaTurer(): Promise<FardigTur[]> {
  const supabase = createPublicSupabaseClient()
  const { data } = await supabase.from('tours').select('slug, duration_label').in('slug', FARDIGA.map(f => f.slug))
  const tider = new Map((data ?? []).map((t: { slug: string; duration_label: string | null }) => [t.slug, t.duration_label]))
  return FARDIGA.flatMap(f => {
    const a = hamnMedId(f.fran), b = hamnMedId(f.till)
    if (!a || !b) return []
    const o = OBILDER[f.o]
    return [{
      slug: f.slug, fran: f.fran, till: f.till, franNamn: a.name, tillNamn: b.name,
      tid: tider.get(f.slug) ?? null,
      bild: o ? { url: commonsThumb(o.url, 500), url2x: commonsThumb(o.url, 960), fotograf: o.fotograf, licens: o.licens } : null,
    }]
  })
}
