// Webbläsarens väglag till Open-Meteo (aktuellt väder för en eller flera
// punkter). Finns för att API-nyckeln aldrig ska nå webbläsaren, se
// src/lib/openMeteo.ts.
//
// Bara ett fast urval fält går att hämta, och bara för punkter i Norden, så
// att ingen annan kan använda vår kvot till något annat. Svaret cachas i
// Vercels CDN i 10 minuter per punktlista, samma tid som klientens cache.

import { NextRequest, NextResponse } from 'next/server'
import { openMeteoUrl } from '@/lib/openMeteo'
import { checkRateLimit } from '@/lib/rateLimit'

const FALT = 'temperature_2m,wind_speed_10m,wind_direction_10m,weather_code,is_day'
const MAX_PUNKTER = 60

function tal(lista: string | null, min: number, max: number): number[] | null {
  if (!lista) return null
  const delar = lista.split(',')
  if (delar.length === 0 || delar.length > MAX_PUNKTER) return null
  const ut: number[] = []
  for (const d of delar) {
    const n = Number(d)
    if (!Number.isFinite(n) || n < min || n > max) return null
    ut.push(n)
  }
  return ut
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const lats = tal(sp.get('latitude'), 54, 72)
  const lngs = tal(sp.get('longitude'), 4, 32)
  if (!lats || !lngs || lats.length !== lngs.length) {
    return NextResponse.json({ error: 'Ogiltiga koordinater' }, { status: 400 })
  }

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'okand'
  if (!(await checkRateLimit(`vader:${ip}`, 120, 60_000))) {
    return NextResponse.json({ error: 'För många anrop' }, { status: 429 })
  }

  const query = new URLSearchParams({
    latitude: lats.map(n => n.toFixed(3)).join(','),
    longitude: lngs.map(n => n.toFixed(3)).join(','),
    current: FALT,
    wind_speed_unit: 'ms',
    timezone: 'Europe/Stockholm',
  })

  try {
    const res = await fetch(openMeteoUrl('forecast', query), {
      // Bara next.revalidate, ingen egen signal: de två tillsammans tar
      // fetchen ur Nexts cache (se src/lib/weatherServer.ts, 2026-08-05).
      next: { revalidate: 600 },
    })
    if (!res.ok) {
      return NextResponse.json({ error: `Open-Meteo ${res.status}` }, { status: 502 })
    }
    const data = await res.json()
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=600' },
    })
  } catch {
    return NextResponse.json({ error: 'Open-Meteo svarade inte' }, { status: 504 })
  }
}
