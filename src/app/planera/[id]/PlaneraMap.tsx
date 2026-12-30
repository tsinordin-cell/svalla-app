'use client'
import { useEffect, useRef, useState } from 'react'
import 'leaflet/dist/leaflet.css'
import type { Map as LeafletMap } from 'leaflet'
import { SEAMARK_TILE, ZOOM_SV } from '@/lib/map-tiles'
import { BASKARTA_ATTR, laggTillBaskarta } from '@/lib/baskarta'
import { spridNalar } from './spridNalar'
import { kartText, type SkyddsomradeForKlient } from '@/lib/skyddsomradeText'

type Stop = {
  /** Samma nyckel som raden i listan under kartan (s-<id>). */
  key?: string
  lat: number
  lng: number
  name: string
  reason: string
  color: string
  emoji: string
}

/**
 * Routing-safety layer (2026-05-29):
 * Rutter renderas med olika linjestil baserat på beräkningskvalitet.
 *   precomputed → SOLID (färdigräknad linje ur precomputed-routes.json)
 *   grid        → SOLID (A* i vattenrastret, provad mot rastret av validatePathLand)
 *   waypoint    → STRECKAD (approximerad via huvudleder, kräver verifiering mot sjökort)
 *   unavailable → INGEN LINJE (path är null → ingen polyline ritas)
 *
 * Spec: "Solid = räknad sjöväg. Streckad = preliminär. Ingen linje = ej beräkningsbar."
 * Solid betyder inte att linjen är kontrollerad mot kartan: MÄTT 2026-12-24
 * går linjer av båda slagen över land i trånga passager, se kommentaren vid
 * qualityBanner i PlaneraRouteSection.tsx.
 */
type RouteQuality = 'precomputed' | 'grid' | 'waypoint' | 'unavailable'

type Props = {
  startLat: number
  startLng: number
  startName: string
  endLat: number
  endLng: number
  endName: string
  stops: Stop[]
  /** null = skeleton (route not yet computed); non-null = draw path and refit */
  seaPath: [number, number][] | null
  /** Routing-safety: avgör linjestil (solid vs streckad) */
  quality?: RouteQuality | null
  /**
   * Ruttsidan med kartan först (2026-12-10): extra luft i pixlar ovanför och
   * under rutten när kartan zoomas in, så att linjen inte hamnar under
   * knapparna överst eller under arket som täcker kartans nederkant.
   */
  luftTopp?: number
  /** Så mycket av kartans nederkant panelen täcker, i pixlar. Ändras när panelen dras. */
  tackt?: number
  /** Nycklarna för stoppen som ligger i rutten (plus i listan under kartan). */
  valda?: string[]
  /** Områden med tillträdesförbud inom en kilometer från rutten (2026-12-28). */
  skyddsomraden?: SkyddsomradeForKlient[]
  /** Zooma in till området med det numret i listan. nr ökar för varje tryck, så att samma område går att visa igen. */
  visaSkydd?: { nr: number; index: number } | null
}

/** En skyddad yta som är mindre än så här på skärmen, i pixlar, får en ring kring sig så att den syns på håll. */
const SKYDD_RING_UNDER_PX = 18

/**
 * Stoppets nål på kartan (2026-12-12, Tom valde "Bygg klart först"). Alla
 * föreslagna stopp syns som förut, med kategorins ikon. När man har lagt till
 * stopp i rutten blir de valda större med en vit bock, och de andra tonas ned,
 * så att man ser vilka stopp rutten går via.
 */
type NalLage = 'normal' | 'vald' | 'nedtonad'
function stoppNal(stop: Stop, lage: NalLage, dx = 0) {
  const d = nalStorlek(lage)
  const kant = lage === 'vald' ? 3 : 2.5
  const skugga = lage === 'vald'
    ? '0 0 0 3px rgba(255,255,255,0.55), 0 4px 14px rgba(0,45,60,0.35)'
    : '0 0 0 1px rgba(0,45,60,0.06), 0 3px 10px rgba(0,45,60,0.22)'
  const bock = lage === 'vald'
    ? `<span style="position:absolute;right:-4px;top:-4px;width:18px;height:18px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,45,60,0.3);">
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#157a3e" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 12.5 10 17.5 19 7.5"/></svg>
      </span>`
    : ''
  return {
    html: `<div style="
      position:relative;width:${d}px;height:${d}px;border-radius:50%;
      background:${stop.color};
      border:${kant}px solid #fff;
      display:flex;align-items:center;justify-content:center;
      box-shadow:${skugga};
      opacity:${lage === 'nedtonad' ? 0.6 : 1};
      transition: transform 140ms ease;
    ">${stop.emoji}${bock}</div>`,
    iconSize: [d, d] as [number, number],
    // dx flyttar nålen åt sidan i pixlar när den annars skulle ligga
    // ovanpå en annan nål (se spridNalar nedan). 0 = exakt på platsen.
    iconAnchor: [d / 2 - dx, d / 2] as [number, number],
    className: '',
  }
}

/** Nålens diameter i pixlar, samma som i stoppNal. */
function nalStorlek(lage: NalLage) {
  return lage === 'vald' ? 42 : lage === 'nedtonad' ? 24 : 28
}


/** Safaris gesture-händelser: stoppar att hela sidan zoomas när man nyper på kartan. */
function stoppaSidzoom(e: Event) {
  e.preventDefault()
}

export default function PlaneraMap({ startLat, startLng, startName, endLat, endLng, endName, stops, seaPath, quality, luftTopp = 0, tackt = 0, valda = [], skyddsomraden, visaSkydd = null }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const initializedRef = useRef(false)
  // Refs to current route polylines so they can be replaced when seaPath updates
  const routeLinesRef = useRef<Array<{ remove: () => void }>>([])
  const skyddsytorRef = useRef<Array<{ remove: () => void }>>([])
  // Ytan per område i listans ordning, för "Visa på kartan".
  const skyddPerOmradeRef = useRef<Array<import('leaflet').Polygon>>([])
  // Stoppens nålar, i samma ordning som stops, så att de kan byta utseende
  // när ett stopp läggs till eller tas bort.
  const stoppNalarRef = useRef<import('leaflet').Marker[]>([])
  // Varje nåls läge (normal/vald/nedtonad) och sidoförskjutning i pixlar,
  // så att båda kan ändras var för sig utan att den andra försvinner.
  const nalLagenRef = useRef<NalLage[]>([])
  const nalDxRef = useRef<number[]>([])
  const spridRef = useRef<(() => void) | null>(null)

  /** Ritar om stopp nummer i med dess nuvarande läge och sidoförskjutning. */
  function ritaNal(L: typeof import('leaflet'), i: number) {
    const nal = stoppNalarRef.current[i]
    const stop = stops[i]
    if (!nal || !stop) return
    const lage = nalLagenRef.current[i] ?? 'normal'
    const dx = nalDxRef.current[i] ?? 0
    nal.setIcon(L.divIcon(stoppNal(stop, lage, dx)))
    const tips = nal.getTooltip()
    if (tips) tips.options.offset = [dx, lage === 'vald' ? -22 : -16]
  }
  // Kartan initieras asynkront (dynamisk import av Leaflet). Rit-effekten nedan
  // måste veta NÄR den blivit klar — annars uppstår en kapplöpning där en snabb
  // rutt anländer före kartan, effekten avbryter på mapRef.current === null och
  // aldrig kör om, eftersom varken seaPath eller quality ändras igen.
  // Resultat: färdig karta med markörer men utan ruttlinje, och utan omzoomning.
  // Uppmätt 2026-08-13 på Hammarby Sjöstad → Sandhamn (precomputed, <1 ms
  // serversvar) — just de snabbaste rutterna förlorar kapplöpningen oftast.
  const [mapReady, setMapReady] = useState(false)
  // Knappen "Visa hela rutten" (2026-12-29): Toms skärmbild visade halva Sverige
  // och ingen linje. Den som hade zoomat ut eller dragit bort kartan hade inget
  // sätt att komma tillbaka. Kartans egna rörelser räknas inte.
  const [flyttad, setFlyttad] = useState(false)
  const egenRorelseRef = useRef(false)
  const tacktRef = useRef(tackt)
  tacktRef.current = tackt

  /** Senaste inpassningen, för att passa in på nytt när panelen dras. */
  const gransRef = useRef<import('leaflet').LatLngBoundsExpression | null>(null)

  /** Passar in rutten i bild. Utan animering, så att två inpassningar i rad aldrig avbryter varandra. */
  function passaIn(map: LeafletMap, grans: import('leaflet').LatLngBoundsExpression) {
    egenRorelseRef.current = true
    gransRef.current = grans
    // Kartan går upp bakom telefonens klocka: bodyns luft upptill är klockans höjd (0 i en webbläsare).
    const klocka = parseFloat(getComputedStyle(document.body).paddingTop) || 0
    map.fitBounds(grans, { paddingTopLeft: [40, 48 + luftTopp + klocka], paddingBottomRight: [40, 36 + tacktRef.current], maxZoom: 13, animate: false })
    egenRorelseRef.current = false
    setFlyttad(false)
  }

  // ── Init map (once) ─────────────────────────────────────────────────────────
  // Fits to start/end bounding box — route lines are added by the seaPath effect.
  useEffect(() => {
    if (!containerRef.current || initializedRef.current) return
    initializedRef.current = true

    async function init() {
      const L = (await import('leaflet')).default

      // Initial bounds: straight line start → end. Will be refitted when seaPath arrives.
      const bounds = L.latLngBounds(
        [Math.min(startLat, endLat) - 0.05, Math.min(startLng, endLng) - 0.05],
        [Math.max(startLat, endLat) + 0.05, Math.max(startLng, endLng) + 0.05],
      )

      const map = L.map(containerRef.current!, {
        zoomControl: false,
        attributionControl: false,
        scrollWheelZoom: false,
        // Kvarts zoomsteg: rutten fyller kartan i stället för att hamna på närmaste hela steg.
        zoomSnap: 0.25,
        // Ett finger flyttar kartan, två fingrar zoomar (Max, 2026-12-11).
        // Sidan bläddras från arket under kartan, som alltid syns i mobilen.
        dragging: true,
      })
      mapRef.current = map

      // iPhone (Max video 2026-12-13): två fingrar på kartan zoomade HELA
      // sidan i Safari samtidigt som kartan. Sidan blev 2–3 gånger förstorad,
      // arket och menyn försvann ur bild och kartan verkade hoppa. Safari
      // bryr sig inte om touch-action för nypzoom, så sidans zoom stoppas med
      // Safaris egna gesture-händelser, men bara när nypet sker på kartan.
      // Kartans egen zoom går via pekarhändelser och påverkas inte. Nypzoom
      // på resten av sidan fungerar som förut (WCAG 1.4.4).
      const behall = containerRef.current!
      for (const typ of ['gesturestart', 'gesturechange', 'gestureend']) {
        behall.addEventListener(typ, stoppaSidzoom, { passive: false })
      }

      laggTillBaskarta(L, map)

      L.tileLayer(SEAMARK_TILE, {
        maxZoom: 18, opacity: 0.85, crossOrigin: '',
      }).addTo(map)

      // ── Start marker — premium pin med teal-gradient ─────────────────────
      // Pin-form (28×36), inre play-symbol, vit ring + djup drop-shadow.
      // Visuellt distinkt från stops så ögat hittar startpunkten direkt.
      const startPinHtml = `<div style="position:relative;width:28px;height:36px;filter:drop-shadow(0 3px 6px rgba(0,45,60,0.35));">
        <svg viewBox="0 0 28 36" width="28" height="36" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="svalla-pin-start" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#2bb673"/>
              <stop offset="100%" stop-color="#0e8a52"/>
            </linearGradient>
          </defs>
          <path d="M14 0C6.27 0 0 6.27 0 14c0 9.5 14 22 14 22s14-12.5 14-22C28 6.27 21.73 0 14 0z"
            fill="url(#svalla-pin-start)" stroke="#fff" stroke-width="2.2"/>
          <circle cx="14" cy="14" r="4.6" fill="#fff"/>
          <polygon points="12.5,11 17,14 12.5,17" fill="#0e8a52"/>
        </svg>
      </div>`
      L.marker([startLat, startLng], {
        icon: L.divIcon({
          html: startPinHtml,
          iconSize: [28, 36], iconAnchor: [14, 36], className: '',
        }),
      }).addTo(map).bindTooltip(`Start · ${startName}`, { direction: 'top', offset: [0, -32] })

      // ── End marker — premium pin med accent-gradient + flag ─────────────
      // Samma pin-grund som start, men accent-orange + checkered flag-symbol.
      const endPinHtml = `<div style="position:relative;width:28px;height:36px;filter:drop-shadow(0 3px 6px rgba(0,45,60,0.35));">
        <svg viewBox="0 0 28 36" width="28" height="36" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="svalla-pin-end" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#d9602a"/>
              <stop offset="100%" stop-color="#a14515"/>
            </linearGradient>
          </defs>
          <path d="M14 0C6.27 0 0 6.27 0 14c0 9.5 14 22 14 22s14-12.5 14-22C28 6.27 21.73 0 14 0z"
            fill="url(#svalla-pin-end)" stroke="#fff" stroke-width="2.2"/>
          <circle cx="14" cy="14" r="4.6" fill="#fff"/>
          <rect x="12" y="11" width="2" height="6" fill="#a14515"/>
          <rect x="14" y="11" width="2" height="2" fill="#a14515"/>
          <rect x="16" y="13" width="2" height="2" fill="#a14515"/>
          <rect x="14" y="15" width="2" height="2" fill="#a14515"/>
        </svg>
      </div>`
      L.marker([endLat, endLng], {
        icon: L.divIcon({
          html: endPinHtml,
          iconSize: [28, 36], iconAnchor: [14, 36], className: '',
        }),
      }).addTo(map).bindTooltip(`Mål · ${endName}`, { direction: 'top', offset: [0, -32] })

      // ── Stop markers — kategorifärgad cirkel med kategorins ikon ──
      stoppNalarRef.current = stops.map(stop =>
        L.marker([stop.lat, stop.lng], { icon: L.divIcon(stoppNal(stop, 'normal')) })
          .addTo(map)
          .bindTooltip(stop.name, { direction: 'top', offset: [0, -16] }),
      )
      nalLagenRef.current = stops.map(() => 'normal')
      nalDxRef.current = stops.map(() => 0)

      // Nålar som krockar läggs bredvid varandra; räknas om efter varje zoom.
      spridRef.current = () => {
        const nalar = stoppNalarRef.current
        if (nalar.length < 2) return
        const punkter = nalar.map(m => map.latLngToContainerPoint(m.getLatLng()))
        const storst = Math.max(...nalLagenRef.current.map(nalStorlek))
        spridNalar(punkter, storst + 4).forEach((dx, i) => {
          if (dx !== nalDxRef.current[i]) {
            nalDxRef.current[i] = dx
            ritaNal(L, i)
          }
        })
      }
      map.on('zoomend', () => spridRef.current?.())
      map.on('dragstart zoomstart', () => { if (!egenRorelseRef.current) setFlyttad(true) })

      // Namnet över en nål låg kvar på mobilen efter ett tryck, även när man
      // zoomade eller tryckte någon annanstans (Max video 2026-12-13). På
      // en pekskärm finns ingen "mus lämnar nålen" som stänger det, så det
      // stängs när man trycker på kartan eller börjar zooma.
      map.on('click zoomstart', () => {
        map.eachLayer(lager => { if (lager instanceof L.Marker) lager.closeTooltip() })
      })

      L.control.zoom({ position: 'bottomright', ...ZOOM_SV }).addTo(map)
      passaIn(map, bounds)
      spridRef.current()

      // Signalera att kartan går att rita på. Rit-effekten lyssnar på detta och
      // ritar en rutt som redan hunnit anlända.
      setMapReady(true)
    }

    init().catch(console.error)

    const behall = containerRef.current
    return () => {
      for (const typ of ['gesturestart', 'gesturechange', 'gestureend']) {
        behall.removeEventListener(typ, stoppaSidzoom)
      }
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; initializedRef.current = false }
      setMapReady(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Draw/replace route polylines when seaPath arrives ─────────────────────
  useEffect(() => {
    if (!seaPath || !mapReady || !mapRef.current) return

    const update = async () => {
      const L = (await import('leaflet')).default
      const map = mapRef.current!

      // Remove previous route lines (e.g. from a prior update)
      routeLinesRef.current.forEach(l => l.remove())
      routeLinesRef.current = []

      // Routing-safety: linjestil per quality.
      //
      // 2026-08-03: precomputed solid igen (609 omgenererade, 0 underkända).
      // 2026-08-04: GRID solid igen — runtime-masken utbytt mot 50 m-rastret
      // från riktiga kustlinjen; grid-sökningen går i verifierat vatten och
      // vägrar helt utanför maskens täckning. Villkoret "uppgradera inte grid
      // förrän prod-masken bytts ut" är därmed uppfyllt.
      const isValidated = quality === 'precomputed' || quality === 'grid'

      // Shadow line — bredare, mörkare backdrop
      const shadow = L.polyline(seaPath, {
        color: isValidated ? 'rgba(30,92,130,0.30)' : 'rgba(30,92,130,0.20)',
        weight: isValidated ? 9 : 8,
        lineJoin: 'round',
      }).addTo(map)

      // Route line — solid om validerad, streckad om preliminär
      const line = L.polyline(seaPath, {
        color: 'var(--teal, #1e5c82)',
        weight: isValidated ? 4 : 3,
        opacity: isValidated ? 0.95 : 0.7,
        dashArray: isValidated ? undefined : '8, 6',
        lineJoin: 'round',
      }).addTo(map)

      routeLinesRef.current = [shadow, line]

      // Refit to the actual route geometry (may deviate significantly from straight line)
      const lats = seaPath.map(p => p[0]!)
      const lngs = seaPath.map(p => p[1]!)
      const bounds = L.latLngBounds(
        [Math.min(...lats), Math.min(...lngs)],
        [Math.max(...lats), Math.max(...lngs)],
      )
      passaIn(map, bounds)
    }

    update().catch(console.error)
  // quality påverkar linjestil — kör om effekten när den ändras.
  // mapReady MÅSTE vara med: utan den ritas aldrig en rutt som anlände före kartan.
  // passaIn läser bara refs och fasta mått.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seaPath, quality, mapReady])

  // Panelen har dragits upp eller ner: rutten fyller den yta som är kvar. Har
  // man själv flyttat kartan rörs den inte.
  useEffect(() => {
    if (mapReady && mapRef.current && gransRef.current && !flyttad) passaIn(mapRef.current, gransRef.current)
  // Bara panelens läge ska utlösa inpassningen.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tackt, mapReady])

  // ── Skyddsområden: ytorna med tillträdesförbud längs rutten ───────────────
  // 2026-12-28. Ruttsökningen går utanför områdena, och här syns de: den som
  // ser en yta förstår varför linjen svänger och genar inte genom den. Ytan
  // ligger under ruttlinjen och nålarna (egen pane), så att den aldrig täcker
  // dem. Fyllningen är "nonzero": två poster i registret över samma vatten
  // blir en yta, och ett hål (ring åt andra hållet) förblir ett hål.
  // Tryck eller peka på en yta visar namnet och när förbudet gäller.
  // I översikten är en kobbe bara några pixlar. Då ritas en ring kring den,
  // så att den syns på håll. Ringen tas bort när ytan själv är stor nog på
  // skärmen, och två ytor på samma plats delar på en ring.
  useEffect(() => {
    if (!mapReady || !mapRef.current) return
    let avbruten = false
    let stada: (() => void) | null = null
    ;(async () => {
      const L = (await import('leaflet')).default
      if (avbruten || !mapRef.current) return
      const map = mapRef.current
      skyddsytorRef.current.forEach(y => y.remove())
      skyddsytorRef.current = []
      skyddPerOmradeRef.current = []
      if (!skyddsomraden || skyddsomraden.length === 0) return
      if (!map.getPane('skyddsomraden')) {
        // Över kartbilden och sjömärkena (200), under linjer (400) och nålar (600).
        map.createPane('skyddsomraden').style.zIndex = '350'
      }
      const ringar: Array<{ ring: import('leaflet').CircleMarker; grans: import('leaflet').LatLngBounds }> = []
      const platser = new Set<string>()
      for (const o of skyddsomraden) {
        const t = kartText(o)
        const ruta = () => {
          const el = document.createElement('div')
          const rubrik = document.createElement('strong')
          rubrik.textContent = t.rubrik
          const rad = document.createElement('div')
          rad.textContent = t.rad
          el.append(rubrik, rad)
          return el
        }
        const yta = L.polygon(o.ringar, {
          pane: 'skyddsomraden', className: 'rv-skyddsyta',
          color: 'rgba(176,84,18,0.9)', weight: 1.5, dashArray: '5, 4',
          fillColor: 'rgb(232,146,74)', fillOpacity: 0.3, fillRule: 'nonzero',
          bubblingMouseEvents: false,
        }).addTo(map).bindTooltip(ruta(), { sticky: true, direction: 'top' })
        skyddsytorRef.current.push(yta)
        skyddPerOmradeRef.current.push(yta)
        for (const ring of o.ringar) {
          const grans = L.latLngBounds(ring)
          const mitt = grans.getCenter()
          // Två poster i registret över samma kobbe: en ring räcker.
          const plats = `${mitt.lat.toFixed(3)},${mitt.lng.toFixed(3)}`
          if (platser.has(plats)) continue
          platser.add(plats)
          ringar.push({
            grans,
            ring: L.circleMarker(mitt, {
              pane: 'skyddsomraden', radius: 9, className: 'rv-skyddsyta',
              color: 'rgba(176,84,18,0.9)', weight: 1.5, dashArray: '3, 3',
              fillColor: 'rgb(232,146,74)', fillOpacity: 0.25,
              bubblingMouseEvents: false,
            }).bindTooltip(ruta(), { direction: 'top' }),
          })
        }
      }
      const visaRingar = () => {
        const z = map.getZoom()
        for (const { ring, grans } of ringar) {
          const a = map.project(grans.getSouthWest(), z), b = map.project(grans.getNorthEast(), z)
          const liten = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) < SKYDD_RING_UNDER_PX
          if (liten && !map.hasLayer(ring)) ring.addTo(map)
          else if (!liten && map.hasLayer(ring)) ring.remove()
        }
      }
      map.on('zoomend', visaRingar)
      visaRingar()
      skyddsytorRef.current.push({ remove: () => ringar.forEach(r => r.ring.remove()) })
      stada = () => { map.off('zoomend', visaRingar) }
    })().catch(console.error)
    return () => { avbruten = true; stada?.() }
  }, [skyddsomraden, mapReady])

  // "Visa på kartan" i listan: zooma till området med en kilometer runt om,
  // så att ruttens linje förbi området syns i samma bild.
  const visaSkyddNr = visaSkydd?.nr ?? 0
  useEffect(() => {
    if (!mapReady || !mapRef.current || !visaSkydd) return
    const yta = skyddPerOmradeRef.current[visaSkydd.index]
    if (!yta) return
    const g = yta.getBounds()
    const dLat = 1000 / 111_320, dLng = dLat / Math.cos((g.getCenter().lat * Math.PI) / 180)
    mapRef.current.flyToBounds(
      [[g.getSouth() - dLat, g.getWest() - dLng], [g.getNorth() + dLat, g.getEast() + dLng]],
      { paddingTopLeft: [24, 24 + luftTopp], paddingBottomRight: [24, 24 + tacktRef.current], maxZoom: 15, duration: 0.6 },
    )
  // Bara ett nytt tryck ska flytta kartan, inte att luften eller listan ändras.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visaSkyddNr, mapReady])

  // ── Valda stopp: större nål med bock, övriga nedtonade ─────────────────────
  const valdaNyckel = valda.join(',')
  useEffect(() => {
    if (!mapReady) return
    let avbruten = false
    ;(async () => {
      const L = (await import('leaflet')).default
      if (avbruten) return
      const harValda = valda.length > 0
      stoppNalarRef.current.forEach((nal, i) => {
        const stop = stops[i]
        if (!stop) return
        const ar = !!stop.key && valda.includes(stop.key)
        const lage: NalLage = !harValda ? 'normal' : ar ? 'vald' : 'nedtonad'
        nalLagenRef.current[i] = lage
        ritaNal(L, i)
        nal.setZIndexOffset(lage === 'vald' ? 1000 : 0)
        nal.setTooltipContent(ar ? `I rutten · ${stop.name}` : stop.name)
      })
      // Valda nålar är större, så avståndet mellan krockande nålar räknas om.
      spridRef.current?.()
    })().catch(console.error)
    return () => { avbruten = true }
  // stops ändras inte efter att sidan laddats; valdaNyckel räcker för att köra om.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valdaNyckel, mapReady])

  // Kartan ritas ut direkt med start, mål och platser. Sjöleden kan dröja —
  // grid-sökningen går igenom 80 000 punkter för par som inte är förberäknade.
  // Under tiden ligger beskedet OVANPÅ kartan, inte under den: användaren ska
  // se en riktig karta med sin start och sitt mål, och samtidigt förstå att
  // linjen är på väg. Vi ritar medvetet INGEN fågelvägslinje i väntan — en rak
  // linje går tvärs över öarna och vore missvisande på en sjökortstjänst.
  // 2026-12-16: när API:t svarat att ingen linje kan ritas (unavailable) är
  // beräkningen klar. Pillret snurrade då för evigt, på alla sådana rutter.
  const beraknarRutt = !seaPath && quality !== 'unavailable'
  // Förklaringen under kartan ska rita linjen som kartan gör: heldragen när
  // rutten är beräknad, streckad annars. Den var alltid streckad (2026-12-10).
  const heldragenLinje = quality === 'precomputed' || quality === 'grid'

  return (
    // Höjd, hörn, kant och förklaringsraden går att styra med CSS-variabler
    // från sidan runt kartan (--karta-h, --karta-r, --karta-kant,
    // --karta-mb, --karta-forklaring). Utan dem ser kartan ut som förut.
    <div style={{ marginBottom: 'var(--karta-mb, 20px)' }}>
      <div style={{ position: 'relative' }}>
        <div
          ref={containerRef}
          style={{
            width: '100%', height: 'var(--karta-h, 300px)', borderRadius: 'var(--karta-r, 18px)', overflow: 'hidden',
            border: 'var(--karta-kant, 1px solid rgba(10,123,140,0.15))',
            background: 'var(--sea-xl, #e8f2fa)',
          }}
        />
        {/* Kartkällorna är ett villkor för att få använda kartan. De saknades här till 2026-12-29:
            Leaflets egen ruta är avstängd, och baskartan skriver bara i den. */}
        <div className="rv-kallor" dangerouslySetInnerHTML={{ __html: BASKARTA_ATTR }} />
        {flyttad && seaPath && (
          <button
            type="button"
            onClick={() => { if (mapRef.current) passaIn(mapRef.current, seaPath) }}
            style={{
              all: 'unset', boxSizing: 'border-box', cursor: 'pointer', position: 'absolute', left: '50%',
              bottom: 'calc(30px + var(--karta-pill-lyft, 0px))', transform: 'translateX(-50%)', zIndex: 500,
              minHeight: 44, padding: '0 18px', borderRadius: 999, display: 'inline-flex', alignItems: 'center',
              background: 'var(--white)', color: 'var(--sea)', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap',
              boxShadow: '0 2px 12px rgba(0,30,50,0.22)',
            }}
          >
            Visa hela rutten
          </button>
        )}
        {beraknarRutt && (
          <div
            role="status"
            aria-live="polite"
            style={{
              position: 'absolute', left: '50%', bottom: 'calc(30px + var(--karta-pill-lyft, 0px))',
              transform: 'translateX(-50%)',
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '7px 14px', borderRadius: 999,
              background: 'rgba(10,30,45,0.82)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
              color: '#eaf4fa', fontSize: 12, fontWeight: 500,
              border: '1px solid rgba(255,255,255,0.14)',
              boxShadow: '0 4px 14px rgba(0,0,0,0.28)',
              pointerEvents: 'none', zIndex: 500,
              whiteSpace: 'nowrap',
            }}
          >
            <svg viewBox="0 0 24 24" width={13} height={13} aria-hidden="true"
                 style={{ animation: 'svalla-snurr-karta 1s linear infinite' }}>
              <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor"
                      strokeWidth="2.5" strokeLinecap="round"
                      strokeDasharray="42" strokeDashoffset="14" opacity="0.7" />
            </svg>
            Beräknar sjöled…
            <style>{'@keyframes svalla-snurr-karta{to{transform:rotate(360deg)}}'}</style>
          </div>
        )}
      </div>
      <div style={{
        display: 'var(--karta-forklaring, flex)', alignItems: 'center', gap: 14, marginTop: 10, flexWrap: 'wrap',
        fontSize: 11, color: 'var(--txt3)',
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {/* Mini start-pin matchar markören på kartan */}
          <svg viewBox="0 0 14 18" width={11} height={14} aria-hidden="true">
            <path d="M7 0C3.13 0 0 3.13 0 7c0 4.75 7 11 7 11s7-6.25 7-11C14 3.13 10.87 0 7 0z" fill="#0e8a52" />
            <circle cx="7" cy="7" r="2.2" fill="#fff" />
          </svg>
          {startName}
        </span>
        <svg viewBox="0 0 20 4" style={{ width: 20, height: 4, flexShrink: 0 }} aria-hidden="true">
          <line x1="0" y1="2" x2="20" y2="2" stroke="var(--teal,#1e5c82)" strokeWidth="2" strokeDasharray={heldragenLinje ? undefined : '5,4'} />
        </svg>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {/* Mini end-pin matchar markören på kartan */}
          <svg viewBox="0 0 14 18" width={11} height={14} aria-hidden="true">
            <path d="M7 0C3.13 0 0 3.13 0 7c0 4.75 7 11 7 11s7-6.25 7-11C14 3.13 10.87 0 7 0z" fill="#a14515" />
            <circle cx="7" cy="7" r="2.2" fill="#fff" />
          </svg>
          {endName}
        </span>
      </div>
    </div>
  )
}
