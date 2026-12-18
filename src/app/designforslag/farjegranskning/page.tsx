import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { kollektivaMal } from '@/lib/kollektivaMal'
import { getIslandTransit } from '@/lib/transit-stops'
import { fetchBatarTill, fetchTripsResult, type TripSummary } from '@/lib/trafiklab'
import { hamtaResa } from '@/lib/kollektivResaServer'

/**
 * Granskning av Färja och buss (2026-12-17, Tom: "se över samtliga rutter").
 * Kör samma uträkning som resesidan (hamtaResa) för varje mål i Planera och skriver
 * ut svaret kort, så att varje ö kan jämföras med operatörens tabell.
 * ?datum=YYYY-MM-DD&fran=0&antal=8[&batar=1]. Få öar per sida för att hålla nere
 * anropen mot Trafiklab. Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = { title: 'Granskning: Färja och buss', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Söktiden till ResRobot är ingen visad tid: eftermiddagens hemresor, uppmätt mot ResRobot 2026-12-17.
const SOKTID_HEM = '14:00'

const kort = (h: string) => h.replace(/\s*\([^)]*\)\s*$/, '').replace(/ brygga$/, '')
const ben = (t: TripSummary) => t.legs.map(l => `${l.line ?? '?'}${/Färja|Båt|ship|boat/i.test(l.category) || l.catCode === '8' ? '(båt)' : ''}`).join('+')

export default async function Page({ searchParams }: { searchParams: Promise<{ datum?: string; fran?: string; antal?: string; batar?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  const datum = /^\d{4}-\d{2}-\d{2}$/.test(sp.datum ?? '') ? sp.datum! : null
  if (!datum) return <pre>ange ?datum=YYYY-MM-DD</pre>
  const fran = Math.max(0, Number(sp.fran ?? 0) || 0)
  const antal = Math.min(12, Math.max(1, Number(sp.antal ?? 8) || 8))
  const alla = kollektivaMal()
  const urval = alla.slice(fran, fran + antal)
  const rader: string[] = [`${datum} mål ${fran}–${fran + urval.length - 1} av ${alla.length}`]
  for (const m of urval) {
    const cfg = getIslandTransit(m.slug)
    if (!cfg) { rader.push(`${fran + alla.indexOf(m) - fran} ${m.slug}: ingen konfiguration`); continue }
    if (cfg.stangd) { rader.push(`${alla.indexOf(m)} ${m.slug}: STÄNGD`); continue }
    const [s, batar] = await Promise.all([
      hamtaResa(m.slug, cfg, datum, null),
      sp.batar ? fetchBatarTill(cfg.destStopId, datum) : Promise.resolve(null),
    ])
    const dagens = s.trips.filter(t => t.startDate === datum).sort((a, b) => a.startTime.localeCompare(b.startTime))
    const dit = dagens.length
      ? `dit ${dagens.length}: ${dagens.map(t => `${t.startTime}→${t.endTime}`).join(' ')} [${ben(dagens[0]!)}]`
      : `dit 0${s.fel ? ` FEL ${s.fel} ${s.felKod ?? ''}` : ''}${s.batarHit.length ? `, båtar ${s.batarHit.length}` : ''}${s.nastaResa ? `, nästa ${s.nastaResa.date} ${s.nastaResa.startTime}` : ''}`
    const hem = s.hem ? `hem ${s.hem.legs[0]?.fromTime} ${kort(s.hem.legs[0]?.fromName ?? '')}→${s.hem.endTime}` : 'hem INGEN'
    rader.push(`${alla.indexOf(m)} ${m.slug} (${kort(cfg.originStopName)}→${kort(cfg.destStopName)}): ${dit} | ${hem}${s.bytesVid ? ` | IHOPSATT vid ${kort(s.bytesVid)}` : ''}`)
    if (!s.hem) {
      const r = await fetchTripsResult(cfg.destStopId, cfg.originStopId, 6, { date: datum, time: SOKTID_HEM })
      rader.push(`   hemrå: ${r.fel ?? ''} ${r.errorCode ?? ''} ${r.trips.map(t => `${t.startDate.slice(5)} ${t.startTime}→${t.endDate?.slice(5) ?? ''} ${t.endTime} [${ben(t)}]`).join(' ; ') || 'inga'}`)
    }
    if (batar) {
      const g = new Map<string, string[]>()
      for (const b of batar) { const k = `${b.line ?? '?'} ${kort(b.fromName ?? '?')}`; g.set(k, [...(g.get(k) ?? []), `${b.fromTime ?? ''}→${b.toTime}`]) }
      rader.push(`   båtar: ${[...g.entries()].map(([k, v]) => `${k}: ${v.join(' ')}`).join(' | ') || 'inga'}`)
    }
  }
  return <pre style={{ whiteSpace: 'pre-wrap', fontSize: 11, padding: 12 }}>{rader.join('\n')}</pre>
}
