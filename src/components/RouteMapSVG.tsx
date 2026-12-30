'use client'
import { useId, useSyncExternalStore } from 'react'
import { buildSvgPath } from '@/lib/routeSmooth'
import { kartbildUrl, projektion, utsnittForRutt, type KartbildStorlek } from '@/lib/kartbild'
import { useMorktTema } from '@/lib/useMorktTema'
import { KartrutaSvg } from './Kartruta'

const RUTTFARG = '#e8520a'

/** Från 480 px når turens stora ram sin högsta höjd (360 px) och blir bredare än kortets 4:3. */
const BRED = '(min-width: 481px)'
const lyssna = (fn: () => void) => { const m = window.matchMedia(BRED); m.addEventListener('change', fn); return () => m.removeEventListener('change', fn) }

/**
 * Turens rutt på Svallas egen kartbild (src/lib/kartbild.ts), samma färger som den stora kartan.
 * Allt ligger i en enda SVG: kartan som en bild och rutten som <path>, med samma projektion.
 * Då landar rutten exakt på kartan oavsett vilken storlek föräldern råkar ha.
 */
export default function RouteMapSVG({
  points,
  w = 600,
  h = 262,
  helBredd = false,
  nederluft = 0,
  overluft = 0,
  fler = [],
}: {
  points: { lat: number; lng: number }[]
  /** Fler rutter på samma karta, tunnare och under den första. */
  fler?: { lat: number; lng: number }[][]
  w?: 78 | 300 | 400 | 600 | 720
  h?: 78 | 262 | 300 | 380 | 540
  /** Ramen går från kant till kant (tursidan). På en bred skärm hämtas då en bredare karta. */
  helBredd?: boolean
  /** Del av höjden som täcks av text nedtill. Rutten läggs ovanför. */
  nederluft?: number
  /** Del av höjden som täcks upptill, av en genomskinlig topprad. */
  overluft?: number
}) {
  const uid = useId().replace(/:/g, '')
  const morkt = useMorktTema()
  const bred = useSyncExternalStore(lyssna, () => window.matchMedia(BRED).matches, () => false) && helBredd && h === 540 // bara den höjden har en bred karta
  if (!points || points.length < 2) return null

  const utsnitt = utsnittForRutt([points, ...fler].flat(), w, h, undefined, nederluft, overluft)
  // Rutten är anpassad efter w x h. Den breda kartan har samma höjd och skala, med mer karta på sidorna:
  // en bred ram skär då bara av sidorna och aldrig rutten.
  const kw = bred ? 2560 : w
  const exakt = projektion(utsnitt, kw, h)
  // Två decimaler: serverns och webbläsarens sista siffra skiljer sig ibland, och då klagar React.
  const project = (lat: number, lng: number) => exakt(lat, lng).map(n => Math.round(n * 100) / 100) as [number, number]
  const karta = kartbildUrl(utsnitt, `${kw}x${h}` as KartbildStorlek, morkt ? 'mork' : 'ljus')

  const linje = (rutt: typeof points) => buildSvgPath(rutt, lng => project(0, lng)[0], lat => project(lat, 0)[1])
  const fullPath = linje(points)

  const sp = points[0]!, ep = points[points.length - 1]!
  const [sx, sy] = project(sp.lat, sp.lng)
  const [ex, ey] = project(ep.lat, ep.lng)

  const strokeW = Math.max(2.5, Math.min(4, w / 120))

  return (
    <>
    <svg
      viewBox={`0 0 ${kw} ${h}`}
      xmlns="http://www.w3.org/2000/svg"
      // En punkt utanför ramen åt alla håll: annars kan bakgrunden synas som en tunn linje i kanten.
      style={{ position: 'absolute', top: -1, left: -1, width: 'calc(100% + 2px)', height: 'calc(100% + 2px)' }}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <filter id={`glow-${uid}`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Fallback-bakgrund */}
      <rect x={0} y={0} width={kw} height={h} style={{ fill: 'var(--map-preview-bg)' }} />

      <KartrutaSvg key={karta} href={karta} x={0} y={0} width={kw} height={h} preserveAspectRatio="none" />

      {fler.map((rutt, i) => <path key={i} d={linje(rutt)} fill="none" stroke={RUTTFARG} strokeOpacity={0.55} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />)}

      {/* Skugga under rutten */}
      <path d={fullPath} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={strokeW + 2.5} strokeLinecap="round" strokeLinejoin="round" />
      {/* Huvudlinje */}
      <path d={fullPath} fill="none" stroke={RUTTFARG} strokeWidth={strokeW} strokeLinecap="round" strokeLinejoin="round" filter={`url(#glow-${uid})`} />

      {/* Start-prick (grön) */}
      <circle cx={sx} cy={sy} r={Math.max(4, strokeW + 1)} fill="#22c55e" stroke="white" strokeWidth="2" />
      {/* Slut-prick (orange) */}
      <circle cx={ex} cy={ey} r={Math.max(5, strokeW + 1.5)} fill={RUTTFARG} stroke="white" strokeWidth="2" />
    </svg>
    {/* Båda krävs av sina licenser. OpenFreeMap är frivilligt på små bilder (OpenFreeMaps README, läst 2026-12-26)
        och står på den stora kartan. */}
    <span className="route-map-attr" aria-hidden="true">© OpenMapTiles © OpenStreetMap</span>
    </>
  )
}
