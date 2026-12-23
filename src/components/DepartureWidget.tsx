'use client'
/**
 * DepartureWidget — "Hur tar jag mig hit"-card på ösidor.
 *
 * Hämtar via /api/transit/departures?dest=<slug> och visar nästa 3 resor
 * från fastlandet med byten + ankomsttid. Klickar man på en resa öppnas
 * operatörens reseplanerare i ny flik (getReseplanerare i transit-stops.ts;
 * till 2026-11-17 alltid SL:s, även på Västtrafiks öar).
 *
 * Designprinciper:
 *  - Mörk container (var(--sea)) för att sticka ut från resten av ösidan
 *  - "INGEN BÅT KRÄVS"-badge som omedelbart kommunicerar produktlöftet
 *  - Skeleton under laddning, diskret felmeddelande om Trafiklab är nere
 *  - Mobilanpassad: stack vertikalt, 44px touch-area
 *
 * Komponenten är client-side eftersom den pollar var 60s för fräscha
 * tider. Server-side fetching skulle kräva ISR per ö och blir onödigt
 * komplext. Initial render visas via skeleton.
 */
import { useEffect, useState } from 'react'
import { vagDitText } from '@/lib/ingen-trafik'
import { getIslandTransit, getReseplanerare } from '@/lib/transit-stops'
import { arBatben } from '@/lib/batben'
import { utanLangVantan, batenGarEfterMidnatt } from '@/lib/langa-resor'
import { dagEtikett } from '@/lib/transitDate'
import { tidtabellFelText } from '@/lib/resrobotFel'

interface TripLeg {
  category: string
  /** ResRobots trafikslag och produktklass (src/lib/trafiklab.ts); 8 och 256 är färja. */
  catCode?: string
  cls?: string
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
  note: string | null
  /** P0 2026-10-29: turer som måste beställas i förväg (transit-stops.ts). */
  bestallning?: string | null
  /** P0 2026-11-02: brygga utan fast avgångstid (transit-stops.ts). */
  tidsObs?: string | null
  /** P0 22 (2026-11-09): skälet ur ISLAND_NO_TRANSIT när error är 'no_transit'. */
  skal?: string
  trips: TripSummary[]
  error?: string
  /** Satt när Trafiklab inte svarade (route.ts): tom trips betyder då "vi vet inte", inte "inga avgångar". */
  fel?: string | null
}

interface Props {
  islandSlug: string
  islandName: string
}

export default function DepartureWidget({ islandSlug, islandName }: Props) {
  const [data, setData] = useState<ApiResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const res = await fetch(`/api/transit/departures?dest=${encodeURIComponent(islandSlug)}`)
        if (!res.ok) throw new Error('http')
        const json = (await res.json()) as ApiResponse
        if (cancelled) return
        setData(json)
        // Faktagranskning fas 3, runda 2 (2026-11-28, f300a-R210, Redaktören): svaret {fel: 'api_fel', trips: []} visades som
        // "Inga avgångar hittade just nu", som låter som att ingen båt går. Ett svar med fältet fel är "vi vet inte"
        // (se route.ts för /api/transit/departures) och visas nu som felet, med länken till reseplaneraren.
        setError(Boolean(json.fel))
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    // Polling var 60 sek — håller tider fräscha utan att hamra Trafiklab
    // (server-cachen filtrerar ändå alla anrop inom 5 min).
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

  // P0 24 (2026-11-17): se bestallningTabell och getReseplanerare i transit-stops.ts.
  const reseplanerare = getReseplanerare(islandSlug)
  const bestallningTabell = getIslandTransit(islandSlug)?.bestallningTabell ?? null

  // P0 24 (2026-11-17, Kontrollanten): avstängd brygga (stangd i transit-stops.ts).
  const stangd = getIslandTransit(islandSlug)?.stangd ?? null
  if (stangd) {
    return (
      <div style={{
        border: '1px solid var(--border)', borderRadius: 14,
        padding: '16px 18px', background: 'var(--white)',
      }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)', marginBottom: 6 }}>
          Båttider till {islandName} visas inte här
        </div>
        <div style={{ fontSize: 13.5, color: 'var(--txt2)', lineHeight: 1.55 }}>
          {stangd}
        </div>
      </div>
    )
  }

  // Om servern säger "okänd destination" (vi har inte stop-ID för ön ännu)
  // → rendera ingenting alls. Inget behov att visa "tidtabell saknas" på
  // öar där feature ej ännu är konfigurerad.
  if (data && data.error === 'unknown_destination') return null

  // Uppmätt: ingen kollektivtrafik når ön. Att visa ingenting alls vore tyst
  // snarare än sant — besökaren står kvar med frågan obesvarad.
  if (data && data.error === 'no_transit') {
    // P0 22 (2026-11-09): Bullerö står i listan för att Trafiklab saknar resor dit,
    // fast Bullerölinjen går dit under säsongen. För sådana öar säger rutan nu hur man
    // tar sig dit. Texten och dess KÄLLA-rader står i ISLAND_NO_TRANSIT i transit-stops.ts.
    const vagDit = data.skal ? vagDitText(data.skal) : null
    if (vagDit) {
      return (
        <div style={{
          border: '1px solid var(--border)', borderRadius: 14,
          padding: '16px 18px', background: 'var(--white)',
        }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)', marginBottom: 6 }}>
            Båttider till {islandName} visas inte här
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--txt2)', lineHeight: 1.55 }}>
            {vagDit}
          </div>
        </div>
      )
    }
    // Faktagranskning fas 3 (2026-11-28, P0, f300a-0278): rutan sa "Hit går ingen kollektivtrafik" och
    // "nås med egen båt eller taxibåt" för varje ö i ISLAND_NO_TRANSIT. Gålö har SL-buss 845 och Hasselö
    // Waxholmsbolagets tabell 16; de står i listan för att närmaste hållplats inte kunde knytas till ön.
    // Nu gäller den texten bara öar utan hållplats inom 5 km och utan tillägg efter " — " i listan.
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/h845.pdf — "845 Västerhaninge station–Gålö", "Giltig 18 mars–18 juni samt 17 augusti–12 december 2026" (läst 2026-11-28)
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/h16.pdf — "16A STAVSNÄS – SANDHAMN – HAGEDE", "Hasselö" (läst 2026-11-28)
    // Rättelse P0 28 (2026-11-28, Hasselö, k26): "Båttider hit finns inte hos Trafiklab" var inte mätt. För öar i
    // ISLAND_NO_TRANSIT svarar /api/transit/departures med no_transit innan Trafiklab frågas (route.ts), så rutan
    // kan aldrig visa båttider för dem. Rubriken "Båttider till X visas inte här" säger det; texten hänvisar till ösidan.
    const skal = data.skal ?? ''
    const knytsInte = skal.includes('kunde inte knytas')
    const tillagg = skal.split(' — ')[1]?.trim().replace(/\.$/, '')
    if (knytsInte || tillagg) {
      return (
        <div style={{
          border: '1px solid var(--border)', borderRadius: 14,
          padding: '16px 18px', background: 'var(--white)',
        }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)', marginBottom: 6 }}>
            Båttider till {islandName} visas inte här
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--txt2)', lineHeight: 1.55 }}>
            {tillagg
              ? `${tillagg.charAt(0).toUpperCase()}${tillagg.slice(1)}.`
              : 'Se ösidan för hur du tar dig hit.'}
          </div>
        </div>
      )
    }
    return (
      <div style={{
        border: '1px solid var(--border)', borderRadius: 14,
        padding: '16px 18px', background: 'var(--white)',
      }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)', marginBottom: 6 }}>
          Hit går ingen kollektivtrafik
        </div>
        <div style={{ fontSize: 13.5, color: 'var(--txt2)', lineHeight: 1.55 }}>
          {islandName} nås med egen båt eller taxibåt. Vi har kontrollerat mot
          Trafiklab och hittar ingen brygga eller hållplats med reguljär trafik
          på ön.
        </div>
      </div>
    )
  }

  // Toms beslut 2026-11-29 ("Dölj lång väntan"): resor med över 2 timmars väntan vid ett byte döljs (src/lib/langa-resor.ts).
  // Svaret kan sakna trips, eller en resa kan sakna ben. .length på det kastar och tar ner ösidan.
  const tripsSaknas = data != null && !Array.isArray(data.trips)
  const trips = (Array.isArray(data?.trips) ? data.trips : []).filter(t => Array.isArray(t.legs))
  const visade = utanLangVantan(trips)
  const allaDolda = trips.length > 0 && visade.length === 0
  const forstaDolda = allaDolda ? trips[0] : undefined
  const nattresa = forstaDolda ? batenGarEfterMidnatt(forstaDolda, arBatben) : false

  // Rubriken hette "Hur du tar dig till X" fram till 2026-09-19. Ö-sidan har
  // redan en statisk sektion "Ta sig dit" längre ner; två rubriker som lovar
  // samma sak läste som dubblett. Widgeten visar avgångar — säg det.
  return (
    <section
      aria-labelledby="dep-widget-title"
      style={{
        background: 'linear-gradient(135deg, #0d2440 0%, #1e5c82 100%)',
        borderRadius: 16,
        padding: '20px 22px',
        marginBottom: 28,
        color: '#fff',
        boxShadow: '0 4px 18px rgba(13, 36, 64, 0.18)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
        <h2 id="dep-widget-title" style={{
          fontSize: 15, fontWeight: 700, margin: 0, letterSpacing: '-0.2px',
        }}>
          Nästa avgångar till {islandName}
        </h2>
        {/* Märket visades före laddning, även på öar utan avgångar (granskning 2026-10-19). */}
        {!loading && !error && !tripsSaknas && data && trips.length > 0 && (
        <span style={{
          background: 'rgba(74, 222, 128, 0.20)',
          color: '#9be59c',
          fontSize: 9.5, fontWeight: 800, letterSpacing: 0.8,
          padding: '3px 8px', borderRadius: 999,
          border: '1px solid rgba(74, 222, 128, 0.35)',
          textTransform: 'uppercase',
        }}>
          Nås med kollektivtrafik
        </span>
        )}
      </div>

      {loading && <Skeleton />}

      {!loading && (error || tripsSaknas) && (
        <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', margin: 0 }}>
          {tidtabellFelText(data?.fel)} Prova{' '}
          <a href={reseplanerare.url} target="_blank" rel="noopener noreferrer"
             style={{ color: '#ffd28a', textDecoration: 'underline' }}>
            {reseplanerare.namn}
          </a>.
        </p>
      )}

      {!loading && !error && !tripsSaknas && data && trips.length === 0 && (
        <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', margin: 0 }}>
          Inga avgångar hittade just nu. Försök igen senare eller öppna{' '}
          <a href={reseplanerare.url}
             target="_blank" rel="noopener noreferrer"
             style={{ color: '#ffd28a', textDecoration: 'underline' }}>
            {reseplanerare.namn}
          </a>.
        </p>
      )}

      {!loading && !error && !tripsSaknas && data && trips.length > 0 && (
        <>
          <div style={{
            display: 'flex', flexDirection: 'column', gap: 10,
          }}>
            {visade.slice(0, 3).map((t, i) => (
              <TripRow key={i} trip={t} originName={data.originName} destName={data.destName} reseplanerareUrl={reseplanerare.url} />
            ))}
          </div>

          {allaDolda && (
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', margin: 0, lineHeight: 1.5 }}>
              {nattresa && forstaDolda ? (
                <>
                  <strong style={{ color: '#fff' }}>Ingen båt i kväll.</strong>{' '}
                  Första resan vi hittar är framme {forstaDolda.endTime} i morgon.
                </>
              ) : (
                <>Ingen resa hit utan lång väntan vid ett byte just nu.</>
              )}{' '}
              Se{' '}
              <a href={reseplanerare.url} target="_blank" rel="noopener noreferrer"
                 style={{ color: '#ffd28a', textDecoration: 'underline' }}>
                {reseplanerare.namn}
              </a>.
            </p>
          )}

          {/* P0 24 (2026-11-17, Kontrollanten MÄTT på /o/moja): rutan visade en resa 14:45 till
              Möjaström med ankomst 18:49. Den genomgående turen 1441 (onsdag och torsdag) har Xb vid
              Möjaström i Waxholmsbolagets tabell 14: ingen fast tid, och resan måste beställas.
              ResRobot säger inte vilka turer som kräver beställning, så på öar med bestallningTabell
              står det direkt under tiderna. KÄLLA-raderna står vid värdet i transit-stops.ts. */}
          {bestallningTabell && !allaDolda && (
            <p role="note" style={{
              fontSize: 12.5, color: '#fff', fontWeight: 700,
              margin: '10px 0 0', lineHeight: 1.5,
              background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(255,210,138,0.55)',
              borderRadius: 8, padding: '8px 10px',
            }}>
              Någon av turerna ovan kan vara en tur som bara går eller stannar vid bryggan om resan har beställts i förväg. Se turens anmärkning i {bestallningTabell}.
            </p>
          )}

          {data.note && (
            <p style={{
              fontSize: 12, color: 'rgba(255,255,255,0.78)',
              margin: '14px 0 0', lineHeight: 1.5, fontStyle: 'italic',
            }}>
              {data.note}
            </p>
          )}

          {data.bestallning && (
            <p role="note" style={{
              fontSize: 12.5, color: '#fff', fontWeight: 600,
              margin: '12px 0 0', lineHeight: 1.5,
              background: 'rgba(0,0,0,0.22)', border: '1px solid rgba(255,255,255,0.18)',
              borderRadius: 8, padding: '8px 10px',
            }}>
              {data.bestallning}
            </p>
          )}
          {data.tidsObs && (
            <p role="note" style={{
              fontSize: 12.5, color: '#fff', fontWeight: 600,
              margin: '12px 0 0', lineHeight: 1.5,
              background: 'rgba(0,0,0,0.22)', border: '1px solid rgba(255,255,255,0.18)',
              borderRadius: 8, padding: '8px 10px',
            }}>
              {data.tidsObs}
            </p>
          )}

          <div style={{
            marginTop: 14, paddingTop: 12,
            borderTop: '1px solid rgba(255,255,255,0.12)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12,
            flexWrap: 'wrap',
          }}>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>
              Från {data.originName} · Källa: Trafiklab
            </span>
            <a
              href={reseplanerare.url}
              target="_blank" rel="noopener noreferrer"
              style={{
                fontSize: 12, fontWeight: 700, color: '#ffd28a',
                textDecoration: 'none',
              }}
            >
              Öppna {reseplanerare.namn} →
            </a>
          </div>
        </>
      )}
    </section>
  )
}

function TripRow({ trip, originName, destName, reseplanerareUrl }: { trip: TripSummary; originName: string; destName: string; reseplanerareUrl: string }) {
  const operatorList = [...new Set(trip.legs.map(l => l.operator).filter(Boolean))].join(' · ') || 'Kollektivt'
  // Färjekoden och kategorin, inte bara ordet "färja": "Färjetrafik - övrigt" (Stavsnäs båttaxi) fick ingen "· båt"
  // (sm08-k011; mallarnas runda 10, src/lib/batben.ts).
  const hasFerry = trip.legs.some(arBatben)
  const tripUrl = reseplanerareUrl
  const dur = formatDuration(trip.durationMin)

  // Realtidsstatus — visa inställd, försenad eller exakt tidpunkt
  const isCancelled = trip.cancelled === true
  const delayMin = trip.maxDelayMin ?? 0
  const hasDelay = trip.hasDelay === true && delayMin >= 1
  const rtStartTime = trip.legs[0]?.rtFromTime
  const dag = dagEtikett(trip.startDate)

  // Färgkodning: röd = inställd, gul = försenad, default = som tidigare
  const accent = isCancelled
    ? 'rgba(239, 68, 68, 0.40)'   // röd
    : hasDelay
    ? 'rgba(251, 191, 36, 0.35)' // gul
    : 'rgba(255,255,255,0.10)'    // default

  return (
    <a
      href={tripUrl}
      target="_blank" rel="noopener noreferrer"
      style={{
        background: 'rgba(255,255,255,0.06)',
        border: `1px solid ${accent}`,
        borderRadius: 10,
        padding: '12px 14px',
        display: 'flex', alignItems: 'center', gap: 14,
        color: '#fff', textDecoration: 'none',
        transition: 'background 120ms ease',
        opacity: isCancelled ? 0.78 : 1,
      }}
    >
      {/* Tid: stor avgång + mindre ankomst (med realtid-overlay om tillgänglig) */}
      <div style={{ flexShrink: 0, minWidth: 86 }}>
        {/* Toms ja 2026-11-29: "i morgon" framför avgångar som går nästa dag (src/lib/transitDate.ts). */}
        {dag && (
          <div style={{ fontSize: 11, fontWeight: 700, color: '#ffd28a', marginBottom: 3, letterSpacing: 0.2 }}>
            {dag.charAt(0).toUpperCase() + dag.slice(1)}
          </div>
        )}
        <div style={{
          fontSize: 19, fontWeight: 700, lineHeight: 1,
          fontVariantNumeric: 'tabular-nums',
          textDecoration: isCancelled ? 'line-through' : 'none',
          color: isCancelled ? 'rgba(255,255,255,0.55)' : '#fff',
        }}>
          {trip.startTime}
        </div>
        {!isCancelled && hasDelay && rtStartTime && rtStartTime !== trip.startTime && (
          <div style={{ fontSize: 11, fontWeight: 700, color: '#fbbf24', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
            → {rtStartTime}
          </div>
        )}
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)', marginTop: 3, fontVariantNumeric: 'tabular-nums' }}>
          → {trip.endTime}
        </div>
      </div>

      {/* Mitten: detaljer + status */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {operatorList}
        </div>
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)', display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <span>{dur} · {trip.changes === 0 ? 'inga byten' : `${trip.changes} ${trip.changes === 1 ? 'byte' : 'byten'}`}</span>
          {hasFerry && <span style={{ color: '#9be59c', fontWeight: 600 }}>· båt</span>}
          {isCancelled && (
            <span style={{
              background: 'rgba(239, 68, 68, 0.22)',
              color: '#fca5a5',
              fontSize: 9.5, fontWeight: 800, letterSpacing: 0.6,
              padding: '2px 7px', borderRadius: 999,
              border: '1px solid rgba(239, 68, 68, 0.45)',
              textTransform: 'uppercase',
            }}>
              Inställd
            </span>
          )}
          {!isCancelled && hasDelay && (
            <span style={{
              background: 'rgba(251, 191, 36, 0.18)',
              color: '#fcd34d',
              fontSize: 9.5, fontWeight: 800, letterSpacing: 0.6,
              padding: '2px 7px', borderRadius: 999,
              border: '1px solid rgba(251, 191, 36, 0.40)',
              textTransform: 'uppercase',
            }}>
              +{delayMin} min
            </span>
          )}
        </div>
      </div>

      {/* Pil */}
      <span style={{ fontSize: 18, color: 'rgba(255,255,255,0.45)', flexShrink: 0 }}>›</span>
    </a>
  )
}

function Skeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          background: 'rgba(255,255,255,0.06)',
          borderRadius: 10,
          height: 56,
          animation: 'depPulse 1.4s ease-in-out infinite',
          animationDelay: `${i * 0.12}s`,
        }} />
      ))}
      <style>{`
        @keyframes depPulse {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 0.9; }
        }
      `}</style>
    </div>
  )
}

function formatDuration(min: number): string {
  if (!min || min < 1) return '–'
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}
