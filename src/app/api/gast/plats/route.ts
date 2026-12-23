import { NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/rateLimit'
import { klientIp } from '@/lib/klientIp'
import { FORVALD_PLATS, byggKontext, tomtVader } from '@/lib/gast/kontext'
import { hamtaPlatsKort } from '@/lib/gast/motor'
import { lasIdEllerSlug, lasKoordinat } from '@/lib/gast/validera'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: Request) {
  if (!(await checkRateLimit(`gast-plats:${klientIp(req)}`, 60, 60_000))) {
    return NextResponse.json({ error: 'För många anrop' }, { status: 429 })
  }

  const sp = new URL(req.url).searchParams
  const id = lasIdEllerSlug(sp.get('id'))
  if (!id) return NextResponse.json({ error: 'Ogiltigt platsid' }, { status: 400 })

  const koord = lasKoordinat(
    sp.get('lat') ?? FORVALD_PLATS.lat,
    sp.get('lng') ?? FORVALD_PLATS.lng,
  )
  if (!koord) return NextResponse.json({ error: 'Ogiltiga koordinater' }, { status: 400 })

  const kontext = byggKontext({
    lat: koord.lat,
    lng: koord.lng,
    platsEtikett: FORVALD_PLATS.namn,
    gpsKalla: 'forval',
    vader: tomtVader(),
  })
  const { plats, fel } = await hamtaPlatsKort(id, kontext)
  if (fel) return NextResponse.json({ error: 'Platsdatabasen svarade inte' }, { status: 502 })
  if (!plats) return NextResponse.json({ error: 'Platsen finns inte i Svallas synliga data' }, { status: 404 })
  return NextResponse.json({ plats }, { headers: { 'Cache-Control': 'no-store' } })
}
