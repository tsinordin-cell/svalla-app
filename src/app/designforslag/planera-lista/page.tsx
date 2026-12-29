import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createServerSupabaseClient as createClient } from '@/lib/supabase-server'
import WeatherPillServer from '@/components/WeatherPillServer'
import { ISLAND_COORDS } from '@/lib/islandCoords'
import PlaneraVy from '@/app/planera/PlaneraVy'
import { tillRuttKort, type PlannedRoute, type RuttRad } from '@/app/planera/ruttkort'
import { hamtaFardigaTurer } from '@/app/planera/fardigaTurer'
import { kollektivaMal } from '@/lib/kollektivaMal'

/**
 * Förhandsvisning av /planera med två riktiga sparade rutter (2026-12-10,
 * Tom: "Bygg förhandsvisning"). Samma vy och samma uträkningar som sidan,
 * men korten visas utan inloggning, så att de kan granskas och fotas.
 * Rutterna är de två i Toms skärmdump. Båda har sjövägen sparad med
 * kvaliteten grid (läst i databasen 2026-12-10), och den sätts här eftersom
 * planerad_rutt inte lämnar ut kvaliteten.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: Planera',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

const RUTTER = [
  '0306a769-acdf-4f3a-b9e5-b1a6758a60fd', // Frihamnen → Saltsjöbaden
  '1dc7a27b-eb90-47b2-869e-ac559b1ce34f', // Strömkajen → Rindö
]

const VADERORT = ISLAND_COORDS.find(o => o.slug === 'vaxholm') ?? { name: 'Vaxholm', lat: 59.4022, lng: 18.3520 }

export default async function Page({ searchParams }: { searchParams: Promise<{ batt?: string; fore?: string; vy?: string; tema?: string; satt?: string; utan?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  // ?batt=motor eller ?batt=kajak visar restiden för den båttypen; utan, segelbåt.
  // ?fore=1 visar sidan som den var före 2026-12-15, med toppraden (för före-bilder).
  // ?vy=tom visar en inloggad utan rutter, ?vy=ute en utloggad besökare (2026-12-15).
  // ?tema=mork eller ?tema=ljus byter tema i den här webbläsaren (bara förhandsversioner),
  // så att mörkt läge kan granskas utan inloggning.
  // ?satt=farja öppnar sidan med Färja och buss valt (2026-12-17). ?utan=farja visar
  // sidan utan växeln, som den var före, för före-bilder.
  const { batt: b, fore, vy, tema, satt, utan } = await searchParams
  const batt = b === 'motor' ? 'motor' : b === 'kajak' ? 'kajak' : 'segel'
  const supabase = await createClient()
  const kort: PlannedRoute[] = []
  for (const id of RUTTER) {
    const { data } = await supabase.rpc('planerad_rutt', { p_id: id }).maybeSingle()
    if (data) kort.push(tillRuttKort({ ...(data as RuttRad), cached_quality: 'grid' }))
  }
  const visaKort = vy === 'tom' || vy === 'ute' ? [] : kort
  const turer = visaKort.length === 0 ? await hamtaFardigaTurer() : []
  const temaSkript = tema === 'mork' || tema === 'ljus'
    ? `try{localStorage.setItem('svalla-theme','${tema === 'mork' ? 'dark' : 'light'}');document.documentElement.setAttribute('data-theme','${tema === 'mork' ? 'dark' : 'light'}')}catch(e){}`
    : null
  return (
    <>
    {temaSkript && <script dangerouslySetInnerHTML={{ __html: temaSkript }} />}
    <PlaneraVy
      inloggad={vy !== 'ute'}
      medTopprad={fore === '1'}
      myRoutes={visaKort}
      turer={turer}
      batt={batt}
      kollektivaMal={fore === '1' || utan === 'farja' ? [] : kollektivaMal().map(m => ({ slug: m.slug, namn: m.namn, region: m.region, avgangshamn: m.avgangshamn, destStopId: m.destStopId, originStopId: m.originStopId }))}
      satt={satt === 'farja' ? 'farja' : 'bat'}
      vader={<WeatherPillServer lat={VADERORT.lat} lng={VADERORT.lng} plats={VADERORT.name} variant="rad" />}
    />
    </>
  )
}
