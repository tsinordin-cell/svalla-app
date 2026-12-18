/**
 * Verktyget hamta_o: allt Svalla vet om en ö, hämtat ur samma data som ösidan visar.
 *
 * Varför (2026-12-12): Thorkel fick bara öns namn, region och tagline i
 * systemprompten. Frågade någon om bad på Hönö eller båten till Käringön hade
 * han inget att svara ur, så han gissade (Viviks badplats ligger på Fotö,
 * "30 min från Lysekil" när båten går från Tuvesvik på 35–45 min). Ösidans data
 * har svaren. Det här verktyget ger honom den, plus platserna ur platsdatabasen
 * med beskrivning, öppettider och länk.
 */
import { ALL_ISLANDS, type Island, type IslandBeach } from '@/app/o/island-data'
import { platserForO } from '@/lib/islandPlaces'
import { platsUrl } from '@/lib/thorkel-platser'

export const HAMTA_O_VERKTYG = {
  name: 'hamta_o',
  description:
    'Hämtar allt Svalla vet om en ö: beskrivning, fakta, hur man tar sig dit, krogar, boende, bad och platser ur ' +
    'platsdatabasen med beskrivning, öppettider och länkar. Anropa när användaren frågar om en namngiven ö som står i ' +
    'öllistan, innan du svarar. Svara sedan bara ur resultatet.',
  input_schema: {
    type: 'object' as const,
    properties: {
      slug: { type: 'string', description: 'Öns slug ur öllistan, t.ex. "hono", "marstrand", "karingon", "sandhamn".' },
    },
    required: ['slug'],
  },
}

/** En rad ur restaurants som verktyget behöver. */
export type OPlatsRad = {
  id: string
  slug: string | null
  name: string | null
  type: string | null
  description: string | null
  island: string | null
  latitude: number | null
  longitude: number | null
  opening_hours: string | null
  booking_url: string | null
}

const TYPNAMN: Record<string, string> = {
  restaurant: 'krog', cafe: 'kafé', bar: 'bar', sauna: 'bastu', hotel: 'boende', hostel: 'vandrarhem',
  cabin: 'stugor', camping: 'camping', beach: 'badplats', harbor: 'gästhamn', pier: 'brygga', attraction: 'sevärdhet',
  shop: 'butik', fuel: 'bränsle', fuel_station: 'bränsle', nature: 'natur', nature_harbor: 'naturhamn',
  anchorage: 'ankringsplats', marina: 'marina', pumpout: 'septitömning', service: 'service',
}

const PLATSTYPER = Object.keys(TYPNAMN)

function kort(text: string | null | undefined, max: number): string | null {
  const ren = (text ?? '').replace(/\s+/g, ' ').trim()
  if (!ren) return null
  return ren.length > max ? `${ren.slice(0, max - 1).trimEnd()}…` : ren
}

export function hittaO(slug: string): Island | null {
  const s = slug.trim().toLowerCase()
  return ALL_ISLANDS.find(i => i.slug.toLowerCase() === s) ?? null
}

/** Bygger verktygets svar. Ren funktion: ön och alla synliga platser skickas in. */
export function byggOFakta(o: Island, allaPlatser: readonly OPlatsRad[]) {
  const sida = `https://svalla.se/o/${o.slug}`
  const efterSlug = new Map(allaPlatser.filter(p => p.slug).map(p => [p.slug!, p]))
  const platser = platserForO(
    allaPlatser.map(p => ({
      slug: p.slug, name: p.name, type: p.type, description: p.description,
      island: p.island, latitude: p.latitude, longitude: p.longitude,
    })),
    o, PLATSTYPER, { extraKm: 0, limit: 40 },
  )
    .filter(p => p.onIsland)
    .map(p => {
      const rad = efterSlug.get(p.slug)
      return {
        namn: p.name,
        typ: TYPNAMN[p.type] ?? p.type,
        lank: rad ? platsUrl(rad.id) : null,
        beskrivning: kort(p.description, 320),
        oppettider: kort(rad?.opening_hours, 200) ?? 'saknas i Svallas data',
        bokning: rad?.booking_url?.trim() || null,
      }
    })

  const bad = (o.activity_meta?.bad?.beaches ?? []).map((b: string | IslandBeach) =>
    typeof b === 'string'
      ? { namn: b }
      : { namn: b.name, typ: b.type, beskrivning: kort(b.desc, 260), vagbeskrivning: kort(b.directions, 200) })

  return {
    namn: o.name,
    region: o.regionLabel ?? null,
    slag: o.slag ?? 'ö',
    sida,
    sida_komma_dit: `${sida}/komma-dit`,
    sida_bad: `${sida}/bad`,
    sida_boende: `${sida}/boende`,
    sida_restauranger: `${sida}/restauranger`,
    beskrivning: kort(o.description.join(' '), 2500),
    fakta: o.facts,
    ta_sig_dit: o.getting_there.map(t => ({ satt: t.method, fran: t.from ?? null, tid: t.time ?? null, beskrivning: kort(t.desc, 300) })),
    ta_sig_dit_sammanfattning: o.transport_meta
      ? {
          operator: o.transport_meta.operator,
          linje: o.transport_meta.line ?? null,
          turtathet: o.transport_meta.frequency,
          narmaste_hamn: o.transport_meta.nearest_hub,
          minuter_fran_narmaste_hamn: o.transport_meta.from_nearest_hub_min,
        }
      : null,
    sasong: o.seasonal ? { oppet: o.seasonal.open, hogsasong: o.seasonal.peak, varning: o.seasonal.warning ?? null } : null,
    krogar_pa_osidan: o.restaurants.map(r => ({
      namn: r.name, typ: r.type, beskrivning: kort(r.desc, 260),
      sasong: r.open_season ?? null, oppettider: r.open_hours ?? null, bokning: r.bookingUrl ?? null,
    })),
    boende_pa_osidan: o.accommodation.map(a => ({ namn: a.name, typ: a.type, beskrivning: kort(a.desc, 220), bokning: a.bookingUrl ?? null })),
    bad_pa_osidan: bad,
    bad_upplysning: o.activity_meta?.bad?.note ?? null,
    platser_pa_on: platser,
    instruktion:
      'Svara bara ur det här. Öppettider och säsong ordagrant, och jämför med dagens datum. ' +
      'Saknas något (tider, linje, öppettider): säg att du inte har uppgiften och länka rätt sida ovan. ' +
      'Länka platser med fältet lank.',
  }
}

export type OFakta = ReturnType<typeof byggOFakta>
