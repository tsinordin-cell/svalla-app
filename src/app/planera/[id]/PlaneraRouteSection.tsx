'use client'

/**
 * PlaneraRouteSection — klientkomponent som äger kartan och tidsestimat.
 *
 * SSR renderar sidan direkt med haversine-distans som initial uppskattning.
 * Vid mount anropas /api/route/calculate (maxDuration 300 s) asynkront.
 * När svaret kommer:
 *   1. Kartan uppdateras med full-kvalitets grid-A* rutt.
 *   2. Tidsestimat räknas om med faktisk vattendistans.
 */

import { useState, useEffect } from 'react'
import PlaneraMap from './PlaneraMapDynamic'
import { estimateAllProfiles } from '@/lib/routeTime'
import Icon from '@/components/Icon'
import { useDagsljus } from './PlaneraDagsljus'
import { RUBRIK, DEL_AVSTAND } from './rubrik'
import type { BoatProfile } from '@/lib/routeTime'

// ── Inline haversine ────────────────────────────────────────────────────────
// Importera ALDRIG calculatePathDistanceKm från seaPathfinder här —
// det drar in 6 MB swedish-coastline.json i klientbundeln.
function pathKm(path: [number, number][]): number {
  let d = 0
  for (let i = 1; i < path.length; i++) {
    const [lat1, lng1] = path[i - 1]!
    const [lat2, lng2] = path[i]!
    const R = 6371
    const φ1 = lat1 * Math.PI / 180
    const φ2 = lat2 * Math.PI / 180
    const Δφ = (lat2 - lat1) * Math.PI / 180
    const Δλ = (lng2 - lng1) * Math.PI / 180
    const a =
      Math.sin(Δφ / 2) ** 2 +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2
    d += R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  }
  return d
}

// ── Types ───────────────────────────────────────────────────────────────────

type Stop = {
  lat: number
  lng: number
  name: string
  reason: string
  color: string
  emoji: string
}

type Props = {
  startLat: number
  startLng: number
  startName: string
  endLat: number
  endLng: number
  endName: string
  stops: Stop[]
  /** Haversine (rät linje) distans — används som initial uppskattning */
  haversineDistKm: number
  /** Rutt-id för felrapportering */
  routeId: string
}

// ── Component ───────────────────────────────────────────────────────────────

// 2026-05-23 routing safety layer: 'straight' borttagen, 'unavailable' tillagd.
// När quality === 'unavailable' har vi ingen säker vattenrutt — visa EmptyState
// istället för att rita en linje.
type RouteQuality = 'precomputed' | 'grid' | 'waypoint' | 'unavailable'

/**
 * Varför ingen rutt kunde ritas. Kommer från API:t och är UPPMÄTT, inte gissat
 * — se avgorSkal() i /api/route/calculate.
 */
type UnavailableReason =
  | 'outside_coverage' | 'harbour_not_in_water' | 'lock_required' | 'no_sea_route'
  | 'landlocked' | 'same_harbour'

export default function PlaneraRouteSection({
  startLat, startLng, startName,
  endLat, endLng, endName,
  stops,
  haversineDistKm,
  routeId,
}: Props) {
  const [seaPath, setSeaPath] = useState<[number, number][] | null>(null)
  const [routeKm, setRouteKm] = useState(haversineDistKm)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [quality, setQuality] = useState<RouteQuality | null>(null)
  const [reason, setReason] = useState<UnavailableReason | null>(null)
  // Passager med känd djup- eller höjdbegränsning som rutten går igenom.
  const [passager, setPassager] = useState<Array<{
    namn: string; maxDjupM: number | null; segelfriHojdM: number | null
    skyltad?: boolean
    oppningsbarBro?: { namn: string; oppettider: string; kontakt: string } | null
  }>>([])
  // Den gröna rutan visar bara rubriken tills man trycker "Läs mer" (2026-12-10,
  // Tom valde punkt 6). Varningar och felbesked visas alltid i sin helhet.
  const [visaKvalitetText, setVisaKvalitetText] = useState(false)

  const timeEstimates = estimateAllProfiles(routeKm)

  // ── Fetch route ─────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false

    fetch('/api/route/calculate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      // routeId skickas så API:n kan läsa/skriva DB-cache (2026-05-23 P2)
      body: JSON.stringify({ startLat, startLng, endLat, endLng, routeId }),
    })
      .then(r => r.ok ? r.json() as Promise<{ path: [number, number][] | null; quality?: RouteQuality; validated?: boolean; confidence?: number; reason?: UnavailableReason | null; passager?: Array<{ namn: string; maxDjupM: number | null; segelfriHojdM: number | null }> }> : Promise.reject(r.status))
      .then(data => {
        if (cancelled) return
        // path kan vara null när quality === 'unavailable' — då rendrar vi
        // EmptyState istället för polyline. Tid/bränsle hide:as automatiskt.
        setSeaPath(data.path)
        setPassager(Array.isArray(data.passager) ? data.passager : [])
        setQuality(data.quality ?? null)
        setReason(data.reason ?? null)
        if (data.path && data.path.length > 1) {
          const km = Math.round(pathKm(data.path))
          if (km > 0) setRouteKm(km)
        }
        setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })

    return () => { cancelled = true }
  // Koordinaterna ändras aldrig för en given rutt-sida
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Kvalitetsbanner — vad användaren faktiskt får.
  // 2026-05-23: 'straight'-fallback borttagen. Vid 'unavailable' visas
  // tydlig "ingen rutt kunde beräknas"-banner i danger-ton istället.
  // Returtypen hålls medvetet bred ('success' ingår) fastän ingen gren
  // returnerar success just nu — jämförelserna i JSX:en nedan använder den,
  // och success ska tillbaka när rutterna genererats om.
  // ── Omvägskvot ────────────────────────────────────────────────────────────
  //
  // routeKm är sjövägen, haversineDistKm fågelvägen. Kvoten mellan dem avslöjar
  // när ruttsökningen tvingats runt något den inte borde ha behövt.
  //
  // UPPMÄTT 2026-08-13, 18 slumpade hamnpar under 25 km fågelväg:
  //   Saltsjöqvarn → Boo          10,3 km → 83,3 km   8,1x
  //   Hammarby Sjöstad → Boo      10,7 km → 82,8 km   7,8x
  //   Saltsjöqvarn → Gustavsberg  16,5 km → 72,0 km   4,4x
  //   Nacka Strand → Dalarö       24,8 km → 71,7 km   2,9x
  //   Grinda → Ingarö             18,0 km → 41,0 km   2,3x   (rimlig skärgårdsomväg)
  //   övriga fjorton              1,0–1,5x
  //
  // Orsaken till de fyra höga: Skurusundet och Lännerstasundet är helt stängda
  // i kustlinjemasken — noll av de 25 närmaste cellerna är vatten. Sökningen
  // måste därför runt hela Lidingö och Värmdö. Masken är medvetet konservativ
  // och det ändrar vi inte här; men vi slutar kalla resultatet verifierat.
  //
  // Tröskeln 2,5 ligger över Grinda→Ingarö, som är en äkta skärgårdsomväg, och
  // under Nacka Strand→Dalarö som inte är det. Den är vald mot mätdata, inte
  // gissad — men den är ett trubbigt mått och kan behöva justeras när sunden
  // öppnats.
  const OMVAG_TROSKEL = 2.5
  const omvagsKvot =
    status === 'ready' && haversineDistKm > 0.5 && routeKm > 0
      ? routeKm / haversineDistKm
      : null
  const orimligOmvag = omvagsKvot !== null && omvagsKvot > OMVAG_TROSKEL

  const qualityBanner = ((): { tone: 'success' | 'warning' | 'danger' | 'info'; label: string; desc: string } | null => {
    if (status !== 'ready' || !quality) return null
    // 2026-08-03 (em): precomputed ÅTERSTÄLLD till success. Alla 609 rutter
    // är omgenererade mot riktig kustlinje (939 563 OSM-segment, 8/8 hand-
    // kontrollerade sanity-punkter) och verifierade mot produktionens
    // 20-sampelregel + tät 30 m-sampling — 0 underkända (verify-routes-v2).
    // GRID förblir warning: den beräknas i runtime mot swedish-coastline.json
    // som saknar fastlandet. Uppgradera INTE grid förrän prod-masken bytts ut.
    // Orimlig omväg går FÖRE kvalitetsgrenarna. Rutten kan vara både verifierad
    // och orimlig samtidigt — den håller sig i vatten hela vägen, men vägen är
    // inte den en båt faktiskt tar. Att då skriva "Verifierad sjöled" är
    // formellt sant och ändå vilseledande: användaren läser det som "det här
    // är vägen", inte "det här är en väg som inte går i land".
    if (orimligOmvag && (quality === 'precomputed' || quality === 'grid')) {
      const kvot = omvagsKvot!.toFixed(1).replace('.', ',')
      return {
        tone: 'warning' as const,
        label: 'Ovanligt lång omväg: stäm av mot sjökort',
        desc: `Sjövägen vi hittat är ${kvot} gånger längre än fågelvägen (${Math.round(routeKm)} km mot ${Math.round(haversineDistKm)} km). Rutten håller sig i vatten hela vägen, men en så stor omväg beror oftast på att vår kustlinjedata stängt en passage som i verkligheten är farbar. Använd den inte som planeringsunderlag utan att stämma av mot sjökort.`,
      }
    }
    if (quality === 'precomputed') {
      return { tone: 'success' as const, label: 'Verifierad sjöled', desc: 'Rutten är verifierad mot OSM:s kustlinje och korsar inte land. Följ sjökort för djup och farled.' }
    }
    // 2026-08-04: grid uppgraderad till success — runtime-masken utbytt mot
    // 50 m-rastret från riktiga kustlinjen (villkoret i kommentaren ovan är
    // uppfyllt). Grid-sökningen går i verifierat vatten och vägrar helt
    // utanför maskens täckning.
    if (quality === 'grid') {
      return { tone: 'success' as const, label: 'Beräknad sjöled', desc: 'Beräknad i verifierat vatten (50 m-upplösning) och kontrollerad mot kustlinjen. Följ sjökort för djup och farled.' }
    }
    if (quality === 'waypoint') {
      return { tone: 'warning' as const, label: 'Approximerad rutt (streckad linje)', desc: 'Grov sjöled via huvudleder. Streckad linje signalerar att rutten är preliminär, verifiera mot sjökort innan avgång.' }
    }
    // 2026-08-05: kommentaren här sa tidigare att 'unavailable' aldrig
    // returneras från API:t. Det stämde inte — Stadshuskajen→Sandhamn ger
    // unavailable, mätt i produktion. Följden var att en rutt UTAN linje på
    // kartan fick etiketten "Approximerad rutt", alltså ett påstående om att
    // en ungefärlig sjöled fanns. Det är sämre än tystnad.
    if (quality === 'unavailable') {
      const texter: Record<UnavailableReason, { label: string; desc: string }> = {
        lock_required: {
          label: 'Mellan hamnarna ligger en sluss',
          desc: 'Mälaren och Saltsjön är skilda vattenytor med olika nivå. En båt tar sig mellan dem genom Slussen eller Hammarbyslussen, och en slussning är ingen sjöled som går att rita. Sträckan är fullt farbar. Vi ritar bara ingen linje för den.',
        },
        outside_coverage: {
          label: 'Utanför vår verifierade kustlinje',
          desc: 'Vi har kontrollerad kustlinje för ostkusten. Utanför den ritar vi hellre ingen rutt än en vi inte kan stå för.',
        },
        harbour_not_in_water: {
          label: 'Vi hittar inget farbart vatten vid bryggan',
          desc: 'Någon av positionerna ligger inte i öppet vatten i vår kustlinjedata. Det är troligen ett fel i vår hamnkoordinat, rapportera gärna rutten nedan så rättar vi den.',
        },
        no_sea_route: {
          label: 'Ingen sammanhängande vattenväg hittad',
          desc: 'Vi hittar ingen väg mellan hamnarna som håller sig i vatten hela sträckan. Hellre ingen linje än en som skär över land.',
        },
        landlocked: {
          label: 'Insjöhamn utan förbindelse med havet',
          desc: 'Någon av hamnarna ligger i en insjö som saknar farbar förbindelse med skärgården. Det är inget fel. Det finns helt enkelt ingen sjöväg att rita. Båten behöver trailas mellan vattnen.',
        },
        same_harbour: {
          label: 'Start och mål är samma hamn',
          desc: 'Välj två olika hamnar för att få en rutt. Vill du planera en rundtur, lägg till ett delmål.',
        },
      }
      const t = texter[reason ?? 'no_sea_route']
      // Slussfallet är INTE ett fel. Sträckan är fullt farbar — vi ritar bara
      // inte slussningar. En röd varningsruta hade sagt något osant om läget.
      // Insjöfallet är, precis som slussfallet, inte ett fel — rutten är
      // omöjlig av geografi, inte av databrist. Ingen röd ruta för det.
      const tone: 'info' | 'danger' =
        reason === 'lock_required' || reason === 'landlocked' || reason === 'same_harbour' ? 'info' : 'danger'
      return { tone, label: t.label, desc: t.desc }
    }

    // Okänd kvalitet — behandlas som preliminär.
    return {
      tone: 'warning' as const,
      label: 'Approximerad rutt',
      desc: 'Preliminär sjöled. Verifiera mot sjökort innan avgång.',
    }
  })()

  const kompaktKvalitet = qualityBanner?.tone === 'success' && !visaKvalitetText
  const dagsljus = useDagsljus(routeKm, endLat, endLng)
  const visaTider = (status === 'ready' && quality !== 'unavailable') || status === 'loading'

  const toneFarg = (tone: 'success' | 'warning' | 'danger' | 'info') =>
    tone === 'success' ? '#157a3e' : tone === 'danger' ? '#b3352f' : tone === 'info' ? '#1e5c82' : '#a4561e'

  const ToneIkon = ({ tone }: { tone: 'success' | 'warning' | 'danger' | 'info' }) => (
    <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }} aria-hidden>
      {tone === 'success' ? (
        <>
          <circle cx="12" cy="12" r="10"/>
          <polyline points="9 12 11 14 15 10"/>
        </>
      ) : tone === 'info' ? (
        <>
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="11" x2="12" y2="16"/>
          <line x1="12" y1="8" x2="12.01" y2="8"/>
        </>
      ) : (
        <>
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3.05h16.94a2 2 0 0 0 1.71-3.05L13.71 3.86a2 2 0 0 0-3.42 0z"/>
          <line x1="12" y1="9" x2="12" y2="13"/>
          <line x1="12" y1="17" x2="12.01" y2="17"/>
        </>
      )}
    </svg>
  )

  const BATAR: Array<{ profil: BoatProfile; label: string; value: string; sub: string }> = [
    // UPPSKATTNING: typiska marschfarter — segelbåt 5,5 kn, planande motorbåt 18 kn, kajak 3,5 kn (2026-08)
    { profil: 'segel', label: 'Segelbåt', value: timeEstimates.segelbat, sub: '~5,5 knop' },
    { profil: 'motor', label: 'Motorbåt', value: timeEstimates.motorbat, sub: '~18 knop' },
    { profil: 'kajak', label: 'Kajak',    value: timeEstimates.kajak,   sub: '~3,5 knop' },
  ]

  return (
    <>
      {/* Leaflet-karta. OBS: den visar INGET skelett medan rutten beräknas —
          kartan renderas fullt ut med markörer, bara utan ruttlinje.
          Routing-safety: quality skickas så solid-vs-streckad linjestil kan
          differentieras (precomputed/grid=solid, waypoint=streckad). */}
      <PlaneraMap
        startLat={startLat} startLng={startLng} startName={startName}
        endLat={endLat} endLng={endLng} endName={endName}
        stops={stops}
        seaPath={seaPath}
        quality={quality}
      />

      {/* Ruttens kvalitet. Lugnare ruttsida (2026-12-10): när rutten är
          verifierad eller beräknad är det en rad text under kartan, ingen ruta.
          Varningar och felbesked är fortfarande rutor och visas hela. */}
      {qualityBanner && qualityBanner.tone === 'success' && (
        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: 8,
          margin: '-8px 0 18px', fontSize: 12.5, lineHeight: 1.45,
          color: 'var(--txt2)',
        }}>
          <span style={{ color: toneFarg('success'), display: 'inline-flex' }}><ToneIkon tone="success" /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <span style={{ fontWeight: 700, color: toneFarg('success') }}>{qualityBanner.label}</span>
            {kompaktKvalitet ? (
              <>
                <span> · följ sjökort · </span>
                <button
                  type="button"
                  onClick={() => setVisaKvalitetText(true)}
                  style={{
                    background: 'none', border: 'none', padding: 0,
                    color: 'var(--sea)', fontSize: 12.5, fontWeight: 600,
                    textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit',
                  }}>
                  Läs mer
                </button>
              </>
            ) : (
              <span>. {qualityBanner.desc}</span>
            )}
          </div>
        </div>
      )}
      {qualityBanner && qualityBanner.tone !== 'success' && (
        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: 10,
          background: qualityBanner.tone === 'danger'
            ? 'rgba(198,64,64,0.08)'
            : qualityBanner.tone === 'info'
              ? 'rgba(30,92,130,0.08)'
              : 'rgba(232,146,74,0.10)',
          border: `1px solid ${
            qualityBanner.tone === 'danger'
              ? 'rgba(198,64,64,0.26)'
              : qualityBanner.tone === 'info'
                ? 'rgba(30,92,130,0.24)'
                : 'rgba(232,146,74,0.32)'
          }`,
          borderRadius: 12, padding: '10px 14px',
          marginBottom: 14, marginTop: -8,
          fontSize: 12.5,
          color: toneFarg(qualityBanner.tone),
        }}>
          <ToneIkon tone={qualityBanner.tone} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, marginBottom: 2 }}>{qualityBanner.label}</div>
            {/* Rapportformuläret som låg här är borttaget (2026-12-10, Tom valde
                punkt 3). Det skrev till route_reports, som aldrig fått en rad, medan
                knappen längst ner på sidan skriver till route_feedback som
                /admin/feedback läser. */}
            <div style={{ opacity: 0.85, lineHeight: 1.45 }}>{qualityBanner.desc}</div>
          </div>
        </div>
      )}

      {/* Progress-rad medan grid-A* räknar */}
      {status === 'loading' && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          margin: '-8px 0 18px',
          fontSize: 12.5, color: 'var(--sea)',
        }}>
          <svg
            viewBox="0 0 24 24"
            style={{
              width: 14, height: 14, flexShrink: 0,
              animation: 'planera-spin 0.9s linear infinite',
            }}
            fill="none" stroke="currentColor" strokeWidth={2.5}
          >
            <path strokeLinecap="round" d="M12 2a10 10 0 0 1 10 10" />
          </svg>
          <style>{`@keyframes planera-spin{to{transform:rotate(360deg)}}`}</style>
          Beräknar sjöled baserat på 80 000 punkter…
        </div>
      )}

      {/* Passagevarning.
          Rasteriseringen kan bara säga vatten eller land — aldrig "farbar men
          bara till 3 meters djupgående". När Baggensstäket och Knapens hål
          öppnades (PR #139) började vi rita en sjöled genom ett sund där
          lodningar visar 2,8–2,9 m, utan att säga det. Rutten såg därmed mer
          pålitlig ut än den var. Den här rutan säger det rakt ut. */}
      {status === 'ready' && passager.length > 0 && (
        <div style={{
          background: 'rgba(196,120,32,0.08)',
          border: '1px solid rgba(196,120,32,0.28)',
          borderRadius: 12, padding: '12px 14px', marginBottom: 24,
          display: 'flex', gap: 10, alignItems: 'flex-start',
        }}>
          <span aria-hidden style={{ display: 'inline-flex', flexShrink: 0, marginTop: 1 }}>
            <Icon name="warning" size={16} />
          </span>
          <div style={{ fontSize: 13, lineHeight: 1.5 }}>
            <strong style={{ display: 'block', color: 'var(--txt)' }}>
              Rutten går genom {passager.length === 1 ? 'en trång passage' : 'trånga passager'}
            </strong>
            {/* En rad per passage (2026-12-10). Samma uppgifter som förut,
                men namnet först och gränsen bredvid, så att man ser vilka
                sund det gäller utan att läsa ett helt stycke. */}
            <ul style={{ listStyle: 'none', margin: '6px 0 8px', padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {passager.map(p => {
                const bitar: string[] = []
                // "skyltat" när siffran är den anslagna gränsen på plats.
                // Utan ordet läser man den som ett lodat djup, och det var
                // precis förväxlingen som gjorde att Baggensstäket stod med
                // 3 m djupgående när skylten säger 2.
                if (p.maxDjupM != null) {
                  const d = String(p.maxDjupM).replace('.', ',')
                  bitar.push(p.skyltad
                    ? `skyltat max ${d} m djupgående`
                    : `max ${d} m djupgående`)
                }
                // Vid öppningsbar bro gäller höjden bara när bron är STÄNGD.
                // Utan det tillägget läser en seglare siffran som ett stopp,
                // fast bron öppnas varje hel timme hela säsongen.
                if (p.segelfriHojdM != null) {
                  const h = String(p.segelfriHojdM).replace('.', ',')
                  bitar.push(p.oppningsbarBro
                    ? `segelfri höjd ${h} m vid stängd bro`
                    : `segelfri höjd ${h} m`)
                }
                return (
                  <li key={p.namn} style={{
                    background: 'rgba(255,255,255,0.6)', borderRadius: 8, padding: '6px 10px',
                    color: 'var(--txt2)',
                  }}>
                    <span style={{ fontWeight: 700, color: 'var(--txt)' }}>{p.namn}</span>
                    {bitar.length > 0 && <>: {bitar.join(', ')}.</>}
                    {p.oppningsbarBro && (
                      <span style={{ display: 'block', fontSize: 12, marginTop: 2 }}>
                        {p.oppningsbarBro.namn} öppnas {p.oppningsbarBro.oppettider} ({p.oppningsbarBro.kontakt}).
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
            <span style={{ color: 'var(--txt2)' }}>
              Kontrollera att din båt tar sig igenom innan du
              planerar efter rutten, och läs av aktuellt sjökort: djupet
              varierar med vattenstånd.
            </span>
          </div>
        </div>
      )}

      {/* Restid och dagsljus i ett kort (lugnare ruttsida 2026-12-10). Förut
          två rutor med samma tre båttyper. Döljs när ingen säker vattenrutt
          finns: missledande att visa exakt tid på en väg vi inte har.
          Under laddning visas fågelvägens uppskattning, nedtonad. */}
      {visaTider && (
        <section aria-labelledby="restid-rubrik" style={{ marginBottom: DEL_AVSTAND }}>
          <h2 id="restid-rubrik" style={RUBRIK}>Restid</h2>
          <div style={{
            background: 'var(--white)', borderRadius: 16,
            border: '1px solid rgba(10,123,140,0.1)',
            boxShadow: '0 2px 8px rgba(0,45,60,0.05)',
            overflow: 'hidden',
            opacity: status === 'loading' ? 0.6 : 1,
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {BATAR.map((b, i) => {
                const senast = status === 'ready' ? dagsljus?.senast[b.profil] : undefined
                return (
                  <div key={b.profil} style={{
                    padding: '14px 8px 14px', textAlign: 'center',
                    borderRight: i < 2 ? '1px solid rgba(10,123,140,0.08)' : 'none',
                  }}>
                    <div style={{
                      fontSize: 10.5, fontWeight: 700, color: 'var(--txt3)',
                      textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6,
                    }}>
                      {b.label}
                    </div>
                    <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--txt)', lineHeight: 1.2 }}>
                      {b.value}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--txt3)', marginTop: 3 }}>
                      {b.sub}
                    </div>
                    {senast && (
                      <div style={{
                        marginTop: 10, paddingTop: 10,
                        borderTop: '1px solid rgba(10,123,140,0.08)',
                      }}>
                        <div style={{ fontSize: 10.5, color: 'var(--txt3)', marginBottom: 2 }}>
                          Avgå senast
                        </div>
                        <div style={{
                          fontSize: senast.ok ? 15 : 12, fontWeight: senast.ok ? 800 : 600,
                          color: senast.ok ? 'var(--txt)' : '#a4561e',
                        }}>
                          {senast.text}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            {status === 'ready' && dagsljus && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '10px 14px',
                borderTop: '1px solid rgba(10,123,140,0.08)',
                background: 'rgba(10,123,140,0.03)',
                fontSize: 12, color: 'var(--txt2)',
              }}>
                <span style={{ color: '#d97706', display: 'inline-flex', flexShrink: 0 }}>
                  <Icon name="sun" size={15} stroke={2} />
                </span>
                <span>
                  Solen går ner <strong style={{ color: 'var(--txt)' }}>{dagsljus.ner}</strong>{dagsljus.imorgon ? ' i morgon' : ''} i {endName}.
                  {' '}Avgå senast för att vara framme i dagsljus.
                </span>
              </div>
            )}
          </div>
        </section>
      )}
    </>
  )
}
