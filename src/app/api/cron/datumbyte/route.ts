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
 *
 * Varje körning skriver en rad i Vercels logg (scope "datumbyte"), även när
 * anropet nekas eller nyckeln saknas, så att en tom logg aldrig behöver tolkas.
 * Raden innehåller dag, antal och vilka sidor, aldrig någon nyckel.
 */
import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { cronBehorig } from '@/lib/cronAuth'
import { logger } from '@/lib/logger'
import { sidorAttForny, svenskDag } from '@/lib/datumbyte'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const nu = new Date()
  const dag = svenskDag(nu)
  if (!process.env.CRON_SECRET) {
    logger.error('datumbyte', 'CRON_SECRET saknas, inga sidor byggdes om', { dag, antal: 0, sidor: [] })
    return NextResponse.json({ error: 'Inte konfigurerad' }, { status: 503 })
  }
  if (!cronBehorig(req)) {
    logger.warn('datumbyte', 'Nekad: fel eller saknad nyckel, inga sidor byggdes om', { dag, antal: 0, sidor: [] })
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const sidor = sidorAttForny(nu)
  for (const sokvag of sidor) revalidatePath(sokvag)
  logger.info('datumbyte', 'Körd', { dag, antal: sidor.length, sidor })
  return NextResponse.json({ ok: true, dag, fornyade: sidor })
}
