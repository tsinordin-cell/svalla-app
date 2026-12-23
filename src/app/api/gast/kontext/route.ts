import { NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/rateLimit'
import { klientIp } from '@/lib/klientIp'
import { FORVALD_PLATS } from '@/lib/gast/kontext'
import { hamtaKontext } from '@/lib/gast/motor'
import { lasGpsKalla, lasKoordinat, lasManuellVind, lasPlatsEtikett } from '@/lib/gast/validera'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: Request) {
  if (!(await checkRateLimit(`gast-kontext:${klientIp(req)}`, 60, 60_000))) {
    return NextResponse.json({ error: 'För många anrop' }, { status: 429 })
  }

  const sp = new URL(req.url).searchParams
  const koord = lasKoordinat(sp.get('lat') ?? FORVALD_PLATS.lat, sp.get('lng') ?? FORVALD_PLATS.lng)
  if (!koord) return NextResponse.json({ error: 'Ogiltiga koordinater' }, { status: 400 })

  const kontext = await hamtaKontext({
    lat: koord.lat,
    lng: koord.lng,
    platsEtikett: lasPlatsEtikett(sp.get('etikett'), FORVALD_PLATS.namn),
    gpsKalla: lasGpsKalla(sp.get('gps')),
    manuellVindGrader: lasManuellVind(sp.get('vind')),
  })

  return NextResponse.json(kontext, { headers: { 'Cache-Control': 'no-store' } })
}
