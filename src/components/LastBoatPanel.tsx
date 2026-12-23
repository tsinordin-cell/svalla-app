'use client'
/**
 * LastBoatPanel — "Sista båten tillbaka idag"-card på ösidor.
 *
 * Visar dagens sista avgång från ön till fastlandet, med live nedräkning.
 * Glödande gul varning när < 90 min återstår, röd när < 30 min. Hjälper
 * dagsbesökare att veta när de senast måste lämna ön för att inte fastna.
 *
 * Hämtas från /api/transit/last-departure?dest=<slug>. Pollar var 60 sek
 * för att fånga inställda turer eller försenade båtar.
 *
 * Doldt:
 *  - Om ön inte har transit-config (return null)
 *  - Om det är efter att sista båten redan gått (server returnerar null)
 *  - Om det är efter midnatt (visar dagens datum imorgon)
 */
import { useEffect, useState } from 'react'
import { getIslandTransit, getReseplanerare } from '@/lib/transit-stops'
import { tidtabellFelText } from '@/lib/resrobotFel'
import Icon from '@/components/Icon'

interface TripLeg {
  category: string
  operator: string | null
  line: string | null
  fromName: string
  fromTime: string
  toName: string
  toTime: string
  isWalk: boolean
  rtFromTime?: string
  rtToTime?: string
  delayMin?: number
  cancelled?: boolean
}

interface TripSummary {
  durationMin: number
  startTime: string
  startDate: string
  endTime: string
  changes: number
  legs: TripLeg[]
  cancelled?: boolean
  hasDelay?: boolean
  maxDelayMin?: number
}

interface ApiResponse {
  slug: string
  originName: string
  destName: string
  /** P0 2026-10-29: turer som måste beställas i förväg (transit-stops.ts). */
  bestallning?: string | null
  /** P0 2026-11-02: brygga utan fast avgångstid (transit-stops.ts). */
  tidsObs?: string | null
  outbound: TripSummary | null
  return: TripSummary | null
  checkedAt: string
  error?: string
  fel?: string | null
}

interface Props {
  islandSlug: string
  islandName: string
}

export default function LastBoatPanel({ islandSlug, islandName }: Props) {
  const [data, setData] = useState<ApiResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  // Hämta data var 60 sek
  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const res = await fetch(`/api/transit/last-departure?dest=${encodeURIComponent(islandSlug)}`)
        if (!res.ok) throw new Error('http')
        const json = (await res.json()) as ApiResponse
        if (cancelled) return
        setData(json)
        setError(false)
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    // En flik i bakgrunden hämtar inget (kvoten 2026-12-23), men direkt när den visas igen.
    const id = setInterval(() => { if (!document.hidden) load() }, 60_000)
    const vidVisning = () => { if (!document.hidden) load() }
    document.addEventListener('visibilitychange', vidVisning)
    return () => {
      cancelled = true
      clearInterval(id)
      document.removeEventListener('visibilitychange', vidVisning)
    }
  }, [islandSlug])

  // Live nedräkning — uppdatera klockan var 30 sek
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  // P0 24 (2026-11-17, Kontrollanten): avstängd brygga (stangd i transit-stops.ts) visas
  // inte som om båtar gick därifrån.
  const stangd = getIslandTransit(islandSlug)?.stangd ?? null
  if (stangd) {
    return (
      <section aria-labelledby="last-boat-title" style={{
        background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)', borderRadius: 16,
        padding: '20px 22px', marginBottom: 28, color: '#fff',
      }}>
        <h2 id="last-boat-title" style={{ fontSize: 15, fontWeight: 700, margin: '0 0 8px' }}>
          Sista båten från {islandName}
        </h2>
        <p role="note" style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.5, margin: 0 }}>
          {stangd}
        </p>
      </section>
    )
  }

  // Dölj om okänd destination eller om vi laddar för första gången
  if (loading) return null
  if (error) return null
  if (!data || data.error === 'unknown_destination') return null
  // Kvot eller annat hämtfel: visa att vi inte vet, så rutan inte ser ut som
  // att sista båten redan har gått (2026-12-23).
  if (data.fel) {
    const reseplanerare = getReseplanerare(islandSlug)
    return (
      <section aria-labelledby="last-boat-title" style={{
        background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)', borderRadius: 16,
        padding: '20px 22px', marginBottom: 28, color: '#fff',
      }}>
        <h2 id="last-boat-title" style={{ fontSize: 15, fontWeight: 700, margin: '0 0 8px' }}>
          Sista båten från {islandName}
        </h2>
        <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', margin: 0, lineHeight: 1.5 }}>
          {tidtabellFelText(data.fel)}{' '}
          <a href={reseplanerare.url} target="_blank" rel="noopener noreferrer"
             style={{ color: '#ffd28a', textDecoration: 'underline' }}>
            {reseplanerare.namn}
          </a>
        </p>
      </section>
    )
  }
  // Hemresan kan saknas, eller sakna ben. .length på benen kastar annars.
  if (!data.return || !Array.isArray(data.return.legs) || data.return.legs.length === 0) return null

  const lastTrip = data.return
  const effectiveStartTime = lastTrip.legs[0]?.rtFromTime || lastTrip.startTime

  // Beräkna minuter kvar tills avgång (i Europe/Stockholm-tid)
  const minutesUntil = minutesUntilTime(effectiveStartTime, now)
  // Om båten redan gått (negativt) → dölj panel
  if (minutesUntil !== null && minutesUntil < 0) return null

  const isUrgent = minutesUntil !== null && minutesUntil <= 30
  const isWarning = minutesUntil !== null && minutesUntil <= 90 && !isUrgent
  const isCancelled = lastTrip.cancelled === true

  // Färgschema baserat på brådska
  const gradient = isCancelled
    ? 'linear-gradient(135deg, #7f1d1d 0%, #b91c1c 100%)'
    : isUrgent
    ? 'linear-gradient(135deg, #7c2d12 0%, #c2410c 100%)'
    : isWarning
    ? 'linear-gradient(135deg, #78350f 0%, #b45309 100%)'
    : 'linear-gradient(135deg, #1e293b 0%, #334155 100%)'

  const glowColor = isCancelled
    ? 'rgba(239, 68, 68, 0.45)'
    : isUrgent
    ? 'rgba(251, 113, 36, 0.45)'
    : isWarning
    ? 'rgba(245, 158, 11, 0.35)'
    : 'rgba(13, 36, 64, 0.18)'

  const accentText = isCancelled ? '#fca5a5' : isUrgent ? '#fdba74' : isWarning ? '#fde68a' : '#fbbf24'
  const dur = formatDuration(lastTrip.durationMin)
  // P0 24 (2026-11-17): se bestallningTabell och getReseplanerare i transit-stops.ts.
  const bestallningTabell = getIslandTransit(islandSlug)?.bestallningTabell ?? null
  const reseplanerare = getReseplanerare(islandSlug)

  return (
    <section
      aria-labelledby="last-boat-title"
      style={{
        background: gradient,
        borderRadius: 16,
        padding: '20px 22px',
        marginBottom: 28,
        color: '#fff',
        boxShadow: `0 4px 22px ${glowColor}`,
        position: 'relative',
        overflow: 'hidden',
        animation: isUrgent ? 'lastBoatPulse 2.8s ease-in-out infinite' : 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
        <h2 id="last-boat-title" style={{
          fontSize: 15, fontWeight: 700, margin: 0, letterSpacing: '-0.2px',
        }}>
          {/* P0 2026-11-02: rubriken namnger bryggan där båten i kortet går, alltså
              första färjebenets avgångshållplats enligt ResRobot. På öar med flera
              bryggor (Styrsö: Bratten och Tången; Grinda: Norra och Södra) går
              sista båten olika tider, och destStopName kan vara en grupp av
              hållplatser eller en busshållplats. */}
          Sista båten från {bryggnamn(lastTrip.legs[0]?.fromName) || data.destName || islandName} idag
        </h2>
        {isCancelled ? (
          <span style={{
            background: 'rgba(239, 68, 68, 0.30)',
            color: '#fca5a5',
            fontSize: 9.5, fontWeight: 800, letterSpacing: 0.8,
            padding: '3px 8px', borderRadius: 999,
            border: '1px solid rgba(239, 68, 68, 0.50)',
            textTransform: 'uppercase',
          }}>
            Inställd
          </span>
        ) : (isUrgent || isWarning) && minutesUntil !== null ? (
          <span style={{
            background: `${accentText}22`,
            color: accentText,
            fontSize: 9.5, fontWeight: 800, letterSpacing: 0.8,
            padding: '3px 8px', borderRadius: 999,
            border: `1px solid ${accentText}55`,
            textTransform: 'uppercase',
          }}>
            {minutesUntil <= 0 ? 'Avgår nu' : `${minutesUntil} min kvar`}
          </span>
        ) : null}
      </div>

      <div style={{
        background: 'rgba(0,0,0,0.18)',
        border: '1px solid rgba(255,255,255,0.10)',
        borderRadius: 10,
        padding: '14px 16px',
        display: 'flex', alignItems: 'center', gap: 14,
      }}>
        {/* Tid: stor avgång + ankomst */}
        <div style={{ flexShrink: 0, minWidth: 86 }}>
          <div style={{
            fontSize: 22, fontWeight: 800, lineHeight: 1,
            fontVariantNumeric: 'tabular-nums',
            textDecoration: isCancelled ? 'line-through' : 'none',
            color: isCancelled ? 'rgba(255,255,255,0.55)' : '#fff',
          }}>
            {lastTrip.startTime}
          </div>
          {lastTrip.hasDelay && lastTrip.legs[0]?.rtFromTime && lastTrip.legs[0].rtFromTime !== lastTrip.startTime && (
            <div style={{ fontSize: 11, fontWeight: 700, color: accentText, marginTop: 3, fontVariantNumeric: 'tabular-nums' }}>
              → {lastTrip.legs[0].rtFromTime}
            </div>
          )}
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)', marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
            {/* Sista båten 2026-11-03: hemresan kan sluta med buss eller tåg, så
                ankomsten namnges efter sista benets hållplats, inte reseplanerarens mål. */}
            → {lastTrip.endTime} {bryggnamn(lastTrip.legs[lastTrip.legs.length - 1]?.toName) || data.originName.split(' ').slice(-1)[0]}
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {[...new Set(lastTrip.legs.map(l => l.operator).filter(Boolean))].join(' · ') || 'Kollektivt'}
          </div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)' }}>
            {dur} · {lastTrip.changes === 0 ? 'inga byten' : `${lastTrip.changes} ${lastTrip.changes === 1 ? 'byte' : 'byten'}`}
          </div>
        </div>
      </div>

      {/* P0 24 (2026-11-17, Kontrollanten MÄTT): rutan visade en torsdag 20:50 från Sandhamn,
          som är tur 1612 med anmärkning B i Waxholmsbolagets tabell 16: den går bara om resan
          har beställts i förväg. Utan beställning gick sista båten 17:35 (tur 1630). ResRobot
          säger inte vilka turer som kräver beställning, så på öar med bestallningTabell står
          det direkt under tiden. KÄLLA-raderna står vid värdet i transit-stops.ts. */}
      {bestallningTabell && (
        <p role="note" style={{
          fontSize: 12.5, fontWeight: 700, lineHeight: 1.5,
          margin: '10px 0 0', padding: '8px 10px', borderRadius: 8,
          background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(253,230,138,0.55)',
        }}>
          {/* Faktagranskning fas 3 (2026-11-28, P0, f300a-0266): "går sista båten utan beställning tidigare" stämmer inte
              där alla turer har anmärkning, till exempel Rödlöga 2 november till 12 december.
              KÄLLA: https://kund.printhuset-sthlm.se/wa/h28.pdf — "GÄLLER 1 OKTOBER 2026 – 12 DECEMBER 2026", "28B RÖDLÖGA – SÖDERÖRA – ÖSTERNÄS – FURUSUND", "Går under perioden 2 november - 12" (läst 2026-11-28) */}
          Tiden kan gälla en tur som bara går eller stannar här om resan har beställts i förväg. Är det så, går sista båten utan beställning tidigare den dagen, eller inte alls. Se turens anmärkning i {bestallningTabell}.
        </p>
      )}

      {isCancelled && (
        <p style={{
          fontSize: 12, color: 'rgba(255,255,255,0.85)',
          margin: '12px 0 0', lineHeight: 1.5, fontWeight: 600,
        }}>
          {/* P0 24 (2026-11-17): länken gick till SL även på Västtrafiks öar. */}
          <Icon name="warning" size={14} aria-hidden style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
          Sista avgången är inställd: kolla{' '}
          <a href={reseplanerare.url} target="_blank" rel="noopener noreferrer"
             style={{ color: '#fde68a', textDecoration: 'underline' }}>
            {reseplanerare.namn}
          </a> för alternativ.
        </p>
      )}
      {!isCancelled && isUrgent && (
        <p style={{
          fontSize: 12, color: 'rgba(255,255,255,0.92)',
          margin: '12px 0 0', lineHeight: 1.5, fontWeight: 600,
        }}>
          <Icon name="clock" size={14} aria-hidden style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
          Rör på dig, sista båten går snart.
        </p>
      )}

      {data.bestallning && (
        <p role="note" style={{
          fontSize: 12.5, fontWeight: 600, lineHeight: 1.5,
          margin: '12px 0 0', padding: '8px 10px', borderRadius: 8,
          background: 'rgba(0,0,0,0.22)', border: '1px solid rgba(255,255,255,0.18)',
        }}>
          {data.bestallning}
        </p>
      )}
      {data.tidsObs && (
        <p role="note" style={{
          fontSize: 12.5, fontWeight: 600, lineHeight: 1.5,
          margin: '12px 0 0', padding: '8px 10px', borderRadius: 8,
          background: 'rgba(0,0,0,0.22)', border: '1px solid rgba(255,255,255,0.18)',
        }}>
          {data.tidsObs}
        </p>
      )}

      {/* Sista båten 2026-11-07 (Kontrollanten, sb-omk2, MÄTT): ResRobot visade en
          lördagstur från Möja som inte finns i Waxholmsbolagets tabell 14 för lördag. */}
      <p style={{ fontSize: 11.5, lineHeight: 1.45, margin: '10px 0 0', opacity: 0.85 }}>
        Tiden kommer från Trafiklabs reseplanerare och kan avvika från operatörens tidtabell. Kontrollera sista turen där innan du åker.
      </p>

      <style>{`
        @keyframes lastBoatPulse {
          0%, 100% { box-shadow: 0 4px 22px ${glowColor}; }
          50% { box-shadow: 0 4px 32px ${glowColor.replace('0.45', '0.65')}; }
        }
      `}</style>
    </section>
  )
}

/**
 * ResRobot-namn som "Styrsö Bratten (Göteborg kn)" → "Styrsö Bratten".
 * normalizeLeg sätter "?" när ResRobot inte ger något namn; det räknas som
 * tomt, så att rubriken faller tillbaka på destStopName eller öns namn.
 */
function bryggnamn(namn: string | undefined): string {
  const n = (namn ?? '').replace(/\s*\([^()]*\bkn\)\s*$/i, '').trim()
  return n === '?' ? '' : n
}

/**
 * Beräknar minuter mellan nu (Europe/Stockholm) och `HH:MM` idag.
 * Returnerar null om input är ogiltig. Negativt om tiden redan passerat.
 */
function minutesUntilTime(hhmm: string, nowMs: number): number | null {
  const m = hhmm.match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return null
  const targetH = parseInt(m[1]!, 10)
  const targetM = parseInt(m[2]!, 10)
  // Hämta nuvarande klockan i Stockholm
  const stockholmNow = new Date(nowMs).toLocaleString('en-GB', {
    timeZone: 'Europe/Stockholm',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const [nowH, nowM] = stockholmNow.split(':').map(s => parseInt(s, 10))
  if ([nowH, nowM].some(n => Number.isNaN(n))) return null
  return (targetH * 60 + targetM) - (nowH! * 60 + nowM!)
}

function formatDuration(min: number): string {
  if (!min || min < 1) return '–'
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}
