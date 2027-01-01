'use client'
/**
 * Resan till ön för Färja och buss (2026-12-17, upplägg A). Hämtar
 * /api/transit/resa och visar, i den här ordningen:
 *  1. Så tar du dig dit: avgångarna att välja bland och varje ben i den valda
 *     resan (promenad, buss, tåg, båt) med tider från Trafiklab.
 *  2. Sista båten hem, och hur länge man hinner vara på ön med den valda resan.
 *  3. Det operatören säger om turerna (beställning, tider), ur transit-stops.ts.
 *  4. Vad ösidan säger finns på ön, med samma ikoner och färger som kartnålarna.
 * Med fran=position frågar sidan efter platsen; nekas den räknas resan från
 * båtens hamn och sidan säger det.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { PIN_META, type KartnalKategori } from '@/lib/kartnal'
import { CHIP_LABEL, type IslandChip } from '@/lib/islandChips'
import { MAX_TRANSIT_DAYS_AHEAD } from '@/lib/transitDate'
import { noteraPosition } from '@/lib/delatPosition'
import type { TripLeg, TripSummary } from '@/lib/trafiklab'
import { BYTESMARGINAL_MIN, benSlag, framVid, dagEtikett, fmtMin, kommandeDagar, kortHamn, rensaHallplats, startEtikett, tidPaOn, type BenSlag, type ResaSvar } from '@/lib/kollektivResa'

const BLA = '#1e5c82'
/** Brödtextens typsnitt, för klockslag i rubriker (rubrikerna är Playfair och har gemena siffror). */
const SANS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', system-ui, sans-serif"

type Mal = { slug: string; namn: string; avgangshamn: string; tagline: string; chips: IslandChip[]; stangd: string | null }
type Plats = { lat: number; lng: number }
type PlatsLage = 'behovs-inte' | 'vantar' | 'klar' | 'nekad'

const KORT: React.CSSProperties = {
  background: 'var(--white)', borderRadius: 20, padding: '16px 16px',
  boxShadow: '0 1px 2px rgba(19,32,47,0.05), 0 8px 24px rgba(19,32,47,0.07)',
}

/** Öns chips som kartnålens kategori. "Lugnt" är en redaktionell tagg och visas inte som påstående. */
const CHIP_NAL: Partial<Record<IslandChip, KartnalKategori>> = {
  krog: 'krog', bad: 'bad', bastu: 'bastu', natur: 'naturhamn', 'gästhamn': 'hamn',
}

function idagStockholm(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
}

export default function KollektivResa({ mal, startDag, franPosition, franSlug = null }: { mal: Mal; startDag: string | null; franPosition: boolean; franSlug?: string | null }) {
  const [idag, setIdag] = useState<string | null>(null)
  const [dag, setDag] = useState<string | null>(startDag)
  const [plats, setPlats] = useState<Plats | null>(null)
  const [platsLage, setPlatsLage] = useState<PlatsLage>(franPosition ? 'vantar' : 'behovs-inte')
  const [svar, setSvar] = useState<ResaSvar | null>(null)
  const [natfel, setNatfel] = useState(false)
  const [vald, setVald] = useState(0)
  const [hamtat, setHamtat] = useState<string | null>(null)
  const [forsok, setForsok] = useState(0)

  useEffect(() => { setIdag(idagStockholm()) }, [])

  // Platsen frågas bara när man valt "Där jag är nu". Nej eller fel ger båtens hamn.
  useEffect(() => {
    if (!franPosition) return
    if (!('geolocation' in navigator)) { setPlatsLage('nekad'); return }
    navigator.geolocation.getCurrentPosition(
      p => {
        noteraPosition(p.coords.latitude, p.coords.longitude)
        setPlats({ lat: p.coords.latitude, lng: p.coords.longitude }); setPlatsLage('klar')
      },
      () => setPlatsLage('nekad'),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    )
  }, [franPosition])

  const aktivDag = dag ?? idag
  const klarAttHamta = !!idag && platsLage !== 'vantar'

  useEffect(() => {
    if (!klarAttHamta) return
    let avbruten = false
    setSvar(null); setNatfel(false); setVald(0)
    const q = new URLSearchParams({ dest: mal.slug })
    if (aktivDag && aktivDag !== idag) q.set('date', aktivDag)
    if (plats && platsLage === 'klar') { q.set('lat', String(plats.lat)); q.set('lng', String(plats.lng)) }
    else if (franSlug) q.set('fran', franSlug)
    fetch(`/api/transit/resa?${q}`)
      .then(r => (r.ok || r.status === 400 ? r.json() : Promise.reject(new Error('http'))))
      .then((d: ResaSvar) => {
        if (avbruten) return
        setSvar(d)
        setHamtat(new Date().toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Stockholm' }))
      })
      .catch(() => { if (!avbruten) setNatfel(true) })
    return () => { avbruten = true }
  }, [klarAttHamta, mal.slug, aktivDag, idag, plats, platsLage, forsok, franSlug])

  // Dagen står i adressen, så att länken kan delas.
  const byttDag = useCallback((d: string) => {
    setDag(d)
    try {
      const u = new URL(window.location.href)
      if (d === idag) u.searchParams.delete('datum'); else u.searchParams.set('datum', d)
      window.history.replaceState(null, '', u.pathname + u.search)
    } catch { /* bara en bekvämlighet */ }
  }, [idag])

  const dagar = useMemo(() => (idag ? kommandeDagar(idag, MAX_TRANSIT_DAYS_AHEAD + 1) : []), [idag])
  // Vald dag syns i raden även när den ligger utanför skärmen, t.ex. efter "Nästa resa".
  const dagRad = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const knapp = dagRad.current?.querySelector<HTMLElement>('[aria-checked="true"]')
    knapp?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }, [aktivDag, dagar])
  // Bara den valda dagens resor. ResRobot fyller på med nästa morgons båtar när dagens
  // har gått, och de såg ut att gå samma kväll.
  // I tidsordning: ResRobot sorterar på restid ibland (06:38 före 06:26), och knappen
  // "Nästa resa" visar dagens första avgång.
  const resor = (svar?.trips ?? []).filter(t => !t.startDate || !aktivDag || t.startDate === aktivDag)
    .slice().sort((a, b) => a.startTime.localeCompare(b.startTime))
  const resa = resor[vald] ?? null
  const hem = svar?.hem ?? null
  const reseplanerare = svar?.reseplanerare

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Dagarna, i dag först. Rullar i sidled på telefon, bryts på flera rader på bredare skärmar. */}
      <style>{`.kr-dagar::-webkit-scrollbar{display:none}@media (min-width:700px){.kr-dagar{flex-wrap:wrap;overflow:visible!important;margin:0!important;padding:2px 0 4px!important}}`}</style>
      <div ref={dagRad} role="radiogroup" aria-label="Dag" className="kr-dagar" style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '0 -16px', padding: '2px 16px 4px', scrollbarWidth: 'none' }}>
        {dagar.slice(0, 8).map(d => {
          const aktiv = d === aktivDag
          return (
            <button key={d} type="button" role="radio" aria-checked={aktiv} onClick={() => byttDag(d)} className={aktiv ? undefined : 'planera-yta'} style={{
              flexShrink: 0, minHeight: 38, padding: '0 14px', borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit',
              fontSize: 13.5, fontWeight: 700, border: aktiv ? 'none' : '1px solid rgba(10,30,50,0.10)',
              color: aktiv ? '#fff' : 'var(--txt)',
              background: aktiv ? BLA : 'var(--white)',
            }}>{idag ? dagEtikett(d, idag) : d}</button>
          )
        })}
      </div>

      {platsLage === 'nekad' && (
        <Notis>Vi fick inte din position, så resan räknas från {startEtikett(mal.avgangshamn)}. Du kan tillåta platsen i webbläsarens inställningar.</Notis>
      )}

      {mal.stangd ? (
        <div className="planera-yta" style={KORT}><Rubrik>Ingen båt hit just nu</Rubrik><p style={BRODTEXT}>{mal.stangd}</p></div>
      ) : platsLage === 'vantar' ? (
        <Laddar text="Hämtar din position…" />
      ) : natfel ? (
        <Fel text="Kunde inte hämta tiderna just nu." igen={() => setForsok(f => f + 1)} reseplanerare={reseplanerare} />
      ) : !svar ? (
        <Laddar text="Hämtar resor…" />
      ) : svar.error ? (
        <div className="planera-yta" style={KORT}>
          <Rubrik>Inga båttider hit</Rubrik>
          <p style={BRODTEXT}>{svar.stangd ?? 'Vi har inga båttider för den här ön än. Ösidan berättar hur du tar dig dit.'}</p>
        </div>
      ) : svar.fel ? (
        <Fel text={svar.fel === 'kvot' ? 'Trafiklabs kvot för tidtabellen är slut, så tiderna kan inte hämtas just nu.' : 'Tiderna går inte att hämta just nu.'} igen={() => setForsok(f => f + 1)} reseplanerare={reseplanerare} />
      ) : resor.length === 0 ? (
        <IngenResa svar={svar} namn={mal.namn} idag={aktivDag === idag} etikett={d => (idag ? dagEtikett(d, idag) : d)} visa={byttDag} reseplanerare={reseplanerare} />
      ) : (
        <>
          <section className="planera-yta" style={KORT} aria-labelledby="kr-dit">
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
              <Rubrik id="kr-dit">Så tar du dig dit</Rubrik>
              {resa && <span className="planera-sekundar" style={{ fontSize: 13, color: 'var(--txt3)', fontWeight: 600, whiteSpace: 'nowrap' }}>{fmtMin(resa.durationMin)}</span>}
            </div>
            {resor.length > 1 && (
              <div role="radiogroup" aria-label="Avgång" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0 4px' }}>
                {resor.map((r, i) => {
                  const aktiv = i === vald
                  return (
                    <button key={`${r.startTime}-${i}`} type="button" role="radio" aria-checked={aktiv} aria-label={`Avgång ${r.startTime}, framme ${framVid(r)}`} onClick={() => setVald(i)} className={aktiv ? undefined : 'planera-chip'} style={{
                      minHeight: 44, padding: '5px 14px', borderRadius: 12, cursor: 'pointer', fontFamily: 'inherit',
                      display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center', gap: 1,
                      fontSize: 14, fontWeight: 800, fontVariantNumeric: 'tabular-nums', border: 'none', lineHeight: 1.15,
                      textDecoration: r.cancelled ? 'line-through' : 'none',
                      color: aktiv ? '#fff' : BLA,
                      background: aktiv ? BLA : 'rgba(30,92,130,0.08)',
                    }}>
                      {r.startTime}
                      {/* Framme-tiden under avgången (putsen 2026-12-17): man väljer ofta på när man är framme. */}
                      <span style={{ fontSize: 11.5, fontWeight: 600, opacity: aktiv ? 0.85 : 0.75 }}>→ {framVid(r)}</span>
                    </button>
                  )
                })}
              </div>
            )}
            {resa && <Resvag key={`${aktivDag}-${vald}`} resa={resa} slutNamn={svar.destName ?? mal.namn} bytesVid={svar.bytesVid ?? null} bestallningTabell={svar.bestallning ? (svar.bestallningTabell ?? null) : null} />}
          </section>

          <SistaBaten resa={resa} hem={hem} namn={mal.namn} hamn={svar.originName ?? mal.avgangshamn} reseplanerare={reseplanerare} hemresaObs={svar.hemresaObs ?? null} />

          <BraAttVeta svar={svar} />
        </>
      )}

      <PaOn mal={mal} />

      {svar && !svar.error && (
        <p className="planera-sekundar" style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--txt3)', margin: '2px 4px 0' }}>
          Tiderna kommer från Trafiklab{hamtat ? ` och hämtades ${hamtat}` : ''}. De kan ändras, så kontrollera hos operatören innan du åker
          {reseplanerare ? <>, till exempel i <a href={reseplanerare.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sea)', fontWeight: 600 }}>{reseplanerare.namn}</a></> : null}.
        </p>
      )}
    </div>
  )
}

const BRODTEXT: React.CSSProperties = { fontSize: 14, lineHeight: 1.5, color: 'var(--txt2)', margin: '6px 0 0' }
const KNAPP: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, padding: '0 18px',
  borderRadius: 14, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 14.5, fontWeight: 800,
  color: '#fff', textDecoration: 'none', background: BLA,
}

function Rubrik({ children, id }: { children: React.ReactNode; id?: string }) {
  return <h2 id={id} style={{ fontSize: 16, fontWeight: 800, color: 'var(--txt)', margin: 0 }}>{children}</h2>
}

function Notis({ children }: { children: React.ReactNode }) {
  return (
    <p className="planera-yta planera-sekundar" style={{ margin: 0, padding: '11px 14px', borderRadius: 14, fontSize: 13, lineHeight: 1.45, color: 'var(--txt2)', background: 'var(--white)', border: '1px solid rgba(10,30,50,0.08)' }}>
      {children}
    </p>
  )
}

function Laddar({ text }: { text: string }) {
  return (
    <div className="planera-yta" style={{ ...KORT, display: 'flex', flexDirection: 'column', gap: 12 }} aria-busy="true">
      <span className="planera-sekundar" style={{ fontSize: 14, fontWeight: 600, color: 'var(--txt3)' }}>{text}</span>
      {[0.9, 0.7, 0.8].map((b, i) => (
        <span key={i} className="kr-skimmer" style={{ display: 'block', height: 14, width: `${b * 100}%`, borderRadius: 7, background: 'rgba(30,92,130,0.08)' }} />
      ))}
    </div>
  )
}

function Fel({ text, igen, reseplanerare }: { text: string; igen: () => void; reseplanerare?: { namn: string; url: string } }) {
  return (
    <div className="planera-yta" style={KORT}>
      <Rubrik>{text}</Rubrik>
      <p style={BRODTEXT}>
        Försök igen om en stund{reseplanerare ? <>, eller se tiderna i <a href={reseplanerare.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sea)', fontWeight: 700 }}>{reseplanerare.namn}</a></> : null}.
      </p>
      <button type="button" onClick={igen} style={{ ...KNAPP, marginTop: 12 }}>Försök igen</button>
    </div>
  )
}

/**
 * Rutan när dagen saknar resor (Toms fråga 2026-12-17: "Här bör en annan rutt föreslås
 * eller en annan dag när båten föreslås. Så man slipper testa varje dag").
 *  - Båtarna som ändå lägger till vid ön, med bryggan de går från. Reseplaneraren
 *    kan sakna anslutningen till bryggan fast båten går (Gräskö från Stockholm C).
 *  - Nästa dag med en hel resa, som en knapp som visar den dagen.
 *  - Annars att inget hittades de närmaste dagarna, och var man kan kolla.
 */
function IngenResa({ svar, namn, idag, etikett, visa, reseplanerare }: {
  svar: ResaSvar; namn: string; idag: boolean; etikett: (d: string) => string; visa: (d: string) => void
  reseplanerare?: { namn: string; url: string }
}) {
  const batar = svar.batarHit ?? []
  const nasta = svar.nastaResa ?? null
  const fran = svar.fran === 'position' ? 'där du är' : startEtikett(svar.originName ?? '')
  const nar = idag ? 'resten av dagen' : 'den dagen'
  const lank = reseplanerare
    ? <a href={reseplanerare.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sea)', fontWeight: 700 }}>{reseplanerare.namn}</a>
    : null
  return (
    <div className="planera-yta" style={KORT}>
      {batar.length > 0 ? (
        <>
          <Rubrik>Båten går, men vi hittar ingen anslutning</Rubrik>
          <p style={BRODTEXT}>Vi hittar ingen buss eller tåg från {fran} som når båten {nar}. Båten till {namn} går de här tiderna, med tiden då den är framme:</p>
          <ul style={{ listStyle: 'none', margin: '12px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {perBrygga(batar).map(g => (
              <li key={g.brygga} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <span aria-hidden style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: BLA, color: '#fff' }}>
                  <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">{SLAG.bat.ikon}</svg>
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 700, lineHeight: 1.4, color: 'var(--txt)' }}>{g.rubrik}</span>
                  <span style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                    {g.turer.map((t, i) => (
                      <span key={`${t.toTime}-${i}`} className="planera-chip" style={{ padding: '4px 10px', borderRadius: 10, fontSize: 13, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: BLA, background: 'rgba(30,92,130,0.08)' }}>
                        {t.fromTime ? `${t.fromTime} → ${t.toTime}` : `Vid ${namn} ${t.toTime}`}
                      </span>
                    ))}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          {svar.bestallningTabell && (
            <p className="planera-sekundar" style={{ ...BRODTEXT, fontSize: 13, color: 'var(--txt3)', marginTop: 12 }}>En del turer går bara om de har beställts i förväg. Turens anmärkning står i {svar.bestallningTabell}.</p>
          )}
        </>
      ) : (
        <>
          <Rubrik>{nasta || !svar.nastaSokt ? (idag ? 'Inga fler båtar i dag' : 'Inga båtar den dagen') : 'Inga resor de närmaste dagarna'}</Rubrik>
          <p style={BRODTEXT}>Vi hittar inga resor till {namn} {nar}{!nasta && svar.nastaSokt ? ` eller de ${svar.nastaSokt} dagarna efter` : ''}.</p>
        </>
      )}
      {nasta ? (
        <button type="button" onClick={() => visa(nasta.date)} style={{ ...KNAPP, marginTop: 14 }}>
          Nästa resa {etikett(nasta.date).toLowerCase()} kl. {nasta.startTime}
        </button>
      ) : lank ? (
        <p style={{ ...BRODTEXT, marginTop: batar.length > 0 ? 8 : 6 }}>
          {batar.length > 0 && svar.nastaSokt ? `Ingen hel resa härifrån de ${svar.nastaSokt} dagarna efter heller. ` : ''}Se hela resan i {lank}.
        </p>
      ) : null}
    </div>
  )
}

/**
 * Båtarna grupperade per brygga de går från, flest turer först, så att bryggan på
 * fastlandssidan (oftast den med flest turer) står överst. Klockslagen i tidsordning.
 */
function perBrygga(batar: NonNullable<ResaSvar['batarHit']>) {
  const grupper = new Map<string, { brygga: string; rubrik: string; turer: typeof batar }>()
  for (const b of batar) {
    const brygga = b.fromName ? rensaHallplats(b.fromName) : ''
    const nyckel = `${brygga}|${b.line ?? ''}`
    const g = grupper.get(nyckel) ?? { brygga: nyckel, rubrik: `${b.line ? `Båt ${b.line}` : 'Båt'}${brygga ? ` från ${brygga}` : ''}`, turer: [] }
    g.turer.push(b)
    grupper.set(nyckel, g)
  }
  return [...grupper.values()]
    .map(g => ({ ...g, turer: [...g.turer].sort((x, y) => (x.fromTime ?? x.toTime).localeCompare(y.fromTime ?? y.toTime)) }))
    .sort((x, y) => y.turer.length - x.turer.length || (x.turer[0]!.fromTime ?? '').localeCompare(y.turer[0]!.fromTime ?? ''))
}

const SLAG: Record<BenSlag, { namn: string; farg: string; ikon: React.ReactNode }> = {
  bat: { namn: 'Båt', farg: BLA, ikon: <><path d="M3.5 15.5 5.5 19h13l2-3.5H3.5Z" /><path d="M6 15.5V10h12v5.5" /><path d="M9.5 10V6.5h5V10" /></> },
  buss: { namn: 'Buss', farg: '#0f766e', ikon: <><rect x="5" y="3.5" width="14" height="14" rx="2.5" /><path d="M5 11h14M8 20.5v-3M16 20.5v-3" /><circle cx="8.5" cy="14.5" r=".8" /><circle cx="15.5" cy="14.5" r=".8" /></> },
  tag: { namn: 'Tåg', farg: '#7c3aed', ikon: <><rect x="5" y="3" width="14" height="13" rx="3" /><path d="M5 10h14M8 21l2-3M16 21l-2-3" /></> },
  tunnelbana: { namn: 'Tunnelbana', farg: '#2563eb', ikon: <><rect x="5" y="3" width="14" height="13" rx="3" /><path d="M5 10h14M8 21l2-3M16 21l-2-3" /></> },
  sparvagn: { namn: 'Spårvagn', farg: '#b45309', ikon: <><rect x="6" y="5" width="12" height="12" rx="2.5" /><path d="M9 2.5h6M12 2.5V5M6 11h12M9 21l1.5-4M15 21l-1.5-4" /></> },
  ovrigt: { namn: 'Resa', farg: '#475569', ikon: <><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></> },
}

function benRubrik(l: TripLeg): string {
  if (l.isWalk) return `Gå till ${rensaHallplats(l.toName)}`
  const slag = SLAG[benSlag(l)].namn
  const linje = l.line && !/^\d{4,}$/.test(l.line) ? ` ${l.line}` : ''
  return `${slag}${linje}${l.operator ? ` · ${l.operator}` : ''}`
}

/** Promenader utan tid eller utan förflyttning visas inte. */
function synligaBen(resa: TripSummary): TripLeg[] {
  return (resa.allLegs?.length ? resa.allLegs : resa.legs).filter(l => !l.isWalk || (l.fromTime && l.toTime && l.fromTime !== l.toTime && l.fromName !== l.toName))
}

function minMellan(fran: string, till: string): number {
  const [a, b] = fran.split(':').map(Number), [c, d] = till.split(':').map(Number)
  const m = (c! * 60 + d!) - (a! * 60 + b!)
  return m < 0 ? m + 24 * 60 : m
}

function linjeText(l: TripLeg): string | null {
  return l.line && !/^\d{4,}$/.test(l.line) && l.line.length <= 5 ? l.line : null
}

/**
 * Resvägen som en rad (putsen 2026-12-17, Toms "Ja, putsa först"): ikonerna i ordning med
 * linjenumret, var man kliver på första gången och när man är framme. Alla steg fälls ut
 * vid tryck. Gräskö visade förut fem steg innan båten ens syntes.
 */
function Resvag({ resa, slutNamn, bytesVid, bestallningTabell }: {
  resa: TripSummary; slutNamn: string; bytesVid: string | null; bestallningTabell: string | null
}) {
  const [oppen, setOppen] = useState(false)
  const ben = synligaBen(resa)
  const fordon = ben.filter(l => !l.isWalk)
  const forsta = fordon[0] ?? null
  const framme = ben[ben.length - 1]?.toTime || resa.endTime
  const byten = Math.max(0, fordon.length - 1)
  const bat = fordon.find(l => benSlag(l) === 'bat') ?? null
  const andrad = ben.some(l => l.cancelled || (l.rtFromTime && l.rtFromTime !== l.fromTime))
  // Promenader på tre minuter eller mer syns i raden; kortare är bara ett byte.
  const raden = ben.filter(l => !l.isWalk || minMellan(l.fromTime, l.toTime) >= 3)
  return (
    <div style={{ marginTop: 14 }}>
      <ol aria-label="Resvägen" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        {raden.map((l, i) => {
          const slag = l.isWalk ? null : SLAG[benSlag(l)]
          const linje = l.isWalk ? null : linjeText(l)
          const namn = l.isWalk ? `Gå ${minMellan(l.fromTime, l.toTime)} minuter` : `${slag!.namn}${linje ? ` ${linje}` : ''}`
          return (
            <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span aria-label={namn} style={{
                display: 'inline-flex', alignItems: 'center', gap: l.isWalk ? 2 : 4, height: 28,
                padding: l.isWalk ? 0 : linje ? '0 8px 0 4px' : '0 4px', borderRadius: 8,
                background: slag ? slag.farg : 'transparent', color: slag ? '#fff' : 'var(--txt3)',
                fontSize: l.isWalk ? 12.5 : 13, fontWeight: l.isWalk ? 700 : 800, fontVariantNumeric: 'tabular-nums',
                textDecoration: l.cancelled ? 'line-through' : 'none',
              }} className={slag ? undefined : 'planera-sekundar'}>
                <svg aria-hidden width={l.isWalk ? 15 : 17} height={l.isWalk ? 15 : 17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
                  {slag ? slag.ikon : GA_IKON}
                </svg>
                {l.isWalk ? minMellan(l.fromTime, l.toTime) : linje}
              </span>
              {/* Pilen hör till steget före, så att en radbrytning aldrig börjar med en pil. */}
              {i < raden.length - 1 && (
                <svg aria-hidden width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
              )}
            </li>
          )
        })}
      </ol>
      <p style={{ fontSize: 14.5, fontWeight: 700, lineHeight: 1.45, color: 'var(--txt)', margin: '10px 0 0', fontVariantNumeric: 'tabular-nums' }}>
        {/* "T-Centralen T-bana" blir "T-Centralen": ikonen säger redan att det är tunnelbanan. */}
        {forsta ? <>{rensaHallplats(forsta.fromName).replace(/ T-bana$/, '')} {forsta.fromTime}</> : <>{resa.startTime}</>}
        <span aria-hidden style={{ color: 'var(--txt3)', fontWeight: 600 }}> → </span>
        <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>till </span>{rensaHallplats(slutNamn)} {framme}
      </p>
      <p className="planera-sekundar" style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--txt3)', margin: '2px 0 0' }}>
        {byten === 0 ? 'Inga byten' : `${byten} ${byten === 1 ? 'byte' : 'byten'}`}
        {bytesVid ? `, minst ${BYTESMARGINAL_MIN} min för bytet till båten` : ''}
      </p>
      {andrad && (
        <p style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.45, color: '#b45309', margin: '6px 0 0' }}>En del av resan har ändrad tid eller är inställd. Se stegen.</p>
      )}
      {bat && bestallningTabell && (
        <p style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, lineHeight: 1.45, color: 'var(--txt2)', margin: '10px 0 0', padding: '9px 12px', borderRadius: 12, background: 'rgba(232,146,74,0.12)' }} className="kr-bestall">
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a2521a" strokeWidth={2.2} strokeLinecap="round" style={{ flexShrink: 0, marginTop: 1 }}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
          <span>Kolla om båten {bat.fromTime} från {rensaHallplats(bat.fromName)} måste beställas. Turens anmärkning står i {bestallningTabell}.</span>
        </p>
      )}
      <button type="button" aria-expanded={oppen} onClick={() => setOppen(o => !o)} style={{
        display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44, marginTop: 4, padding: 0, border: 'none', background: 'none',
        cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: 'var(--sea)',
      }}>
        {oppen ? 'Dölj stegen' : `Visa alla ${ben.length} steg`}
        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" style={{ transform: oppen ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }}><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {oppen && <Tidslinje resa={resa} slutNamn={slutNamn} />}
    </div>
  )
}

const GA_IKON = <><circle cx="13" cy="4" r="2" /><path d="M9 22l2-7 3 3v4M10 10l3-3 3 4 3 1M10 10l-2 4" /></>

function Tidslinje({ resa, slutNamn }: { resa: TripSummary; slutNamn: string }) {
  const ben = synligaBen(resa)
  // Framme när sista benet är klart, promenaden till bryggan medräknad (granskningen 2026-12-17:
  // Furusund visade "Framme 08:26" under en promenad 08:26–08:35).
  const framme = ben[ben.length - 1]?.toTime || resa.endTime
  return (
    <ol style={{ listStyle: 'none', margin: '8px 0 0', padding: 0 }}>
      {ben.map((l, i) => {
        const slag = l.isWalk ? null : SLAG[benSlag(l)]
        const nyTid = l.rtFromTime && l.rtFromTime !== l.fromTime ? l.rtFromTime : null
        return (
          <li key={i} style={{ display: 'flex', gap: 12 }}>
            <div style={{ width: 30, display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
              <span aria-hidden style={{
                width: 30, height: 30, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: slag ? slag.farg : 'rgba(10,30,50,0.07)', color: slag ? '#fff' : 'var(--txt2)',
              }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
                  {slag ? slag.ikon : GA_IKON}
                </svg>
              </span>
              <span aria-hidden style={{ flex: 1, width: 2, minHeight: 12, background: 'rgba(30,92,130,0.18)', margin: '3px 0' }} />
            </div>
            <div style={{ paddingBottom: 14, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700, color: 'var(--txt)', textDecoration: l.cancelled ? 'line-through' : 'none' }}>{benRubrik(l)}</span>
              <span className="planera-sekundar" style={{ display: 'block', fontSize: 13, lineHeight: 1.45, color: 'var(--txt3)', fontVariantNumeric: 'tabular-nums' }}>
                {l.isWalk ? `${l.fromTime}–${l.toTime}` : `${rensaHallplats(l.fromName)} ${l.fromTime} · ${rensaHallplats(l.toName)} ${l.toTime}`}
              </span>
              {l.cancelled && <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#b91c1c' }}>Inställd</span>}
              {!l.cancelled && nyTid && <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#b45309' }}>Ny tid {nyTid}</span>}
            </div>
          </li>
        )
      })}
      <li style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <span aria-hidden style={{ width: 30, display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="16" height="19" viewBox="0 0 24 28" fill="var(--acc)"><path d="M12 0a12 12 0 0 0-12 12c0 9 12 16 12 16s12-7 12-16A12 12 0 0 0 12 0Z" /><circle cx="12" cy="12" r="4.5" fill="#fff" /></svg>
        </span>
        <span style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--txt)' }}>
          Framme vid {rensaHallplats(slutNamn)} <span style={{ fontVariantNumeric: 'tabular-nums' }}>{framme}</span>
        </span>
      </li>
    </ol>
  )
}

function SistaBaten({ resa, hem, namn, hamn, reseplanerare, hemresaObs }: {
  resa: TripSummary | null
  hem: TripSummary | null
  namn: string
  hamn: string
  reseplanerare?: { namn: string; url: string }
  /** Operatörens tabell har fler resor hem än reseplaneraren hittar (transit-stops.ts). */
  hemresaObs: string | null
}) {
  // Hittar reseplaneraren inte alla resor hem (hemresaObs) är "sista båten" och
  // tiden på ön inte att lita på; rutan säger då bara det, utan klockslag.
  const batHem = hemresaObs ? null : hem?.legs[0] ?? null
  const paOn = resa && !hemresaObs ? tidPaOn({ ...resa, endTime: framVid(resa) }, hem) : null
  const forSent = paOn !== null && paOn <= 0
  return (
    // Ramen som outline: .planera-yta byter kantfärg i mörkt läge, och varningsfärgen ska synas där också.
    <section className="planera-yta" aria-labelledby="kr-hem" style={{ ...KORT, outline: `1.5px solid ${forSent ? '#dc2626' : '#e8924a'}`, outlineOffset: -1.5 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <span aria-hidden style={{ width: 38, height: 38, borderRadius: 12, background: forSent ? 'rgba(220,38,38,0.12)' : 'rgba(232,146,74,0.16)', color: forSent ? '#b91c1c' : '#a2521a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
        </span>
        <div style={{ minWidth: 0 }}>
          {batHem && hem ? (
            <>
              <h2 id="kr-hem" style={{ fontSize: 16, fontWeight: 800, color: 'var(--txt)', margin: 0 }}>
                {batHem.catCode === '8' || batHem.cls === '256' ? 'Sista båten hem' : 'Sista resan hem'} <span style={{ fontFamily: SANS, fontVariantNumeric: 'tabular-nums' }}>{batHem.fromTime}</span>
              </h2>
              <p className="planera-sekundar" style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--txt3)', margin: '2px 0 0' }}>
                Från {rensaHallplats(batHem.fromName)}, framme vid {kortHamn(hamn)} {hem.endTime}
              </p>
              {paOn !== null && (
                <p style={{ fontSize: 14, lineHeight: 1.45, fontWeight: 700, margin: '8px 0 0', color: forSent ? '#b91c1c' : 'var(--txt)' }}>
                  {forSent
                    ? 'Med den här avgången hinner du inte stanna, för sista båten hem går innan du är framme. Välj en tidigare avgång eller en annan dag.'
                    : `Du hinner vara ${fmtMin(paOn)} på ${namn}`}
                </p>
              )}
            </>
          ) : hemresaObs ? (
            <>
              <h2 id="kr-hem" style={{ fontSize: 16, fontWeight: 800, color: 'var(--txt)', margin: 0 }}>Kolla resan hem</h2>
              <p style={BRODTEXT}>
                {hemresaObs} Sök hemresan
                {reseplanerare ? <> i <a href={reseplanerare.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sea)', fontWeight: 700 }}>{reseplanerare.namn}</a></> : ' hos operatören'} innan du åker.
              </p>
            </>
          ) : (
            <>
              <h2 id="kr-hem" style={{ fontSize: 16, fontWeight: 800, color: 'var(--txt)', margin: 0 }}>Ingen resa hem hittad</h2>
              <p style={BRODTEXT}>
                Vi hittar ingen resa hem från {namn} samma dag. Kontrollera hemresan
                {reseplanerare ? <> i <a href={reseplanerare.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sea)', fontWeight: 700 }}>{reseplanerare.namn}</a></> : ' hos operatören'} innan du åker.
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

function PaOn({ mal }: { mal: Mal }) {
  const visade = mal.chips.filter(c => c !== 'lugnt')
  return (
    <section aria-labelledby="kr-paon" style={{ marginTop: 4 }}>
      <h2 id="kr-paon" style={{ fontSize: 17, fontWeight: 800, color: 'var(--txt)', margin: '0 2px 4px' }}>På {mal.namn}</h2>
      {mal.tagline && <p className="planera-sekundar" style={{ fontSize: 13.5, lineHeight: 1.5, color: 'var(--txt2)', margin: '0 2px 10px' }}>{mal.tagline}</p>}
      {visade.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 8, marginBottom: 10 }}>
          {visade.map(c => {
            const nal = CHIP_NAL[c]
            const meta = nal ? PIN_META[nal] : null
            return (
              <span key={c} className="planera-yta" style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '12px 6px', borderRadius: 16,
                background: 'var(--white)', fontSize: 13, fontWeight: 700, color: 'var(--txt)',
                boxShadow: '0 1px 2px rgba(19,32,47,0.05), 0 4px 12px rgba(19,32,47,0.05)',
              }}>
                <span aria-hidden style={{ width: 32, height: 32, borderRadius: '50%', background: meta?.color ?? '#475569', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  {meta ? (
                    <svg width="55%" height="55%" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: meta.icon }} />
                  ) : (
                    <svg width="55%" height="55%" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.3} strokeLinecap="round"><circle cx="9" cy="7" r="2.5" /><circle cx="16.5" cy="9" r="2" /><path d="M4.5 20c0-3.5 2-6 4.5-6s4.5 2.5 4.5 6M13.5 20c0-2.5 1.3-4.5 3-4.5s3 2 3 4.5" /></svg>
                  )}
                </span>
                {CHIP_LABEL[c]}
              </span>
            )
          })}
        </div>
      )}
      <Link href={`/o/${mal.slug}`} className="planera-yta" style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '14px 16px', borderRadius: 16,
        background: 'var(--white)', color: 'var(--txt)', textDecoration: 'none', fontSize: 14.5, fontWeight: 700,
        boxShadow: '0 1px 2px rgba(19,32,47,0.05), 0 4px 12px rgba(19,32,47,0.05)',
      }}>
        Läs mer om {mal.namn}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg>
      </Link>
    </section>
  )
}

/**
 * Det operatören säger om turerna (transit-stops.ts), hopfällt så att resan syns
 * först. Rubriken säger det viktigaste: att turer måste beställas, eller att
 * tiderna vid bryggan inte är fasta.
 */
function BraAttVeta({ svar }: { svar: ResaSvar }) {
  // Tabellen nämns bara om texten om beställning inte redan gör det.
  const tabell = svar.bestallningTabell && !(svar.bestallning ?? '').includes(svar.bestallningTabell)
    ? `Om din tur kräver beställning står i ${svar.bestallningTabell}.` : null
  const texter = [svar.bestallning, tabell, svar.tidsObs, svar.note].filter((t): t is string => !!t)
  if (texter.length === 0) return null
  const rubrik = svar.bestallning
    ? 'Så beställer du en båttur'
    : svar.tidsObs ? 'Tiderna vid bryggan är inte fasta' : 'Bra att veta om båtarna hit'
  return (
    <details className="planera-yta kr-veta" style={{ ...KORT, padding: 0 }}>
      <summary style={{ listStyle: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', minHeight: 44 }}>
        <span aria-hidden className="planera-ikon" style={{ width: 32, height: 32, borderRadius: 10, background: svar.bestallning ? 'rgba(232,146,74,0.16)' : 'rgba(30,92,130,0.10)', color: svar.bestallning ? '#a2521a' : BLA, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
        </span>
        <span style={{ flex: 1, fontSize: 14.5, fontWeight: 700, color: 'var(--txt)' }}>{rubrik}</span>
        <svg className="kr-veta-pil" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
      </summary>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 16px 16px 60px' }}>
        {texter.map((t, i) => <p key={i} className="planera-sekundar" style={{ ...BRODTEXT, margin: 0, fontSize: 13.5 }}>{t}</p>)}
      </div>
      <style>{`.kr-veta summary::-webkit-details-marker{display:none}.kr-veta[open] .kr-veta-pil{transform:rotate(180deg)}.kr-veta-pil{transition:transform .15s}`}</style>
    </details>
  )
}
