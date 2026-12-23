export const dynamic = 'force-dynamic'

import { getAdminClient } from '@/lib/supabase-admin'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { hamtaAllaSidor } from '@/lib/hamtaAllaSidor'
import { platsTyp } from '@/lib/farjelista-sok'
import { oppettidKort, type OppettidKort } from '@/lib/oppettidKort'
import { datumIStockholm } from '@/lib/thorkel/fakta'


const tiderFor = (k: OppettidKort | null) => k ? { tider: k.text.slice(0, 160), ...(k.stangt ? { stangt: true } : {}) } : {}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') ?? 'poi'

  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cs: { name: string; value: string; options?: object }[]) =>
          cs.forEach(({ name, value, options }) => cookieStore.set(name, value, options ?? {})),
      },
    },
  )

  // Auth krävs BARA för heatmapen. Den bygger på användarnas GPS-spår och är
  // känslig data. `poi` och `routes` returnerar samma publika platsdata som
  // redan visas på /upptack/*-sidorna — där finns inget att skydda, och
  // auth-kravet hindrade dessutom all delad cachning (se nedan).
  //
  // PRESTANDA (2026-08-02): `auth.getUser()` är ett nätverksanrop mot Supabase.
  // Att hoppa över det för poi/routes tar bort ett helt led från svarstiden.
  if (type === 'heat') {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (type === 'heat') {
    const minLat = parseFloat(searchParams.get('min_lat') ?? '55')
    const minLng = parseFloat(searchParams.get('min_lng') ?? '14')
    const maxLat = parseFloat(searchParams.get('max_lat') ?? '60')
    const maxLng = parseFloat(searchParams.get('max_lng') ?? '20')
    const zoom   = parseInt(searchParams.get('zoom') ?? '10', 10)

    const admin = getAdminClient()
    const { data, error } = await admin.rpc('gps_heat', {
      min_lat: minLat,
      min_lng: minLng,
      max_lat: maxLat,
      max_lng: maxLng,
      zoom,
    })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'private, s-maxage=3600, stale-while-revalidate=300' },
    })
  }

  // Sökrutan på startsidan: bara namn, så att svaret är litet. Hämtas först när någon börjar skriva.
  if (type === 'namn') {
    const { data, error } = await hamtaAllaSidor((fran, till) => supabase
      .from('restaurants').select('id, name, slug, island, type').order('id').range(fran, till))
    if (error) return NextResponse.json({ error: 'Kunde inte hämta platserna' }, { status: 500 })
    const rader = (data as { id: string; name: string; slug: string | null; island: string | null; type: string | null }[] | null ?? [])
      .map(r => ({ namn: r.name, slug: r.slug || r.id, o: r.island ?? '', typ: platsTyp(r.type) }))
    return NextResponse.json(rader, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800' } })
  }

  if (type === 'poi') {
    // Sida för sida: Supabase ger högst 1000 rader per anrop (se hamtaAllaSidor).
    const { data, error } = await hamtaAllaSidor((fran, till) => supabase
      .from('restaurants')
      .select('id, name, latitude, longitude, type, categories, description, image_url, slug, island, archipelago_region, google_photo_refs, endast_medlemmar, opening_hours, verified_at')
      .not('latitude', 'is', null)
      .not('longitude', 'is', null)
      .order('id')
      .range(fran, till))

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Projicera image_url: platsens egen bild först, Google-foto (via proxyn)
    // bara när egen bild saknas. Då slipper UpptackExplorer ha någon
    // special-logik — den använder bara image_url. Thumbnail-storlek (w=400).
    //
    // Ändrat 2026-10-02 (revision): tidigare vann Google-fotot alltid. Sedan
    // augusti svarar Google 403 på fotoanropen, och 519 av 563 kort visade då en
    // ikon trots att platsen hade en egen bild. Egna bilder kostar dessutom inga
    // Google-anrop (bara Vercels bildoptimering, cachad 31 dagar), och
    // proxy-URL:erna (base64 av Googles referens, ~660 tecken st) var 57 % av
    // svaret: 326 kB → 83 kB gzip, mätt på svaret 2026-10-02.
    type RawRow = {
      id: string; name: string; latitude: number; longitude: number;
      type: string | null; categories: string[] | null; description: string | null;
      image_url: string | null; slug: string | null; island: string | null;
      archipelago_region: string | null;
      google_photo_refs: { reference: string }[] | null;
      endast_medlemmar: boolean | null;
      opening_hours: string | null; verified_at: string | null;
    }
    const manad = datumIStockholm(new Date()).manad
    const projected = (data as RawRow[] | null ?? []).map((r) => {
      let imageUrl = r.image_url
      const ref = r.google_photo_refs?.[0]?.reference
      if (!imageUrl && ref) {
        const encoded = Buffer.from(ref, 'utf-8').toString('base64url')
        imageUrl = `/api/places/photo/${encoded}?w=400`
      }
      // Skicka inte med tunga google_photo_refs i list-svaret (kan vara ~3KB per plats × 288 = 1MB)
      return {
        id: r.id, name: r.name, latitude: r.latitude, longitude: r.longitude,
        type: r.type, categories: r.categories,
        // Beskrivningen klipps till två rader med CSS i UpptackExplorer, så
        // allt över ~300 tecken syns aldrig. Den var den
        // enskilt tyngsta posten i svaret (699 platser × full text).
        // Sökningen matchar fortfarande mot den korta texten.
        description: r.description ? r.description.slice(0, 300) : null,
        image_url: imageUrl, slug: r.slug, island: r.island,
        archipelago_region: r.archipelago_region,
        // Skickas bara när den är sann — håller listsvaret litet.
        ...(r.endast_medlemmar ? { endast_medlemmar: true } : {}),
        // 2026-12-23: bara kontrollerade öppettider, samma regel som platssidan.
        ...tiderFor(r.verified_at ? oppettidKort(r.opening_hours, manad) : null),
      }
    })

    // POI-listan uppdateras bara via /admin → aggressiv cache är säker.
    //
    // BUGG (hittad 2026-08-02): headern var tidigare
    // `private, s-maxage=3600, stale-while-revalidate=86400`. `private`
    // förbjuder delade cachar, vilket gör både s-maxage och SWR verkningslösa —
    // Vercel svarade `x-vercel-cache: MISS` på VARJE anrop och hela listan
    // (587 kB) byggdes om från databasen för varje besökare på kartan.
    // Kommentaren påstod "aggressiv cache är säker" medan koden gjorde tvärtom.
    //
    // max-age=60 (revision 2026-10-02, P1-3): /upptack preloadar det här svaret
    // från HTML:en. Med max-age=0 räknar webbläsaren det förladdade svaret som
    // gammalt och hämtar om det när fetch() körs – två nedladdningar i stället
    // för en (provat i Chromium 2026-10-03: max-age=0 → 2 anrop, max-age=60 → 1).
    // Listan ändras bara via /admin och ligger ändå en timme i CDN:en.
    return NextResponse.json(projected, {
      headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' },
    })
  }

  if (type === 'routes') {
    const { data, error } = await supabase
      .from('routes')
      .select('id, name, description, distance, difficulty, waypoints')
      .order('distance', { ascending: false })
      .limit(20)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    // Samma sak här: `private` gjorde s-maxage verkningslös. Se kommentaren ovan.
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=60' },
    })
  }

  return NextResponse.json({ error: 'Okänd typ' }, { status: 400 })
}
