import { NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/rateLimit'
import { klientIp } from '@/lib/klientIp'
import { FORVALD_PLATS } from '@/lib/gast/kontext'
import { besvaraFraga } from '@/lib/gast/motor'
import { lasFragaText, lasGpsKalla, lasKoordinat, lasManuellVind, lasPlatsEtikett } from '@/lib/gast/validera'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(req: Request) {
  if (!(await checkRateLimit(`gast-fraga:${klientIp(req)}`, 40, 60_000))) {
    return NextResponse.json({ error: 'För många anrop' }, { status: 429 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Ogiltig JSON' }, { status: 400 })
  }

  const b = body as Record<string, unknown>
  const text = lasFragaText(b.fraga)
  if (!text) return NextResponse.json({ error: 'Ogiltig fråga' }, { status: 400 })

  const koord = lasKoordinat(b.lat ?? FORVALD_PLATS.lat, b.lng ?? FORVALD_PLATS.lng)
  if (!koord) return NextResponse.json({ error: 'Ogiltiga koordinater' }, { status: 400 })

  const svar = await besvaraFraga({
    text,
    lat: koord.lat,
    lng: koord.lng,
    platsEtikett: lasPlatsEtikett(b.etikett, FORVALD_PLATS.namn),
    gpsKalla: lasGpsKalla(b.gps),
    manuellVindGrader: lasManuellVind(b.vind),
  })

  return NextResponse.json(svar, { headers: { 'Cache-Control': 'no-store' } })
}
