'use client'

/**
 * Kartbild av rutten på ruttkortet (2026-12-10, Tom: "Bygg förhandsvisning", punkt 1).
 *
 * Bara vatten och land, i samma färger som Svallas stora karta. Inga vägar, ingen text. Rutten och
 * prickarna är samma som på ruttsidan: blå linje med vit kant, vit start och orange mål.
 *
 * Kartan är Svallas egen bild (src/lib/kartbild.ts) och rutten ritas ovanpå här, med samma
 * projektion. Till 2026-12-26 hämtades rutor från OpenStreetMaps server och gjordes om till vatten
 * och land pixel för pixel i telefonen. Tills bilden är klar, och om den inte går att hämta, syns
 * den ritade formen (reserv).
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { KartrutaImg } from '@/components/Kartruta'
import { kartbildUrl, projektion, utsnittForRutt } from '@/lib/kartbild'
import { useMorktTema } from '@/lib/useMorktTema'

/** Måttet i KARTBILD_STORLEKAR. Kortet kan visa bilden i en annan storlek. */
const RUTA = 78
const MAX_ZOOM = 13

type Punkt = [number, number] // [lat, lng]

export default function RuttMiniatyr({ punkter, reserv, storlek = RUTA, radie = 14 }: {
  punkter: Punkt[]
  reserv: ReactNode
  /** Bildens sida i px. */
  storlek?: number
  /** Hörnens rundning i px. */
  radie?: number
}) {
  const morkt = useMorktTema()
  const [klar, setKlar] = useState<string | null>(null) // adressen som laddats
  const { karta, d, start, mal } = useMemo(() => {
    if (punkter.length < 2) return { karta: null, d: '', start: [0, 0], mal: [0, 0] }
    const u = utsnittForRutt(punkter.map(([lat, lng]) => ({ lat, lng })), RUTA, RUTA, MAX_ZOOM)
    const till = projektion(u, RUTA, RUTA), xy = punkter.map(([lat, lng]) => till(lat, lng))
    return {
      karta: kartbildUrl(u, '78x78', morkt ? 'mork' : 'ljus'),
      d: xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''),
      start: xy[0]!, mal: xy[xy.length - 1]!,
    }
  }, [punkter, morkt])

  // Till 2026-12-26 sparades färdiga miniatyrer i telefonen. De används inte längre och tar bara plats.
  useEffect(() => {
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('svalla:ruttbild:')) localStorage.removeItem(k) } catch { /* privat läge */ }
  }, [])

  const synlig = karta !== null && klar === karta
  const linje = { d, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  return (
    <div aria-hidden style={{ position: 'relative', width: storlek, height: storlek, borderRadius: radie, flexShrink: 0, overflow: 'hidden' }}>
      {reserv}
      {karta && (
        <div style={{ position: 'absolute', inset: 0, opacity: synlig ? 1 : 0, transition: 'opacity 220ms ease-out' }}>
          <KartrutaImg key={karta} src={karta} width={storlek} height={storlek} loading="lazy" onLoad={() => setKlar(karta)} style={{ display: 'block' }} />
          <svg viewBox={`0 0 ${RUTA} ${RUTA}`} width={storlek} height={storlek} style={{ position: 'absolute', inset: 0 }}>
            {/* Samma lager som ruttsidan (PlaneraMap.tsx): skugga, vit kant, blå linje. */}
            <path {...linje} stroke="rgba(10,40,60,0.18)" strokeWidth={6} />
            <path {...linje} stroke="#ffffff" strokeWidth={4} />
            <path {...linje} stroke="#1e5c82" strokeWidth={2.2} />
            <circle cx={start[0]} cy={start[1]} r={3.3} fill="#ffffff" stroke="rgba(20,48,63,0.45)" strokeWidth={1} />
            <circle cx={mal[0]} cy={mal[1]} r={3.6} fill="#b5591a" stroke="#ffffff" strokeWidth={1.4} />
          </svg>
          <span style={{ position: 'absolute', inset: 0, borderRadius: radie, boxShadow: 'inset 0 0 0 1px rgba(10,40,60,0.12)' }} />
        </div>
      )}
    </div>
  )
}
