// Webbläsarens väg till aktuellt väder för en eller flera punkter.
//
// 2026-12-05: vädret kommer från SMHI (src/lib/smhi.ts), inte Open-Meteo.
// Svaret har samma form som förut (current.temperature_2m osv.), så att
// klienterna inte behövde skrivas om, men current.weather_code är nu SMHI:s
// vädersymbol 1–27. Klienterna frågar med &kalla=smhi, så att CDN-cache med
// Open-Meteos koder från före bytet aldrig når den nya koden.
//
// Bara punkter i Norden. SMHI har ingen fråga för flera punkter åt gången och
// ber användare att inte massladda, så antalet punkter är begränsat och högst
// fyra frågor går samtidigt. Varje punkt cachas 10 minuter på servern, och
// hela svaret i Vercels CDN lika länge. Kartans rutnät (fetchWeatherGrid)
// används inte av någon sida 2026-12-05; de som används frågar om en punkt.

import { NextRequest, NextResponse } from 'next/server'
import { hamtaAktuelltVader } from '@/lib/smhi'
import { checkRateLimit } from '@/lib/rateLimit'

const MAX_PUNKTER = 20
const SAMTIDIGA = 4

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

  const svar: Array<{ current?: Record<string, number> }> = new Array(lats.length)
  let nasta = 0
  async function arbetare() {
    while (nasta < lats!.length) {
      const i = nasta++
      const v = await hamtaAktuelltVader(lats![i]!, lngs![i]!, 600)
      svar[i] = v ? {
        current: {
          temperature_2m: v.tempC,
          wind_speed_10m: v.windMs,
          wind_direction_10m: v.windDir,
          weather_code: v.symbol,
          is_day: v.isDay ? 1 : 0,
        },
      } : {}
    }
  }
  await Promise.all(Array.from({ length: Math.min(SAMTIDIGA, lats.length) }, arbetare))

  if (svar.every(r => !r.current)) {
    return NextResponse.json({ error: 'SMHI svarade inte' }, { status: 502 })
  }
  // En punkt ger ett objekt, flera en lista (samma form som Open-Meteo gav).
  return NextResponse.json(svar.length === 1 ? svar[0] : svar, {
    headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=600' },
  })
}
