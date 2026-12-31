'use client'
import { useSyncExternalStore } from 'react'
import Link from 'next/link'
import { KartrutaSvg } from '@/components/Kartruta'
import RouteMapSVG from '@/components/RouteMapSVG'
import { kartbildUrl, utsnittForRutt } from '@/lib/kartbild'
import type { Trip } from '@/lib/supabase'
import { useMorktTema } from '@/lib/useMorktTema'

const BRED = '(min-width: 481px)'
const lyssna = (fn: () => void) => { const m = window.matchMedia(BRED); m.addEventListener('change', fn); return () => m.removeEventListener('change', fn) }

/** Klockan och toppradens ikoner täcker kartans övre del, arkets kant den nedre. Rutten läggs emellan. */
const NEDERLUFT = 0.18, OVERLUFT = 0.42

/**
 * Profilens topp: rutterna på en lugn karta med bara vatten och land, den senaste starkast. Inga ortnamn och
 * ingen lapp (Tom 2026-12-31, "superrörigt"): de krockade med toppradens ikoner på iPhone. Utan rutt visas
 * farvattnet runt `omrade`. Ligger i .profil-hero eller .u-profil-hero, som toppraden och tillbakaknappen läser av.
 */
export default function ProfilKarta({ tur, fler, omrade }: { tur: Trip | null; fler: { lat: number; lng: number }[][]; omrade: { lat: number; lng: number }[] }) {
  const bred = useSyncExternalStore(lyssna, () => window.matchMedia(BRED).matches, () => false)
  const mork = useMorktTema()
  const w = bred ? 720 : 400, h = bred ? 400 : 300
  const kartW = bred ? 2560 : 400
  const punkter = (tur?.route_points?.length ?? 0) >= 2 ? tur!.route_points! : null
  const karta = kartbildUrl(utsnittForRutt(omrade, w, h), bred ? '2560x400' : '400x300', mork ? 'mork' : 'ljus')
  return (
    <>
      <div className="pv-karta-yta">
        {punkter ? <RouteMapSVG key={w} points={punkter} fler={fler} w={w} h={h} helBredd nederluft={NEDERLUFT} overluft={OVERLUFT} /> : (
          <>
            <svg viewBox={`0 0 ${kartW} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <rect width={kartW} height={h} style={{ fill: 'var(--map-preview-bg)' }} />
              <KartrutaSvg key={karta} href={karta} x={0} y={0} width={kartW} height={h} />
            </svg>
            <span className="route-map-attr" aria-hidden="true">© OpenMapTiles © OpenStreetMap</span>
          </>
        )}
      </div>
      <div className="pv-karta-skugga" />
      {punkter && <Link className="pv-karta-lank" href={`/tur/${tur!.id}`} aria-label="Öppna den senaste turen på kartan" />}
    </>
  )
}
