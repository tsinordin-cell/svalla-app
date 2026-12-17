import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { kollektivaMal } from '@/lib/kollektivaMal'
import { getIslandTransit } from '@/lib/transit-stops'
import { fetchBatarTill, fetchLastTripOfDay, fetchTripsResult, type TripSummary } from '@/lib/trafiklab'

/**
 * Granskning av Färja och buss (2026-12-17, Tom: "se över samtliga rutter").
 * Frågar Trafiklab för varje mål i Planera samma sak som resesidan gör och skriver
 * ut svaret som text, så att varje ö kan jämföras med operatörens tabell.
 * ?datum=YYYY-MM-DD&fran=0&antal=6[&hem=1]. Få öar per sida för att hålla nere
 * anropen mot Trafiklab. Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = { title: 'Granskning: Färja och buss', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Söktiden till ResRobot är ingen visad tid: dagens första båtar ska med, uppmätt mot ResRobot 2026-12-17.
const SOKTID = '05:00'

const resa = (t: TripSummary) =>
  `${t.startDate} ${t.startTime}–${t.endTime} [${t.legs.map(l => `${l.line ?? l.category} ${l.fromName} ${l.fromTime}→${l.toName} ${l.toTime}`).join(' | ')}]`

export default async function Page({ searchParams }: { searchParams: Promise<{ datum?: string; fran?: string; antal?: string; hem?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  const datum = /^\d{4}-\d{2}-\d{2}$/.test(sp.datum ?? '') ? sp.datum! : null
  if (!datum) return <pre>ange ?datum=YYYY-MM-DD</pre>
  const fran = Math.max(0, Number(sp.fran ?? 0) || 0)
  const antal = Math.min(10, Math.max(1, Number(sp.antal ?? 6) || 6))
  const alla = kollektivaMal()
  const urval = alla.slice(fran, fran + antal)
  const rader: string[] = [`${datum} öar ${fran}–${fran + urval.length - 1} av ${alla.length}`]
  for (const m of urval) {
    const cfg = getIslandTransit(m.slug)
    if (!cfg) { rader.push(`${m.slug}: ingen konfiguration`); continue }
    if (cfg.stangd) { rader.push(`${m.slug}: STÄNGD (${cfg.stangd.slice(0, 80)})`); continue }
    const [r, batar, hem] = await Promise.all([
      fetchTripsResult(cfg.originStopId, cfg.destStopId, 6, { date: datum, time: SOKTID }),
      fetchBatarTill(cfg.destStopId, datum),
      sp.hem ? fetchLastTripOfDay(cfg.destStopId, cfg.originStopId, datum, 'start') : Promise.resolve(undefined),
    ])
    const dagens = r.trips.filter(t => t.startDate === datum)
    rader.push(`## ${m.slug} (${m.namn}) ${cfg.originStopName} ${cfg.originStopId} → ${cfg.destStopName} ${cfg.destStopId}`)
    rader.push(`resor: ${dagens.length}${r.fel ? ` FEL ${r.fel} ${r.errorCode ?? ''}` : ''}${r.trips.length !== dagens.length ? ` (andra dagar ${r.trips.length - dagens.length})` : ''}`)
    for (const t of dagens) rader.push(`  ${resa(t)}`)
    rader.push(`båtar vid ön: ${batar.length} ${batar.map(b => `${b.line ?? '?'} ${b.fromName ?? '?'}(${b.fromId ?? '?'}) ${b.fromTime ?? '?'}→${b.toTime}`).join('; ')}`)
    if (hem !== undefined) rader.push(`sista båten hem: ${hem ? resa(hem) : 'ingen'}`)
    if (dagens.length === 0 && batar.length > 0) {
      const bryggor = [...new Map(batar.filter(b => b.fromId).map(b => [b.fromId!, b.fromName ?? ''])).entries()].slice(0, 2)
      for (const [id, namn] of bryggor) {
        const [dit, harifran] = await Promise.all([
          fetchTripsResult(cfg.originStopId, id, 3, { date: datum, time: SOKTID }),
          fetchTripsResult(id, cfg.destStopId, 6, { date: datum, time: SOKTID }),
        ])
        rader.push(`  start→${namn}(${id}): ${dit.trips.filter(t => t.startDate === datum).map(resa).join(' ; ') || 'ingen'}`)
        rader.push(`  ${namn}→ön: ${harifran.trips.filter(t => t.startDate === datum).map(t => `${t.startTime}–${t.endTime}`).join(', ') || 'ingen'}`)
      }
    }
  }
  return <pre style={{ whiteSpace: 'pre-wrap', fontSize: 11, padding: 12 }}>{rader.join('\n')}</pre>
}
