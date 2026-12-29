import { createPublicSupabaseClient } from '@/lib/supabase-server'
import type { Punkt } from '@/lib/dela-klistermarken'
import { ritaOgKort, OgRutt } from '../../_mall/kort'
import { turTitel } from '@/lib/turTitel'
import { turLinje } from '@/lib/turLinje'

export const runtime = 'nodejs'
export const revalidate = 3600

/**
 * Länkförhandsvisning för färdiga rutter (/rutter/[id], tabellen tours). Ny
 * 2026-11-19. Före det visade delade rutter omslagsbilden, som för alla 13
 * rutter är en stockbild från Unsplash (en våg, inte platsen), och annars
 * /og-image.jpg. Nu turens sjöväg i högerpanelen, gemensam mall.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = createPublicSupabaseClient()
  const { data } = await supabase
    .from('tours')
    .select('slug, title, start_location, destination, duration_label')
    .eq('id', id)
    .maybeSingle()

  if (!data) {
    return ritaOgKort({ etikett: 'Rutt', rubrik: 'Rutter i skärgården', adress: 'svalla.se/rutter' }, { status: 404 })
  }

  // Samma linje som turens karta: räknad av ruttmotorn och kontrollerad mot
  // land (src/lib/turLinje.ts). Utan sådan linje ritas ingen rutt på bilden.
  // Förut drogs raka streck mellan turens handsatta punkter, tvärs över land.
  const pts: Punkt[] = (turLinje(data.slug) ?? []).map(([lat, lng]) => ({ lat, lng }))

  return ritaOgKort({
    etikett: 'Rutt',
    rubrik: turTitel(data.title),
    under: [data.start_location && data.destination ? `${data.start_location} → ${data.destination}` : null, data.duration_label],
    hoger: pts.length >= 2 ? <OgRutt pts={pts} /> : null,
    adress: 'svalla.se/rutter',
  })
}
