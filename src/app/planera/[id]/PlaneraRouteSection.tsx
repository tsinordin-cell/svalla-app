'use client'

/**
 * PlaneraRouteSection — ruttsidan med kartan först (2026-12-10, Tom valde A:
 * "JAG VILL HA PREMIUM"). Kartan fyller skärmens överdel, och ett vitt ark
 * ovanpå den bär namnet, de tre siffrorna (restid, avgå senast, sträcka),
 * passagerna och handlingarna. På datorn står kartan till vänster och arket
 * till höger.
 *
 * Ordningen (Tom 2026-12-29, "mer strukturerad"): siffrorna, det som kan
 * stoppa båten (djup och höjd), Starta turen, Förhållanden (vind, dagsljus,
 * skyddsområden) och sist Längs vägen. Passagerna står före knappen med flit:
 * den som startar turen ska ha sett dem.
 *
 * Säkerhetslogiken är oförändrad: kvalitetsbesked, orimlig omväg, saknad
 * rutt och passager räknas exakt som förut. Varningar och felbesked visas i
 * sin helhet. Det som blev kortare är förklaringarna, som nu ligger bakom ett
 * tryck: kvalitetsraden, passagerna och (i andra komponenter) vinden och
 * ansvarstexten.
 *
 * SSR renderar sidan direkt med fågelvägen som första uppskattning.
 * Vid mount anropas /api/route/calculate (maxDuration 300 s) asynkront.
 * När svaret kommer ritas sjöleden och tiderna räknas om.
 */

import { useState, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import Link from 'next/link'
import PlaneraMap from './PlaneraMapDynamic'
import LangsVagen, { type LangsPost } from './LangsVagen'
import { estimateTravelTime, marginalFor, FARTSTEG, MARGINAL, type BoatProfile } from '@/lib/routeTime'
import { useEgenFart } from '@/lib/egenFart'
import Icon from '@/components/Icon'
import { REGISTRET_HAMTAT, datumText, gallerDen, idagISverige, omradeText, skyddsomradeRubrik, skyddsomradeSammanfattning, type SkyddsomradeForKlient } from '@/lib/skyddsomradeText'
import { passageRubrik, passageSammanfattning, passageUppmaning, hojdBesked, type PassageRad, type Brouppgift } from '@/lib/passageText'
import { FORVALD_HOJD_M, HOJDSTEG, HOJDMARGINAL_M, forLagaBroar, valjVag } from '@/lib/batHojd'
import { useEgenHojd } from '@/lib/egenHojd'
import { useDagsljus } from './PlaneraDagsljus'
import { ViaKontext, viaSok } from './viaKontext'
import { useDragbartArk } from './dragbartArk'
import { glomRutten, tasSkrollForRutt } from '@/lib/franRutt'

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
  key?: string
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
  /** Vinden på en rad (VindRad), renderad av sidan. */
  vind?: ReactNode
  /** Starta turen och de fyra rutorna (RuttHandlingar). */
  handlingar: ReactNode
  /** Öarna och stoppen längs vägen, i ruttordning (listan under kartan). */
  poster: LangsPost[]
  intressen: string[]
  /** Ansvarsraden och sidfoten. */
  fot: ReactNode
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
  | 'landlocked' | 'same_harbour' | 'disconnected_water'

export default function PlaneraRouteSection({
  startLat, startLng, startName,
  endLat, endLng, endName,
  stops,
  haversineDistKm,
  routeId,
  vind,
  handlingar,
  poster,
  intressen,
  fot,
}: Props) {
  const [seaPath, setSeaPath] = useState<[number, number][] | null>(null)
  const [routeKm, setRouteKm] = useState(haversineDistKm)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [quality, setQuality] = useState<RouteQuality | null>(null)
  const [reason, setReason] = useState<UnavailableReason | null>(null)
  // Passager med känd djup- eller höjdbegränsning som rutten går igenom.
  const [passager, setPassager] = useState<PassageRad[]>([])
  // Den gröna raden visar bara rubriken tills man trycker på den (2026-12-10,
  // Tom valde punkt 6). Varningar och felbesked visas alltid i sin helhet.
  const [visaKvalitetText, setVisaKvalitetText] = useState(false)
  const [visaPassager, setVisaPassager] = useState(false)
  // Områden med tillträdesförbud inom en kilometer från rutten (2026-12-28).
  const [skyddsomraden, setSkyddsomraden] = useState<SkyddsomradeForKlient[]>([])
  const [visaSkydd, setVisaSkydd] = useState(false)
  // "Visa på kartan" för ett område i listan. nr ökar för varje tryck.
  const [skyddPaKartan, setSkyddPaKartan] = useState<{ nr: number; index: number } | null>(null)
  const [batt, setBatt] = useState<BoatProfile>('segel')
  // Farten per båttyp, användarens egen om den är inställd (src/lib/egenFart.ts).
  const [fart, sattFart] = useEgenFart()
  // Båtens höjd över vattnet, och ruttens andra vägar för båtar som inte går
  // under en bro på den vanliga (src/lib/hojdvarianter.ts). Valet görs här i
  // webbläsaren, så ett byte mellan segel, motor och kajak ritar om direkt.
  const [hojd, sattHojd] = useEgenHojd()
  type Hojdsteg = { over: number; path: [number, number][] | null; passager: PassageRad[]; skyddsomraden: SkyddsomradeForKlient[] }
  const [hojdsteg, setHojdsteg] = useState<Hojdsteg[]>([])
  const [visaFart, setVisaFart] = useState(false)
  // Panelen går att dra ner så att kartan fyller skärmen (dragbartArk.ts).
  const arkRef = useRef<HTMLDivElement>(null)
  const titelRef = useRef<HTMLHeadingElement>(null)
  const { lage, satt: sattArk, tackt } = useDragbartArk(arkRef, titelRef)

  // ── Stopp i rutten (2026-12-12, Max punkt 3, Tom: "Direkt, lägg till med
  // plus") ──────────────────────────────────────────────────────────────────
  // Rutten börjar direkt från start till mål (ovan). Plus på ett stopp i
  // listan lägger till det, minus tar bort det, och sjöleden räknas om via de
  // valda stoppen i ruttordning (/api/route/via). Valet sparas bara i adressen
  // (?via=), inte i databasen.
  //
  // Båtens höjd (2026-12-30): höjden skickas med, och servern lägger vägen så
  // att båten går under fasta broar (src/lib/hojdsokning.ts). hojd i svaret
  // säger vilka broar som undveks, eller att ingen sådan väg hittades.
  // forHojdM är höjden svaret räknades för: ändras höjden räknas vägen om.
  // ejRaknad: servern hann inte räkna om vägen för höjden.
  type HojdSvar = null | { batHojdM: number; ingenVag: true } | { batHojdM: number; ejRaknad: true } | { batHojdM: number; undvikna: Brouppgift[]; vanligKm: number; okandaBroar?: number }
  type ViaRutt = { path: [number, number][]; quality: RouteQuality; passager: typeof passager; skyddsomraden: SkyddsomradeForKlient[]; hojd: HojdSvar; forHojdM: number }
  const [valda, setValda] = useState<string[]>([])
  const [via, setVia] = useState<ViaRutt | null>(null)
  // Den direkta vägen räknad för båtens höjd, när rutten inte är ett
  // färdigräknat hamnpar och därför saknar steg (hojdsteg är tom).
  const [direkt, setDirekt] = useState<ViaRutt | null>(null)
  // Höjden som det senaste försöket att räkna om för båtens höjd misslyckades
  // för, och om det var för många anrop. Då sägs det rakt ut, och samma fråga
  // ställs inte en gång till förrän något har ändrats.
  const [hojdFel, setHojdFel] = useState<{ hojd: number; forManga: boolean } | null>(null)
  const [laddar, setLaddar] = useState<string | null>(null)
  const [fel, setFel] = useState<{ key: string; text: string } | null>(null)
  const anrop = useRef(0)

  const skrivAdress = (keys: string[]) => {
    try {
      const url = new URL(window.location.href)
      const via = new URLSearchParams(viaSok(keys)).get('via')
      if (via) url.searchParams.set('via', via)
      else url.searchParams.delete('via')
      window.history.replaceState(window.history.state, '', url)
    } catch { /* adressen är bara en bekvämlighet */ }
  }

  /** Vägen genom stoppen (inga stopp: den direkta) för båtens höjd just nu. */
  async function hamtaVag(stopp: Array<{ lat: number; lng: number }>, batHojdM: number): Promise<{ status: number; svar: ViaRutt | null; ejNadd: boolean }> {
    const r = await fetch('/api/route/via', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ startLat, startLng, endLat, endLng, via: stopp, batHojdM }),
    })
    const data = await r.json().catch(() => null) as
      | { ok: true; path: [number, number][]; quality: RouteQuality; passager?: ViaRutt['passager']; skyddsomraden?: SkyddsomradeForKlient[]; hojd?: HojdSvar }
      | { ok: false; ejNaddStopp: number }
      | null
    if (r.ok && data && data.ok && Array.isArray(data.path) && data.path.length > 1) {
      return { status: r.status, ejNadd: false, svar: { path: data.path, quality: data.quality, passager: Array.isArray(data.passager) ? data.passager : [], skyddsomraden: Array.isArray(data.skyddsomraden) ? data.skyddsomraden : [], hojd: data.hojd ?? null, forHojdM: batHojdM } }
    }
    return { status: r.status, svar: null, ejNadd: !!data && data.ok === false }
  }

  async function raknaVia(nyaKeys: string[], key: string) {
    // Alltid i ruttordning: listan är sorterad från start till mål.
    const ordnade = poster.filter(p => p.stopp && nyaKeys.includes(p.key))
    if (ordnade.length === 0) {
      anrop.current++
      setValda([]); setVia(null); setLaddar(null); setHojdFel(null); skrivAdress([])
      return
    }
    const id = ++anrop.current
    setLaddar(key)
    setFel(null)
    // Ett nytt val av stopp är en ny fråga: ett gammalt fel för höjden gäller inte den.
    if (key !== '__hojd') setHojdFel(null)
    try {
      const { status: kod, svar, ejNadd } = await hamtaVag(ordnade.map(p => ({ lat: p.stopp!.lat, lng: p.stopp!.lng })), hojd[batt])
      if (id !== anrop.current) return
      if (svar) {
        const keys = ordnade.map(p => p.key)
        setValda(keys)
        setVia(svar)
        setHojdFel(null)
        skrivAdress(keys)
      } else if (key === '__hojd') {
        // Felet för höjden står i beskedet om höjden, inte på en rad i listan.
        setHojdFel({ hojd: hojd[batt], forManga: kod === 429 })
      } else {
        // Rutten står kvar som den var före trycket.
        setFel({
          key,
          text: kod === 429
            ? 'För många försök just nu. Vänta en minut och försök igen.'
            : ejNadd
              ? 'Vi hittar ingen sjöväg via det här stoppet.'
              : 'Det gick inte att räkna om rutten. Försök igen.',
        })
      }
    } catch {
      if (id !== anrop.current) return
      if (key === '__hojd') setHojdFel({ hojd: hojd[batt], forManga: false })
      else setFel({ key, text: 'Det gick inte att räkna om rutten. Försök igen.' })
    } finally {
      if (id === anrop.current) setLaddar(null)
    }
  }

  const vaxla = (key: string) => {
    const nya = valda.includes(key) ? valda.filter(k => k !== key) : [...valda, key]
    raknaVia(nya, key)
  }

  // Tillbaka från en ö- eller platssida (Tom 2026-12-13): hamna på samma
  // ställe i listan som när man lämnade rutten. Två bildrutor väntar in
  // listan och kartan innan sidan skrollas.
  useEffect(() => {
    glomRutten()
    const lage = tasSkrollForRutt(window.location.pathname)
    if (lage === null) return
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (lage.y) window.scrollTo({ top: lage.y, behavior: 'instant' as ScrollBehavior })
      // På dator skrollar panelen till höger, inte sidan.
      const ark = document.querySelector('.rv-ark')
      if (lage.ark && ark) ark.scrollTop = lage.ark
    }))
  }, [])

  // Stopp i adressen (?via=id,id) läggs till när sidan öppnas.
  useEffect(() => {
    const ids = new URLSearchParams(window.location.search).get('via')
    if (!ids) return
    const keys = ids.split(',').map(i => `s-${i.trim()}`).filter(k => poster.some(p => p.key === k && p.stopp))
    if (keys.length > 0) raknaVia(keys, '__adress')
  // Läses en gång när sidan öppnas.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const viaAktiv = valda.length > 0 && via !== null
  const batHojd = hojd[batt]
  // Tre källor till en väg för båtens höjd:
  //  - ett färdigräknat hamnpar har sina vägar som steg i svaret (stegVag),
  //  - en väg med stopp räknas för höjden vid anropet (via),
  //  - en direkt väg utan steg räknas för höjden vid anropet (direkt).
  const { visas: stegVag, ingenVag: stegUtanVag } = viaAktiv ? { visas: null, ingenVag: false } : valjVag(hojdsteg, batHojd)
  // Svaret som är räknat vid anropet, om det gäller för höjden som är vald nu.
  const anropad = viaAktiv ? via : hojdsteg.length === 0 ? direkt : null
  const hojdSvar: HojdSvar = anropad && anropad.forHojdM === batHojd ? anropad.hojd : null
  const direktVag = !viaAktiv && !stegVag && direkt && hojdSvar && 'undvikna' in hojdSvar ? direkt : null
  const visadPath = viaAktiv ? via.path : stegVag ? stegVag.path : direktVag ? direktVag.path : seaPath
  const visadQuality = viaAktiv ? via.quality : direktVag ? direktVag.quality : quality
  const visadPassager = viaAktiv ? via.passager : stegVag ? stegVag.passager : direktVag ? direktVag.passager : passager
  const visadSkydd = viaAktiv ? via.skyddsomraden : stegVag ? stegVag.skyddsomraden : direktVag ? direktVag.skyddsomraden : skyddsomraden
  const visadKm = viaAktiv ? Math.max(1, Math.round(pathKm(via.path)))
    : stegVag ? Math.max(1, Math.round(pathKm(stegVag.path!)))
    : direktVag ? Math.max(1, Math.round(pathKm(direktVag.path)))
    : routeKm
  // Sträckan för vägen som inte tar hänsyn till höjden, när den visade är lagd om. Annars null.
  const vanligKm = stegVag ? routeKm
    : hojdSvar && 'undvikna' in hojdSvar ? Math.max(1, Math.round(hojdSvar.vanligKm))
    : null
  const forLaga = forLagaBroar(visadPassager, batHojd)
  const ingenVag = stegUtanVag || (hojdSvar !== null && 'ingenVag' in hojdSvar)
  // En väg räknad vid anropet gäller för en höjd. Behöver den räknas om för
  // höjden som är vald nu? Ja om den är lagd om eller saknade väg för en annan
  // höjd, eller om båten inte går under en bro på den. forHojdM hindrar att
  // samma fråga ställs två gånger.
  const behoverHojdvag = status === 'ready' && (
    viaAktiv
      ? via.forHojdM !== batHojd && (via.hojd !== null || forLaga.length > 0)
      : hojdsteg.length === 0 && !!seaPath && seaPath.length > 1 && quality !== 'unavailable' &&
        (direkt ? direkt.forHojdM !== batHojd && (direkt.hojd !== null || forLagaBroar(passager, batHojd).length > 0)
                : forLagaBroar(passager, batHojd).length > 0)
  )
  // Väntar sidan på en väg för höjden? Då är linjen på kartan räknad för en annan höjd.
  const vantarPaHojd = behoverHojdvag && hojdFel?.hojd !== batHojd
  useEffect(() => {
    if (!vantarPaHojd) return
    // Något räknas just nu: vänta tills det är klart, och fråga sedan för
    // höjden som gäller då. Annars skulle det här anropet ta över ett stopp
    // som räknas, och stoppet försvinna utan besked.
    if (laddar !== null) return
    // Väntar en halv sekund: den som stegar höjden i panelen ska inte ge ett anrop per tryck.
    const t = setTimeout(() => {
      if (viaAktiv) { raknaVia(valda, '__hojd'); return }
      const id = ++anrop.current
      setLaddar('__hojd')
      hamtaVag([], batHojd)
        .then(({ status: kod, svar }) => { if (id !== anrop.current) return; if (svar) { setDirekt(svar); setHojdFel(null) } else setHojdFel({ hojd: batHojd, forManga: kod === 429 }) })
        .catch(() => { if (id === anrop.current) setHojdFel({ hojd: batHojd, forManga: false }) })
        .finally(() => { if (id === anrop.current) setLaddar(null) })
    }, 500)
    return () => clearTimeout(t)
  // raknaVia och hamtaVag läser läget när de körs.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vantarPaHojd, batHojd, viaAktiv, laddar])
  // Medan vägen räknas om för höjden sägs ingenting: annars stod en varning
  // om bron där en sekund, för en väg som strax byts ut.
  // Gick omräkningen inte sägs det rakt ut.
  const hojdRad = status !== 'ready' || visadQuality === 'unavailable' || vantarPaHojd || laddar === '__hojd' ? null : hojdBesked({
    batHojdM: batHojd, marginalM: HOJDMARGINAL_M, forLaga,
    undvikna: stegVag ? forLagaBroar(passager, batHojd) : hojdSvar && 'undvikna' in hojdSvar ? hojdSvar.undvikna : [],
    ingenVag,
    // Skillnaden mellan sträckorna så som de står på sidan, i hela kilometer.
    kmLangre: vanligKm !== null ? visadKm - vanligKm : null,
    ejRaknad: behoverHojdvag && hojdFel ? (hojdFel.forManga ? 'forManga' : 'fel') : hojdSvar !== null && 'ejRaknad' in hojdSvar ? 'tid' : false,
    medStopp: viaAktiv,
    okandaBroar: hojdSvar && 'undvikna' in hojdSvar ? hojdSvar.okandaBroar ?? 0 : 0,
  })
  // Höjden står bara ut där den spelar roll: när en bro finns på någon av vägarna.
  const hojdSpelarRoll = hojdsteg.length > 0 || visadPassager.some(p => p.segelfriHojdM != null) || passager.some(p => p.segelfriHojdM != null)
  // Fågelvägen via de valda stoppen, för omvägskvoten nedan.
  const fagelKm = viaAktiv
    ? pathKm([
        [startLat, startLng],
        ...poster.filter(p => p.stopp && valda.includes(p.key)).map(p => [p.stopp!.lat, p.stopp!.lng] as [number, number]),
        [endLat, endLng],
      ])
    : haversineDistKm
  // Plus visas inte när det inte finns någon sjöväg att lägga stopp på.
  const kanLaggaTill = !(status === 'error' || (status === 'ready' && (quality === 'unavailable' || !seaPath || seaPath.length < 2)))

  // ── Fetch route ─────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false

    fetch('/api/route/calculate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      // routeId skickas så API:n kan läsa/skriva DB-cache (2026-05-23 P2)
      body: JSON.stringify({ startLat, startLng, endLat, endLng, routeId }),
    })
      .then(r => r.ok ? r.json() as Promise<{ path: [number, number][] | null; quality?: RouteQuality; validated?: boolean; confidence?: number; reason?: UnavailableReason | null; skyddsomraden?: SkyddsomradeForKlient[]; hojdsteg?: Hojdsteg[]; passager?: Array<{ namn: string; maxDjupM: number | null; segelfriHojdM: number | null }> }> : Promise.reject(r.status))
      .then(data => {
        if (cancelled) return
        // path kan vara null när quality === 'unavailable' — då rendrar vi
        // EmptyState istället för polyline. Tid/bränsle hide:as automatiskt.
        setSeaPath(data.path)
        setPassager(Array.isArray(data.passager) ? data.passager : [])
        setSkyddsomraden(Array.isArray(data.skyddsomraden) ? data.skyddsomraden : [])
        setHojdsteg(Array.isArray(data.hojdsteg) ? data.hojdsteg : [])
        setDirekt(null)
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
    status === 'ready' && fagelKm > 0.5 && visadKm > 0
      ? visadKm / fagelKm
      : null
  // En väg som är lagd om för båtens höjd är längre med flit, och höjdbeskedet
  // säger varför. Då avgör ruttens vanliga väg om varningen visas. MÄTT
  // 2026-12-30: annars fick 11 rutter varningen bara av höjdvarianten.
  // Talen i varningen är den visade vägens, samma som står på sidan.
  const orimligOmvag = omvagsKvot !== null && (vanligKm !== null ? vanligKm / fagelKm : omvagsKvot) > OMVAG_TROSKEL

  const qualityBanner = ((): { tone: 'success' | 'warning' | 'danger' | 'info'; label: string; desc: string } | null => {
    if (status !== 'ready' || !visadQuality) return null
    // Orimlig omväg går FÖRE kvalitetsgrenen. En så lång väg är oftast inte
    // den en båt faktiskt tar, och då ska sidan säga det i stället för att
    // sätta en grön bock på den.
    if (orimligOmvag && (visadQuality === 'precomputed' || visadQuality === 'grid')) {
      const kvot = omvagsKvot!.toFixed(1).replace('.', ',')
      return {
        tone: 'warning' as const,
        label: 'Ovanligt lång omväg: stäm av mot sjökort',
        desc: `Sjövägen vi hittat är ${kvot} gånger längre än fågelvägen${viaAktiv ? ' via stoppen' : ''} (${Math.round(visadKm)} km mot ${Math.round(fagelKm)} km). En så stor omväg beror oftast på att vår kustlinjedata stängt en passage som i verkligheten är farbar. Använd den inte som planeringsunderlag utan att stämma av mot sjökort.`,
      }
    }
    // 2026-12-24 (kort de47716f): en etikett och en text för båda slagen av
    // räknad sjöväg, och inget löfte om att linjen aldrig går över land.
    // Förut stod det "Verifierad sjöled" och "korsar inte land" på de
    // färdigräknade rutterna, och "kontrollerad mot kustlinjen" på dem som
    // räknas i stunden. Löftena skrevs in 2026-08-03 och 08-04: rutterna hade
    // räknats om, och den tidens kontroll (20 prov per delsträcka och prov
    // var 30:e meter) gav 0 underkända. MÄTT 2026-12-24 mot OpenStreetMaps
    // vattenytor (scripts/kontrollera-rutter-mot-kustlinje.ts, prov var 5:e
    // meter):
    //   - av de 448 färdigräknade linjer som lämnas ut går 110 över land i
    //     fyra trånga passager, som mest 222 m, och 118 har landbitar på 5
    //     till 20 m utanför passagerna,
    //   - av fem rutter räknade i stunden går tre över land i Baggensstäket
    //     och Knapens hål, som mest 208 m.
    // Skriv inte tillbaka ett löfte om land här förrän kontrollen ovan går
    // igenom med --strikt och --min=5, och rutterna som räknas i stunden är
    // provade på samma sätt. Ansvarsraden längst ner på sidan
    // (RouteDisclaimer) säger redan att rutten är ett förslag.
    if (visadQuality === 'precomputed' || visadQuality === 'grid') {
      return { tone: 'success' as const, label: 'Beräknad sjöled', desc: 'Linjen visar vägen i stora drag. I trånga sund och nära land kan den ligga fel. Navigera efter sjökort.' }
    }
    if (visadQuality === 'waypoint') {
      return { tone: 'warning' as const, label: 'Approximerad rutt (streckad linje)', desc: 'Grov sjöled via huvudleder. Streckad linje signalerar att rutten är preliminär, verifiera mot sjökort innan avgång.' }
    }
    // 2026-08-05: kommentaren här sa tidigare att 'unavailable' aldrig
    // returneras från API:t. Det stämde inte — Stadshuskajen→Sandhamn ger
    // unavailable, mätt i produktion. Följden var att en rutt UTAN linje på
    // kartan fick etiketten "Approximerad rutt", alltså ett påstående om att
    // en ungefärlig sjöled fanns. Det är sämre än tystnad.
    if (visadQuality === 'unavailable') {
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
        // 2026-12-16: Nacka Strand → Hammarby Sjöstad ritades in i fel vik.
        // Se vidAvskiltVatten i lib/landMask.ts.
        disconnected_water: {
          label: 'Vi kan inte rita vägen ända fram till hamnen',
          desc: 'Hamnen ligger vid ett vatten som inte hänger ihop med resten av skärgården i vår kustlinjedata, troligen för att en smal kanal eller ett sund saknas där. En beräknad linje hade slutat i fel vik, så vi ritar ingen. Följ sjökort hela vägen fram.',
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
      // Avskilt vatten är en lucka i vår data, inte ett besked om att
      // sträckan saknar sjöväg. Därför orange, inte röd.
      const tone: 'info' | 'warning' | 'danger' =
        reason === 'lock_required' || reason === 'landlocked' || reason === 'same_harbour' ? 'info'
          : reason === 'disconnected_water' ? 'warning' : 'danger'
      return { tone, label: t.label, desc: t.desc }
    }

    // Okänd kvalitet — behandlas som preliminär.
    return {
      tone: 'warning' as const,
      label: 'Approximerad rutt',
      desc: 'Preliminär sjöled. Verifiera mot sjökort innan avgång.',
    }
  })()

  const dagsljus = useDagsljus(status === 'ready' ? visadKm : 0, endLat, endLng, fart)
  const visaTider = (status === 'ready' && visadQuality !== 'unavailable') || status === 'loading'
  const harSjovag = status === 'ready' && visadQuality !== 'unavailable' && !!visadPath && visadPath.length > 1
  const godkand = qualityBanner?.tone === 'success'

  const toneFarg = (tone: 'success' | 'warning' | 'danger' | 'info') =>
    tone === 'success' ? 'var(--ok)' : tone === 'danger' ? '#b3352f' : tone === 'info' ? '#1e5c82' : '#a4561e'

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

  // Passagerna och broarna på en rad: antal och de snävaste gränserna (orden
  // står i src/lib/passageText.ts). Hela listan, med samma ord som förut
  // ("skyltat", "vid stängd bro", brons öppettider), bakom ett tryck.
  const passageRad = passageSammanfattning(visadPassager)

  const senast = status === 'ready' ? dagsljus?.senast[batt] : undefined
  // vantarPaHojd: linjen är räknad för en annan höjd och byts strax ut.
  const raknar = status === 'loading' || laddar !== null || vantarPaHojd
  const tidStil: CSSProperties = { opacity: raknar ? 0.45 : 1, transition: 'opacity .2s' }

  return (
    <div className="rv">
      <style>{RV_CSS}</style>
      <div className="rv-grid under-klockan">
        <div className="rv-karta" style={tackt === null ? undefined : { '--karta-pill-lyft': `${tackt}px` } as CSSProperties}>
          <div className="rv-kartyta">
            <PlaneraMap
              startLat={startLat} startLng={startLng} startName={startName}
              endLat={endLat} endLng={endLng} endName={endName}
              stops={stops}
              seaPath={visadPath}
              quality={visadQuality}
              valda={viaAktiv ? valda : []}
              skyddsomraden={status === 'ready' ? visadSkydd : undefined}
              visaSkydd={skyddPaKartan}
              luftTopp={44}
              tackt={tackt ?? 0}
            />
          </div>
          {/* Tillbaka-knappen ligger som en glasknapp ovanpå kartan. */}
          <div className="rv-glas">
            <Link href="/planera" prefetch={false} aria-label="Tillbaka till rutter" style={{
              width: 44, height: 44, borderRadius: '50%',
              background: 'var(--white)',
              boxShadow: '0 2px 10px rgba(0,30,50,0.18)', color: 'var(--txt)',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'auto',
            }}>
              <Icon name="chevronLeft" size={18} stroke={2.4} />
            </Link>
          </div>
        </div>

        <div className="rv-ark" ref={arkRef} data-lage={lage} onClick={lage === 'karta' ? () => sattArk('start') : undefined}>
          <button
            type="button"
            className="rv-handtag"
            aria-label={lage === 'karta' ? 'Visa rutten' : 'Visa hela kartan'}
            onClick={e => {
              e.stopPropagation()
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
              sattArk(lage === 'karta' ? 'start' : 'karta')
            }}
          />

          <h1 ref={titelRef} style={{
            fontFamily: SERIF, fontSize: 27, lineHeight: 1.12, fontWeight: 700,
            color: 'var(--txt)', margin: 0, letterSpacing: '-0.02em',
          }}>
            {startName} <span style={{ color: 'var(--acc)' }}>→</span> {endName}
          </h1>

          {/* Allt under namnet göms när kartan fyller skärmen, också för tangentbord och uppläsare. */}
          <div className="rv-innehall">
          {/* Ruttens kvalitet och antal stopp på en rad. */}
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px 8px', marginTop: 6, fontSize: 13.5, color: 'var(--txt3)' }}>
            {/* Sträckan står bland siffrorna under. När de är dolda (ingen sjöväg) står fågelvägen här. */}
            {!visaTider && <span>~{haversineDistKm} km fågelväg</span>}
            {viaAktiv && <span>Via {valda.length} stopp</span>}
            {raknar && (
              <>
                {viaAktiv && <span aria-hidden>·</span>}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--sea)' }}>
                  <svg viewBox="0 0 24 24" style={{ width: 13, height: 13, animation: 'planera-spin 0.9s linear infinite' }} fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
                    <path strokeLinecap="round" d="M12 2a10 10 0 0 1 10 10" />
                  </svg>
                  Beräknar sjöled…
                </span>
              </>
            )}
            {/* Bocken döljs när båten inte går under en bro på vägen: sjövägen
                är rätt räknad, men ihop med den röda varningen säger den emot sig. */}
            {godkand && qualityBanner && !raknar && hojdRad?.ton !== 'danger' && (
              <>
                {viaAktiv && <span aria-hidden>·</span>}
                <button
                  type="button"
                  onClick={() => setVisaKvalitetText(v => !v)}
                  aria-expanded={visaKvalitetText}
                  style={{
                    all: 'unset', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4,
                    color: toneFarg('success'), fontWeight: 600,
                  }}
                >
                  <Icon name="check" size={14} stroke={2.6} /> {qualityBanner.label}
                  <span style={{ color: 'var(--txt3)', display: 'inline-flex', marginLeft: 2 }}><Icon name="info" size={13} stroke={2} /></span>
                </button>
              </>
            )}
          </div>
          {godkand && visaKvalitetText && qualityBanner && (
            <p style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--txt2)', margin: '8px 0 0' }}>
              {qualityBanner.desc}
            </p>
          )}

          {/* Varningar och felbesked: alltid hela texten. */}
          {qualityBanner && !godkand && (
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
              borderRadius: 14, padding: '10px 14px', marginTop: 14,
              fontSize: 12.5,
              color: toneFarg(qualityBanner.tone),
            }}>
              <ToneIkon tone={qualityBanner.tone} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, marginBottom: 2 }}>{qualityBanner.label}</div>
                <div style={{ opacity: 0.85, lineHeight: 1.45 }}>{qualityBanner.desc}</div>
              </div>
            </div>
          )}

          {/* Restid, avgå senast och sträcka. Döljs när ingen säker
              vattenrutt finns: missledande att visa exakt tid på en väg vi
              inte har. Under beräkningen visas fågelvägens tid, nedtonad. */}
          {visaTider && (
            <>
              <div style={{ marginTop: 14 }}>
                <Segment val={batt} setVal={setBatt} />
              </div>
              {/* Båtens höjd, direkt under valet av båt så att beskedet syns utan
                  att bläddra: antingen är rutten lagd om för att båten inte går
                  under en bro på närmaste vägen, eller så går den inte under en
                  bro på vägen som visas. Se hojdBesked i passageText.ts. */}
              {hojdRad && (
                <div role={hojdRad.ton === 'danger' ? 'alert' : undefined} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 10,
                  background: hojdRad.ton === 'danger' ? 'rgba(198,64,64,0.08)' : 'rgba(30,92,130,0.08)',
                  border: `1px solid ${hojdRad.ton === 'danger' ? 'rgba(198,64,64,0.26)' : 'rgba(30,92,130,0.24)'}`,
                  borderRadius: 14, padding: '10px 14px', marginTop: 14, fontSize: 14,
                  // Temats egna textfärger: de fasta färgerna i toneFarg MÄTTES 2026-12-30
                  // till 2,2:1 mot den mörka ytan.
                  color: hojdRad.ton === 'danger' ? 'var(--red-text)' : 'var(--sea)',
                }}>
                  <ToneIkon tone={hojdRad.ton} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, marginBottom: 2 }}>{hojdRad.rubrik}</div>
                    <div style={{ lineHeight: 1.45 }}>
                      {hojdRad.text}{' '}
                      <button type="button" onClick={() => setVisaFart(true)} style={{ all: 'unset', cursor: 'pointer', fontWeight: 650, textDecoration: 'underline' }}>Ändra höjd</button>
                    </div>
                  </div>
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr 1fr', marginTop: 14, color: 'var(--txt)' }}>
                <div style={tidStil}>
                  <Tid p={batt} km={visadKm} knop={fart[batt]} />
                  {/* Farten står ihop med restiden, så att siffran går att
                      räkna efter, och den går att ändra till sin egen båts. */}
                  <button
                    type="button"
                    onClick={() => setVisaFart(o => !o)}
                    aria-expanded={visaFart}
                    style={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', display: 'flex', flexWrap: 'wrap', columnGap: 6, padding: '6px 0 4px', fontSize: 12, fontWeight: 500, color: 'var(--txt3)' }}
                  >
                    {/* Två hela bitar: på en smal skärm hamnar "Ändra" på egen rad i stället för att texten bryts mitt i. */}
                    <span style={{ whiteSpace: 'nowrap' }}>Restid i {komma(fart[batt])} knop</span>
                    {hojdSpelarRoll && <span style={{ whiteSpace: 'nowrap' }}>Höjd {komma(hojd[batt])} m</span>}
                    <span style={{ whiteSpace: 'nowrap', color: 'var(--sea)', fontWeight: 650 }}>{visaFart ? 'Klar' : 'Ändra'}</span>
                  </button>
                </div>
                <div style={{ paddingLeft: 14, borderLeft: '1px solid rgba(0,30,50,0.08)' }}>
                  {senast && !senast.ok ? (
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#a4561e', lineHeight: 1.2, minHeight: 30, display: 'flex', alignItems: 'center' }}>{senast.text}</div>
                  ) : (
                    <div style={{ ...SIFFROR, fontSize: 28, fontWeight: 700, lineHeight: 1 }}>{senast?.text ?? <span style={{ opacity: 0.25 }}>–</span>}</div>
                  )}
                  <div style={ETIKETT}>Avgå senast{senast?.ok && dagsljus?.imorgon ? ' i morgon' : ''}</div>
                </div>
                <div style={{ paddingLeft: 14, borderLeft: '1px solid rgba(0,30,50,0.08)' }}>
                  <div style={{ ...SIFFROR, ...tidStil, fontSize: 28, fontWeight: 700, lineHeight: 1 }}>
                    {harSjovag ? visadKm : `~${haversineDistKm}`}<span style={ENHET}> km</span>
                  </div>
                  {/* Till sjöss räknar man i nautiska mil (1 852 m). */}
                  <div style={ETIKETT}>{harSjovag ? `${Math.round(visadKm / 1.852)} nautiska mil` : 'Fågelväg'}</div>
                </div>
              </div>
              {visaFart && (
                <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 14, background: 'rgba(30,92,130,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 650, color: 'var(--txt)' }}>Din fart med {BATT_NAMN[batt]}</span>
                    <Stegknapp tecken="−" namn="Lägre fart" av={fart[batt] <= FARTSTEG[batt].min} tryck={() => sattFart(batt, fart[batt] - FARTSTEG[batt].steg)} />
                    <span aria-live="polite" style={{ ...SIFFROR, minWidth: 74, textAlign: 'center', fontSize: 18, fontWeight: 700, color: 'var(--txt)' }}>
                      {komma(fart[batt])} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--txt3)', letterSpacing: 0 }}>knop</span>
                    </span>
                    <Stegknapp tecken="+" namn="Högre fart" av={fart[batt] >= FARTSTEG[batt].max} tryck={() => sattFart(batt, fart[batt] + FARTSTEG[batt].steg)} />
                  </div>
                  <div style={{ ...ETIKETT, lineHeight: 1.45 }}>
                    Restiden är sträckan delad med farten. Ställ in den fart din båt brukar hålla. Den sparas på den här enheten.
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(0,30,50,0.08)' }}>
                    <span style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 650, color: 'var(--txt)' }}>Båtens höjd över vattnet</span>
                    <Stegknapp tecken="−" namn="Lägre båt" av={hojd[batt] <= HOJDSTEG[batt].min} tryck={() => sattHojd(batt, hojd[batt] - HOJDSTEG[batt].steg)} />
                    <span aria-live="polite" style={{ ...SIFFROR, minWidth: 74, textAlign: 'center', fontSize: 18, fontWeight: 700, color: 'var(--txt)' }}>
                      {komma(hojd[batt])} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--txt3)', letterSpacing: 0 }}>m</span>
                    </span>
                    <Stegknapp tecken="+" namn="Högre båt" av={hojd[batt] >= HOJDSTEG[batt].max} tryck={() => sattHojd(batt, hojd[batt] + HOJDSTEG[batt].steg)} />
                  </div>
                  <div style={{ ...ETIKETT, lineHeight: 1.45 }}>
                    Vi räknar med {komma(HOJDMARGINAL_M)} m till godo under fasta broar.{' '}
                    {hojd[batt] === FORVALD_HOJD_M[batt]
                      ? `Höjden är ett förval för ${BATT_NAMN[batt]}. Ställ in din egen båts, från vattenytan till högsta punkten.`
                      : 'Mät från vattenytan till båtens högsta punkt. Höjden sparas på den här enheten.'}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Passager. Rasteriseringen kan bara säga vatten eller land, aldrig
              "farbar men bara till 2 meters djupgående". Den här raden säger
              det rakt ut, med de snävaste gränserna synliga direkt. */}
          {status === 'ready' && visadPassager.length > 0 && (
            <div style={{
              marginTop: 14, borderRadius: 16,
              background: 'rgba(232,146,74,0.10)', border: '1px solid rgba(232,146,74,0.28)',
            }}>
              <button
                type="button"
                onClick={() => setVisaPassager(o => !o)}
                aria-expanded={visaPassager}
                style={{
                  all: 'unset', boxSizing: 'border-box', cursor: 'pointer', width: '100%',
                  display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px',
                }}
              >
                <span style={{ color: '#a4561e', display: 'inline-flex' }}><Icon name="warning" size={18} stroke={2.2} /></span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--txt)' }}>
                    {passageRubrik(visadPassager)}
                  </span>
                  {passageRad && (
                    <span style={{ display: 'block', fontSize: 12.5, color: 'var(--txt2)' }}>{passageRad}</span>
                  )}
                </span>
                <span style={{ color: 'var(--txt3)', display: 'inline-flex', transform: visaPassager ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}>
                  <Icon name="chevronRight" size={18} />
                </span>
              </button>
              {visaPassager && (
                <div style={{ padding: '0 14px 12px 44px', fontSize: 13, lineHeight: 1.5, color: 'var(--txt2)' }}>
                  {visadPassager.map(p => {
                    const bitar: string[] = []
                    // "skyltat" när siffran är den anslagna gränsen på plats.
                    // Utan ordet läser man den som ett lodat djup.
                    if (p.maxDjupM != null) {
                      bitar.push(`${p.skyltad ? 'skyltat ' : ''}max ${komma(p.maxDjupM)} m djupgående`)
                    }
                    // Vid öppningsbar bro gäller höjden bara när bron är STÄNGD.
                    if (p.segelfriHojdM != null) {
                      bitar.push(`segelfri höjd ${komma(p.segelfriHojdM)} m${p.oppningsbarBro ? ' vid stängd bro' : ''}`)
                    }
                    return (
                      <div key={p.namn} style={{ padding: '4px 0' }}>
                        <strong style={{ color: 'var(--txt)' }}>{p.namn}</strong>
                        {bitar.length > 0 && <>: {bitar.join(', ')}.</>}
                        {p.oppningsbarBro && (
                          <> {p.oppningsbarBro.namn} öppnas {p.oppningsbarBro.oppettider} ({p.oppningsbarBro.kontakt}).</>
                        )}
                        {p.broMedOkandHojd && (
                          <>: vi känner inte {p.namn.includes(p.broMedOkandHojd) ? 'brons' : `${p.broMedOkandHojd}s`} segelfria höjd. Läs av den i sjökortet innan du går under med mast.</>
                        )}
                        {p.anmarkning && <> {p.anmarkning}</>}
                        {forLaga.includes(p) && <strong style={{ color: 'var(--red-text)' }}> För låg för din båt ({komma(hojd[batt])} m).</strong>}
                      </div>
                    )
                  })}
                  <div style={{ marginTop: 6 }}>
                    {passageUppmaning(visadPassager)}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Går linjen genom ett skyddsområde ska det synas före Starta turen. Detaljerna står under Förhållanden. */}
          {status === 'ready' && visadSkydd.some(o => o.genom) && (
            <p role="note" style={{ margin: '12px 0 0', fontSize: 14, fontWeight: 700, lineHeight: 1.45, color: 'var(--varning)' }}>
              Linjen går genom ett skyddsområde. Läs mer under Förhållanden.
            </p>
          )}

          <div style={{ marginTop: 14 }}>
            <ViaKontext.Provider value={viaAktiv ? viaSok(valda) : ''}>{handlingar}</ViaKontext.Provider>
          </div>

          {/* Förhållanden: vinden, dagsljuset och skyddsområdena i samma kort,
              en rad var. Detaljerna ligger bakom ett tryck. */}
          {(vind || (visaTider && dagsljus) || (status === 'ready' && visadSkydd.length > 0)) && (
          <section aria-labelledby="forhallanden" style={{ marginTop: 32 }}>
            <h2 id="forhallanden" className="rv-rubrik">Förhållanden</h2>
            <div className="rv-kort">
          {vind}
          {visaTider && dagsljus && (
            <div className="rv-kortrad" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0' }}>
              <span className="rv-kortikon"><Icon name="sunrise" size={18} stroke={2} /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 14, color: 'var(--txt2)' }}>
                  <strong style={{ color: 'var(--txt)' }}>Solnedgång {dagsljus.ner}</strong>{dagsljus.imorgon ? ' i morgon' : ''}
                </span>
                {/* Marginalen (2026-12-27). Förut låg den dold i restiden, som
                    då inte stämde med farten bredvid. */}
                {senast?.ok && visadKm > 0 && (
                  <span style={{ display: 'block', fontSize: 12, lineHeight: 1.45, color: 'var(--txt3)', marginTop: 2 }}>
                    Avgå senast har {Math.round(MARGINAL * 100)} % marginal för väder, trafik och paus: {marginalFor(visadKm, batt, fart[batt]).label}.
                  </span>
                )}
              </span>
            </div>
          )}
          {/* Skyddsområden. Rutten går utanför dem, och raden säger var de
              ligger och när förbudet gäller. Samma form som passagerna: en
              rad, allt bakom ett tryck. Ytorna är ritade på kartan. Raden
              visas först när rutten är hämtad, så dagens datum läses bara i
              webbläsaren. */}
          {status === 'ready' && visadSkydd.length > 0 && (() => {
            const idag = idagISverige()
            const genom = visadSkydd.some(o => o.genom)
            return (
              <div className="rv-kortrad">
                <button
                  type="button"
                  onClick={() => setVisaSkydd(o => !o)}
                  aria-expanded={visaSkydd}
                  style={{
                    all: 'unset', boxSizing: 'border-box', cursor: 'pointer', width: '100%',
                    display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0',
                  }}
                >
                  <span className="rv-kortikon"><Icon name="bird" size={20} /></span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--txt)' }}>
                      {skyddsomradeRubrik(visadSkydd.length)}
                    </span>
                    <span style={{ display: 'block', fontSize: 12, color: 'var(--txt2)', fontWeight: genom ? 700 : 400 }}>
                      {skyddsomradeSammanfattning(visadSkydd)}
                    </span>
                  </span>
                  <span style={{ color: 'var(--txt3)', display: 'inline-flex', transform: visaSkydd ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}>
                    <Icon name="chevronRight" size={16} />
                  </span>
                </button>
                {visaSkydd && (
                  <div style={{ padding: '0 0 12px 44px', fontSize: 14, lineHeight: 1.5, color: 'var(--txt2)' }}>
                    {visadSkydd.map((o, index) => (
                      <div key={`${o.namn}-${o.fran}-${o.till}-${o.skydd}`} style={{ padding: '4px 0' }}>
                        <strong style={{ color: 'var(--txt)' }}>{o.namn}</strong>: {omradeText(o)}.{' '}
                        {gallerDen(o, idag.manad, idag.dag) ? 'Gäller i dag.' : 'Gäller inte i dag.'}
                        {o.genom && <strong style={{ color: 'var(--txt)' }}> Linjen går genom området.</strong>}
                        <button
                          type="button"
                          onClick={() => {
                            setSkyddPaKartan(f => ({ nr: (f?.nr ?? 0) + 1, index }))
                            // På mobilen ligger kartan överst på sidan: rulla dit.
                            window.scrollTo({ top: 0, behavior: 'smooth' })
                          }}
                          style={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', display: 'block', padding: '6px 0 2px', fontSize: 14, fontWeight: 650, color: 'var(--sea)' }}
                        >
                          Visa på kartan
                        </button>
                      </div>
                    ))}
                    <div style={{ marginTop: 6 }}>
                      {genom
                        ? 'Områdena är markerade på kartan. Följ skyltar på plats och aktuellt sjökort.'
                        : 'Områdena är markerade på kartan. Rutten är lagd utanför gränserna hela året, också när förbudet inte gäller. Följ skyltar på plats och aktuellt sjökort.'}
                    </div>
                    <div style={{ marginTop: 6, fontSize: 12, color: 'var(--txt3)' }}>
                      Områden inom en kilometer från rutten visas. Källa: Naturvårdsverkets register över tillträdesförbud, hämtat {datumText(REGISTRET_HAMTAT)}.
                    </div>
                  </div>
                )}
              </div>
            )
          })()}
            </div>
          </section>
          )}
          <div style={{ marginTop: 30 }}>
            <LangsVagen
              poster={poster}
              intressen={intressen}
              valda={valda}
              onVaxla={vaxla}
              laddar={laddar}
              fel={fel}
              kanLaggaTill={kanLaggaTill}
            />
          </div>
          <div style={{ marginTop: 32 }}>{fot}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Utseende ────────────────────────────────────────────────────────────────

const SANS = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', system-ui, Helvetica, Arial, sans-serif"
const SERIF = "var(--font-display), Georgia, 'Times New Roman', serif"
const SIFFROR: CSSProperties = { fontFamily: SANS, fontVariantNumeric: 'lining-nums tabular-nums', letterSpacing: '-0.03em' }
const ENHET: CSSProperties = { fontSize: 14, fontWeight: 600, color: 'var(--txt3)', letterSpacing: 0 }
const ETIKETT: CSSProperties = { fontSize: 12, color: 'var(--txt3)', marginTop: 6, fontWeight: 500 }
const BATT_NAMN: Record<BoatProfile, string> = { segel: 'segelbåt', motor: 'motorbåt', kajak: 'kajak' }
const BATAR: Array<{ p: BoatProfile; label: string }> = [
  { p: 'segel', label: 'Segel' },
  { p: 'motor', label: 'Motor' },
  { p: 'kajak', label: 'Kajak' },
]

const komma = (n: number) => String(n).replace('.', ',')

function Stegknapp({ tecken, namn, av, tryck }: { tecken: string; namn: string; av: boolean; tryck: () => void }) {
  return (
    <button type="button" aria-label={namn} disabled={av} onClick={tryck} style={{
      all: 'unset', boxSizing: 'border-box', cursor: av ? 'default' : 'pointer', width: 44, height: 44, borderRadius: 14,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      background: 'var(--white)', color: 'var(--sea)', fontSize: 24, fontWeight: 600, fontFamily: SANS,
      boxShadow: '0 1px 3px rgba(0,30,50,0.12)', opacity: av ? 0.35 : 1,
    }}>{tecken}</button>
  )
}

/** "2 h 09 min" med stora siffror och små enheter. */
function Tid({ p, km, knop }: { p: BoatProfile; km: number; knop: number }) {
  if (!(km > 0)) return <span style={{ ...SIFFROR, fontSize: 28, fontWeight: 700, opacity: 0.25 }}>–</span>
  const t = estimateTravelTime(km, p, knop)
  return (
    <span style={{ ...SIFFROR, fontSize: 28, fontWeight: 700, lineHeight: 1 }}>
      {t.hours > 0 && <>{t.hours}<span style={ENHET}> h </span></>}
      {t.hours > 0 ? String(t.minutes).padStart(2, '0') : t.minutes}
      <span style={ENHET}> min</span>
    </span>
  )
}

function Segment({ val, setVal }: { val: BoatProfile; setVal: (p: BoatProfile) => void }) {
  return (
    <div role="tablist" aria-label="Båttyp" style={{ display: 'flex', padding: 3, borderRadius: 12, gap: 2, background: 'color-mix(in srgb, var(--sea) 9%, transparent)' }}>
      {BATAR.map(b => {
        const vald = b.p === val
        return (
          <button key={b.p} type="button" role="tab" className={vald ? 'rv-batt-vald' : undefined} aria-selected={vald} onClick={() => setVal(b.p)} style={{
            all: 'unset', cursor: 'pointer', flex: 1, textAlign: 'center',
            padding: '7px 0', borderRadius: 9, fontSize: 13, fontWeight: 650, fontFamily: SANS,
            color: vald ? 'var(--sea)' : 'var(--txt3)',
            boxShadow: vald ? '0 1px 3px rgba(0,30,50,0.12)' : 'none',
          }}>
            {b.label}
          </button>
        )
      })}
    </div>
  )
}

const RV_CSS = `
@keyframes planera-spin{to{transform:rotate(360deg)}}
/* Panelens överkant i startläget: 252 px ovanför menyn, så att namnet och siffrorna syns på alla telefoner.
   lvh för kartan och svh för panelen: Safaris adressfält ska inte flytta dem när det fälls ihop. */
.rv{--ark-topp:max(45svh,calc(100svh - var(--nav-h,64px) - env(safe-area-inset-bottom,0px) - 252px));--rv-linje:color-mix(in srgb,var(--sea) 16%,transparent);background:var(--bg);min-height:100dvh;font-family:${SANS}}
.rv-grid{display:block}
.rv-karta{position:sticky;top:0;--karta-h:100lvh;--karta-r:0px;--karta-kant:none;--karta-mb:0px;--karta-forklaring:none;--karta-pill-lyft:calc(100lvh - var(--ark-topp))}
.rv-kartyta{position:relative;z-index:0}
.rv-karta .leaflet-control-zoom{display:none}
/* Webbläsarens fokusram ritas runt ytans yttre ruta, som en fyrkant över kartan. Rutan med namnet visar vilken yta som är vald. */
.rv-karta .rv-skyddsyta:focus{outline:none}
.rv-glas{position:absolute;top:0;left:0;right:0;z-index:3;pointer-events:none;display:flex;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 0}
.rv-ark{position:relative;z-index:2;margin-top:calc(var(--ark-topp) - 100lvh);min-height:100svh;transition:transform .32s cubic-bezier(.22,1,.36,1);border-radius:28px 28px 0 0;background:var(--white);padding:29px 20px calc(var(--nav-h,64px) + env(safe-area-inset-bottom,0px) + 32px);box-shadow:0 -6px 24px rgba(0,30,50,0.08)}
.rv-handtag{all:unset;box-sizing:border-box;cursor:pointer;position:absolute;top:-10px;left:50%;width:96px;height:44px;margin-left:-48px;-webkit-tap-highlight-color:transparent}
.rv-handtag::before{content:'';position:absolute;top:20px;left:29px;width:38px;height:5px;border-radius:3px;background:color-mix(in srgb,var(--txt) 18%,transparent)}
.rv-handtag:focus-visible{outline:2px solid var(--sea);outline-offset:-6px;border-radius:14px}
.rv-innehall{transition:opacity .2s,visibility .2s}
.rv-ark[data-lage="karta"]{cursor:pointer}
.rv-ark[data-lage="karta"] .rv-innehall{opacity:0;visibility:hidden}
.rv-kallor{position:absolute;z-index:450;left:20px;bottom:calc(4px + var(--karta-pill-lyft,0px));font-size:12px;line-height:18px;color:var(--txt2);text-shadow:0 0 3px var(--white),0 0 3px var(--white)}
.rv-kallor a{color:inherit;text-decoration:none}
@media (prefers-reduced-motion:reduce){.rv-ark,.rv-innehall{transition:none}}
.rv-rubrik{font-family:inherit;font-size:20px;font-weight:700;color:var(--txt);margin:0;letter-spacing:-0.01em}
.rv-kort{margin-top:12px;border-radius:20px;border:1px solid var(--rv-linje);padding:0 14px}
.rv-kortrad+.rv-kortrad{border-top:1px solid var(--rv-linje)}
.rv-kortikon{flex:0 0 34px;width:34px;height:34px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--sea) 9%,transparent);color:var(--sea)}
.rv-delrubrik{font-family:inherit;font-size:14px;font-weight:700;color:var(--txt);margin:0;letter-spacing:0}
.rv-batt-vald{background:var(--white) !important}
[data-theme="dark"] .rv-batt-vald{background:color-mix(in srgb,var(--sea) 22%,transparent) !important}
.rv-lista{list-style:none;margin:10px 0 0;padding:0}
.rv-rad{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid rgba(0,30,50,0.07)}
.rv-rad:first-child{border-top:none}
.rv-rad-lank{flex:1;min-width:0;display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit}
.rv-tumme{position:relative;flex:0 0 56px;width:56px;height:56px;border-radius:14px;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;background:rgba(30,92,130,0.06);transition:box-shadow .15s}
.rv-rad-vald .rv-tumme{box-shadow:0 0 0 2px var(--white),0 0 0 4px var(--sea)}
.rv-rad-knapp{flex:0 0 auto;display:inline-flex}
.rv-plus{all:unset;box-sizing:border-box;cursor:pointer;width:38px;height:38px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;border:1.5px solid rgba(30,92,130,0.35);color:var(--sea);background:var(--white);transition:background .15s,color .15s,border-color .15s,transform .12s}
.rv-plus:active{transform:scale(.92)}
.rv-plus-vald{background:var(--sea);border-color:var(--sea);color:#fff}
.rv-plus:disabled{cursor:default}
.rv-plus:focus-visible{outline:2px solid var(--sea);outline-offset:2px}
.rv-tryck{transition:transform .12s ease}
.rv-tryck:active{transform:scale(.97)}
@media (min-width:900px){
  .rv-grid{display:grid;grid-template-columns:minmax(0,1fr) 460px;height:100vh}
  .rv-karta{position:sticky;top:0;height:100vh;--karta-h:100vh;--karta-pill-lyft:0px}
  .rv-karta .leaflet-control-zoom{display:block}
  .rv-ark{margin-top:0;min-height:0;border-radius:0;box-shadow:-12px 0 40px rgba(0,30,50,0.08);max-height:100vh;overflow-y:auto;padding:32px 28px 40px}
  .rv-handtag{display:none}
}
`
