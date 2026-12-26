/**
 * Nattjobb för datumbyten (2026-12-26).
 *
 * Guidesidorna är statiska. Meningar skrivna med fran() (src/lib/datumbyte.ts)
 * byter till dåtid på bytesdagen, men bara när sidan byggs om. Jobbet körs
 * 23.05 UTC (00.05 svensk vintertid, 01.05 sommartid) och bygger om just de
 * sidor i DATUMBYTEN som har bytesdag i dag eller i går, inget annat.
 *
 * Kräver CRON_SECRET (src/lib/cronAuth.ts). Jobbet ändrar ingen data, det
 * ritar bara om sidor.
 */
import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { cronBehorig } from '@/lib/cronAuth'
import { sidorAttForny, svenskDag } from '@/lib/datumbyte'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Inte konfigurerad' }, { status: 503 })
  }
  if (!cronBehorig(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const nu = new Date()
  const sidor = sidorAttForny(nu)
  for (const sokvag of sidor) revalidatePath(sokvag)
  return NextResponse.json({ ok: true, dag: svenskDag(nu), fornyade: sidor })
}
