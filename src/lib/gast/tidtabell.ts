/**
 * Tidtabell via samma Trafiklab-koppling som ösidorna.
 * Om nyckel eller turer saknas sägs det. Inga påhittade avgångar.
 */

import { getIslandNoTransitReason, getIslandTransit } from '@/lib/transit-stops'
import { fetchTripsResult } from '@/lib/trafiklab'
import type { TidtabellSvar } from './typer'

export async function hamtaGastTidtabell(oSlug: string): Promise<TidtabellSvar> {
  const utan = getIslandNoTransitReason(oSlug)
  if (utan) {
    return {
      oSlug,
      oNamn: oSlug,
      destination: null,
      ursprung: null,
      fel: null,
      turer: [],
      saknas: true,
      skal: utan,
    }
  }

  const cfg = getIslandTransit(oSlug)
  if (!cfg) {
    return {
      oSlug,
      oNamn: null,
      destination: null,
      ursprung: null,
      fel: 'unknown_destination',
      turer: [],
      saknas: true,
      skal: 'Svalla har ingen tidtabellskoppling för den ön.',
    }
  }

  if (cfg.stangd) {
    return {
      oSlug,
      oNamn: cfg.destStopName,
      destination: cfg.destStopName,
      ursprung: cfg.originStopName,
      fel: 'stangd',
      turer: [],
      saknas: true,
      skal: cfg.stangd,
    }
  }

  const { trips, fel } = await fetchTripsResult(cfg.originStopId, cfg.destStopId, 4)
  if (fel) {
    return {
      oSlug,
      oNamn: cfg.destStopName,
      destination: cfg.destStopName,
      ursprung: cfg.originStopName,
      fel,
      turer: [],
      saknas: true,
      skal: fel === 'ingen_nyckel'
        ? 'Tidtabellsnyckeln saknas, så båttider kan inte hämtas.'
        : fel === 'kvot'
          ? 'Trafiklabs kvot för tidtabellen är slut, så båttider kan inte hämtas just nu.'
          : 'Tidtabellen kunde inte hämtas just nu.',
    }
  }

  return {
    oSlug,
    oNamn: cfg.destStopName,
    destination: cfg.destStopName,
    ursprung: cfg.originStopName,
    fel: null,
    turer: trips.map(t => ({
      avgang: t.startTime,
      ankomst: t.endTime || null,
      linje: t.legs.find(l => !l.isWalk)?.line ?? null,
    })).filter(t => t.avgang),
    saknas: false,
    skal: null,
  }
}

export function gissaOSlugFranText(text: string, kand: string[]): string | null {
  const lower = text.toLowerCase()
  const traff = kand
    .filter(s => lower.includes(s.replace(/-/g, ' ')) || lower.includes(s))
    .sort((a, b) => b.length - a.length)[0]
  return traff ?? null
}
