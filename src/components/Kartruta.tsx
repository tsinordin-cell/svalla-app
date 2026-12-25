'use client'
import { useEffect, useRef, useState, type ImgHTMLAttributes, type SVGProps } from 'react'

/**
 * En kartruta som aldrig visar telefonens frågetecken (Toms iPhone 2026-12-25: tre av fyra
 * rutor på ett turkort var stora blå frågetecken, som iOS ritar när en bild inte laddas).
 *
 * Rutan syns först när den är hämtad. Misslyckas den provas den en gång till efter tre
 * sekunder, till exempel efter en svacka i nätet på en båt eller ett tåg. Går det inte då heller
 * syns kartans lugna bakgrund, med rutten ovanpå. Bara ett nytt försök: OpenStreetMaps regler.
 *
 * Rutan ritas först i webbläsaren. I serverns HTML kunde den hinna misslyckas innan React
 * lyssnade, och då syntes frågetecknet ändå.
 */
const NYTT_FORSOK_MS = 3000

function useRuta() {
  const [forsok, setForsok] = useState(-1) // -1: inte ritad än
  const [klar, setKlar] = useState(false)
  const klocka = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    setForsok(0)
    return () => { if (klocka.current) clearTimeout(klocka.current) }
  }, [])
  return {
    ritas: forsok >= 0,
    nyckel: forsok,
    synlig: { opacity: klar ? 1 : 0, transition: 'opacity 0.2s ease' },
    onLoad: () => setKlar(true),
    onError: () => {
      if (forsok === 0) klocka.current = setTimeout(() => setForsok(1), NYTT_FORSOK_MS)
    },
  }
}

/** Ruta i en svg-karta. Ge den adressen som key, så att en ny karta börjar om. */
export function KartrutaSvg(p: SVGProps<SVGImageElement>) {
  const r = useRuta()
  if (!r.ritas) return null
  // React lyssnar på load och error även på svg:ns <image> (react-dom, samma gren som img).
  // eslint-disable-next-line react/no-unknown-property
  return <image key={r.nyckel} {...p} onLoad={r.onLoad} onError={r.onError} style={{ ...p.style, ...r.synlig }} />
}

/** Ruta som vanlig bild. Ge den adressen som key, så att en ny karta börjar om. */
export function KartrutaImg(p: ImgHTMLAttributes<HTMLImageElement>) {
  const r = useRuta()
  if (!r.ritas) return null
  // eslint-disable-next-line @next/next/no-img-element
  return <img key={r.nyckel} {...p} alt="" onLoad={r.onLoad} onError={r.onError} style={{ ...p.style, ...r.synlig }} />
}
