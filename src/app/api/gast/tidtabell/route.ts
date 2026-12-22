import { NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/rateLimit'
import { klientIp } from '@/lib/klientIp'
import { hamtaGastTidtabell } from '@/lib/gast/tidtabell'
import { lasOSlug } from '@/lib/gast/validera'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: Request) {
  if (!(await checkRateLimit(`gast-tidtabell:${klientIp(req)}`, 30, 60_000))) {
    return NextResponse.json({ error: 'För många anrop' }, { status: 429 })
  }

  const o = lasOSlug(new URL(req.url).searchParams.get('o'))
  if (!o) return NextResponse.json({ error: 'Ogiltig ö' }, { status: 400 })

  const tidtabell = await hamtaGastTidtabell(o)
  return NextResponse.json(tidtabell, { headers: { 'Cache-Control': 'no-store' } })
}
