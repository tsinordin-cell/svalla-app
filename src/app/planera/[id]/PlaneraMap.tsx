'use client'
import { useEffect, useRef, useState } from 'react'
import 'leaflet/dist/leaflet.css'
import type { Map as LeafletMap } from 'leaflet'
import { SEAMARK_TILE, ZOOM_SV } from '@/lib/map-tiles'
import { laggTillBaskarta } from '@/lib/baskarta'
import { ritaRuttNalar, type RuttNal } from './kartnalar'

/**
 * Routing-safety layer (2026-05-29):
 * Rutter renderas med olika linjestil baserat på beräkningskvalitet.
 *   precomputed → SOLID (verifierad sjöled, vi VET att den är validerad mot OSM coastline)
 *   grid        → SOLID (A* över 80 000 vattenpunkter, validerad mot landmask)
 *   waypoint    → STRECKAD (approximerad via huvudleder, kräver verifiering mot sjökort)
 *   unavailable → INGEN LINJE (path är null → ingen polyline ritas)
 *
 * Spec: "Solid = validerad. Streckad = preliminär. Ingen linje = ej beräkningsbar."
 */
type RouteQuality = 'precomputed' | 'grid' | 'waypoint' | 'unavailable'

type Props = {
  startLat: number
  startLng: number
  startName: string
  endLat: number
  endLng: number
  endName: string
  /** Platserna längs vägen, med Utforskas kategori för nålen. */
  stops: RuttNal[]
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
  luftBotten?: number
  /**
   * I mobilen flyttar ett finger sidan i stället för kartan, så att man kan
   * bläddra förbi en stor karta. Två fingrar zoomar som vanligt.
   */
  ettFingerBladdrar?: boolean
}

export default function PlaneraMap({ startLat, startLng, startName, endLat, endLng, endName, stops, seaPath, quality, luftTopp = 0, luftBotten = 0, ettFingerBladdrar = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const initializedRef = useRef(false)
  // Refs to current route polylines so they can be replaced when seaPath updates
  const routeLinesRef = useRef<Array<{ remove: () => void }>>([])
  const nalarRef = useRef<ReturnType<typeof ritaRuttNalar> | null>(null)
  // Kartan initieras asynkront (dynamisk import av Leaflet). Rit-effekten nedan
  // måste veta NÄR den blivit klar — annars uppstår en kapplöpning där en snabb
  // rutt anländer före kartan, effekten avbryter på mapRef.current === null och
  // aldrig kör om, eftersom varken seaPath eller quality ändras igen.
  // Resultat: färdig karta med markörer men utan ruttlinje, och utan omzoomning.
  // Uppmätt 2026-08-13 på Hammarby Sjöstad → Sandhamn (precomputed, <1 ms
  // serversvar) — just de snabbaste rutterna förlorar kapplöpningen oftast.
  const [mapReady, setMapReady] = useState(false)

  // ── Init map (once) ─────────────────────────────────────────────────────────
  // Fits to start/end bounding box — route lines are added by the seaPath effect.
  useEffect(() => {
    if (!containerRef.current || initializedRef.current) return
    initializedRef.current = true

    async function init() {
      const L = (await import('leaflet')).default

      // Initial bounds: start, mål och platserna längs vägen (samma som
      // omzoomningen när sjöleden kommit), så kartan inte behöver zooma ut
      // efteråt. En utzoomning med animation visar kanten på bakgrundskartan
      // som en tunn ram en kort stund.
      const lat0 = [startLat, endLat, ...stops.map(s => s.lat)]
      const lng0 = [startLng, endLng, ...stops.map(s => s.lng)]
      const bounds = L.latLngBounds(
        [Math.min(...lat0) - 0.02, Math.min(...lng0) - 0.02],
        [Math.max(...lat0) + 0.02, Math.max(...lng0) + 0.02],
      )

      const map = L.map(containerRef.current!, {
        zoomControl: false,
        attributionControl: false,
        scrollWheelZoom: false,
        dragging: !(ettFingerBladdrar && L.Browser.mobile),
      })
      mapRef.current = map

      laggTillBaskarta(L, map)

      // 2026-12-10: sjömärkena syns först när man zoomar in (annars skräpar de
      // ner översikten), och kartdatans källor står längst ner (OpenStreetMap
      // och OpenFreeMap kräver det).
      L.tileLayer(SEAMARK_TILE, { maxZoom: 18, minZoom: 13, opacity: 0.85, crossOrigin: '' }).addTo(map)
      {
        const Kalla = L.Control.extend({
          onAdd() {
            const el = L.DomUtil.create('div')
            el.textContent = '© OpenStreetMap · OpenFreeMap · OpenSeaMap'
            el.style.cssText = `margin:0 0 ${6 + luftBotten}px 8px;font:500 9.5px/1 -apple-system,system-ui,sans-serif;color:rgba(20,48,63,0.62);text-shadow:0 0 2px #fff,0 0 2px #fff,0 0 3px #fff;pointer-events:none`
            return el
          },
        })
        new Kalla({ position: 'bottomleft' }).addTo(map)
      }

      // Start, mål och platserna längs vägen. Platserna har Utforskas nålar.
      nalarRef.current = ritaRuttNalar(L, map, { startLat, startLng, startName, endLat, endLng, endName, stops })

      L.control.zoom({ position: 'bottomright', ...ZOOM_SV }).addTo(map)
      map.fitBounds(bounds, { paddingTopLeft: [56, 56 + luftTopp], paddingBottomRight: [56, 48 + luftBotten], maxZoom: 13 })

      // Signalera att kartan går att rita på. Rit-effekten lyssnar på detta och
      // ritar en rutt som redan hunnit anlända.
      setMapReady(true)
    }

    init().catch(console.error)

    return () => {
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

      // 2026-12-10: linjen får en vit kant och en mjuk skugga, som i Apple
      // Kartor, så den syns över allt. Streckad om rutten inte är validerad.
      const skugga = L.polyline(seaPath, { color: 'rgba(10,40,60,0.18)', weight: 13, lineJoin: 'round', lineCap: 'round' }).addTo(map)
      const kant = L.polyline(seaPath, { color: '#ffffff', weight: 8.5, lineJoin: 'round', lineCap: 'round' }).addTo(map)
      const linje = L.polyline(seaPath, {
        color: '#1e5c82', weight: 4.5, lineJoin: 'round', lineCap: 'round',
        dashArray: isValidated ? undefined : '8, 7',
      }).addTo(map)
      routeLinesRef.current = [skugga, kant, linje]
      if (seaPath.length > 1) nalarRef.current?.flyttaPrickar(seaPath[0]!, seaPath[seaPath.length - 1]!)

      // Refit to the actual route geometry (may deviate significantly from straight line)
      // Platserna i Längs vägen ska synas på kartan, även de som ligger en bit
      // från linjen (listan och kartan visar samma platser).
      const lats = [...seaPath.map(p => p[0]!), ...stops.map(s => s.lat)]
      const lngs = [...seaPath.map(p => p[1]!), ...stops.map(s => s.lng)]
      const bounds = L.latLngBounds(
        [Math.min(...lats), Math.min(...lngs)],
        [Math.max(...lats), Math.max(...lngs)],
      )
      // Utan animation: en animerad utzoomning visar kanten på bakgrundskartan.
      map.fitBounds(bounds, { paddingTopLeft: [56, 56 + luftTopp], paddingBottomRight: [56, 48 + luftBotten], maxZoom: 13, animate: false })
    }

    update().catch(console.error)
  // quality påverkar linjestil — kör om effekten när den ändras.
  // mapReady MÅSTE vara med: utan den ritas aldrig en rutt som anlände före kartan.
  }, [seaPath, quality, mapReady])

  // Kartan ritas ut direkt med start, mål och platser. Sjöleden kan dröja —
  // grid-sökningen går igenom 80 000 punkter för par som inte är förberäknade.
  // Under tiden ligger beskedet OVANPÅ kartan, inte under den: användaren ska
  // se en riktig karta med sin start och sitt mål, och samtidigt förstå att
  // linjen är på väg. Vi ritar medvetet INGEN fågelvägslinje i väntan — en rak
  // linje går tvärs över öarna och vore missvisande på en sjökortstjänst.
  const beraknarRutt = !seaPath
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
        {beraknarRutt && (
          <div
            role="status"
            aria-live="polite"
            style={{
              position: 'absolute', left: '50%', bottom: 'calc(14px + var(--karta-pill-lyft, 0px))',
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
          {/* Vit prick, som start på kartan */}
          <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: '50%', background: '#fff', boxShadow: '0 0 0 1px rgba(20,48,63,0.35)' }} />
          {startName}
        </span>
        <svg viewBox="0 0 20 4" style={{ width: 20, height: 4, flexShrink: 0 }} aria-hidden="true">
          <line x1="0" y1="2" x2="20" y2="2" stroke="var(--teal,#1e5c82)" strokeWidth="2" strokeDasharray={heldragenLinje ? undefined : '5,4'} />
        </svg>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {/* Orange prick, som mål på kartan */}
          <span aria-hidden="true" style={{ width: 10, height: 10, boxSizing: 'border-box', borderRadius: '50%', background: '#b5591a', border: '2px solid #fff', boxShadow: '0 0 0 1px rgba(20,48,63,0.2)' }} />
          {endName}
        </span>
      </div>
    </div>
  )
}
