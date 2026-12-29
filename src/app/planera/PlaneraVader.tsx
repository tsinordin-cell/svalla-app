'use client'
/**
 * Väderraden på Planera följer starten (2026-12-29, Tom: "Ja, bygg det").
 *
 *  1. Vald starthamn, eller startpunkt i Färja och buss: vädret där.
 *  2. Ingen vald: vädret där man är, men bara om positionen redan delas.
 *     Raden frågar aldrig om lov (lib/delatPosition).
 *  3. Annars, eller utanför SMHI:s område: Vaxholm, som förut.
 *
 * Servern skickar med Vaxholms väder. Raden är dold tills det är klart att
 * Vaxholm är rätt ort, så att fel ort aldrig blinkar förbi. Ett litet skript
 * (PlaneraVaderServer) visar den redan innan React startat för den som inte
 * delar sin position, och startar React aldrig visas den ändå (globals.css).
 *
 * Ort och siffror byts alltid samtidigt. Medan nytt väder hämtas står det gamla
 * kvar med sitt eget ortnamn, nedtonat.
 *
 * Namnet på den egna platsen: en hamn eller ö inom en kilometer, annars samma
 * uppslag som i Flöde, annars "Din position".
 */
import { useEffect, useState } from 'react'
import VaderRad from '@/components/VaderRad'
import type { CurrentWeather } from '@/lib/weatherServer'
import { fetchOrtnamn, fetchWeatherAt, inomSmhi } from '@/lib/weatherGrid'
import { hamtaTillatenPosition, platstillstand, senastePosition, type Position } from '@/lib/delatPosition'
import { kandOrtNara, type Vaderort } from '@/lib/vaderort'
import { useSatt } from './sattKontext'

/** Står när positionen saknar ortnamn. Vi hittar inte på en ort. */
export const UTAN_ORTNAMN = 'Din position'
const VADER_MAX_MS = 8000
const NAMN_MAX_MS = 1500

type Rad = { namn: string; vader: CurrentWeather | null }

async function hamtaRad(ort: { namn: string | null; lat: number; lng: number }, signal: AbortSignal): Promise<Rad> {
  const [v, namn] = await Promise.all([
    fetchWeatherAt(ort.lat, ort.lng, signal).catch(() => null),
    ort.namn ?? kandOrtNara(ort.lat, ort.lng) ?? Promise.race([
      fetchOrtnamn(ort.lat, ort.lng, signal).catch(() => null),
      new Promise<null>(r => setTimeout(() => r(null), NAMN_MAX_MS)),
    ]),
  ])
  return {
    namn: namn ?? UTAN_ORTNAMN,
    vader: v && { tempC: v.temp, windMs: v.windSpeed, windDir: v.windDir, weatherCode: v.weatherCode, isDay: v.isDay === 1 },
  }
}

export default function PlaneraVader({ standard, standardVader }: {
  standard: Vaderort
  /** Hämtat på servern. Null när SMHI inte svarade; då försöker webbläsaren en gång till. */
  standardVader: CurrentWeather | null
}) {
  const { vaderort } = useSatt()
  const [position, setPosition] = useState<Position | null>(null)
  const [sokning, setSokning] = useState<'vantar' | 'soker' | 'klar'>('vantar')
  const [rad, setRad] = useState<Rad>({ namn: standard.namn, vader: standardVader })
  const [avgjord, setAvgjord] = useState(false)
  const [hamtar, setHamtar] = useState(false)

  useEffect(() => {
    let borta = false
    let tillstand: PermissionStatus | null = null

    function klar(p: Position | null) {
      if (borta) return
      const giltig = p && inomSmhi(p.lat, p.lng) ? p : null
      setPosition(giltig)
      setSokning('klar')
      // I samma uppdatering, så att raden inte döms ut och göms en bildruta.
      if (!giltig && standardVader) setAvgjord(true)
    }
    async function las() {
      if (borta) return
      if (tillstand?.state !== 'granted') { klar(null); return }
      setSokning('soker')
      klar(await hamtaTillatenPosition())
    }

    const nyss = senastePosition()
    if (nyss) { klar(nyss); return () => { borta = true } }
    void platstillstand().then(t => {
      if (borta) return
      tillstand = t
      t?.addEventListener?.('change', las)
      return las()
    })
    return () => { borta = true; tillstand?.removeEventListener?.('change', las) }
  }, [standardVader])

  useEffect(() => {
    // Vald start väntar inte på positionen.
    if (!vaderort && sokning !== 'klar') return
    const standardRad: Rad = { namn: standard.namn, vader: standardVader }
    const visa = (r: Rad) => { setRad(r); setAvgjord(true); setHamtar(false) }
    if (!vaderort && !position && standardVader) { visa(standardRad); return }

    let borta = false
    const ctrl = new AbortController()
    const tid = setTimeout(() => ctrl.abort(), VADER_MAX_MS)
    setHamtar(true)
    void hamtaRad(vaderort ?? (position ? { namn: null, ...position } : standard), ctrl.signal).then(r => {
      clearTimeout(tid)
      if (borta) return
      // Inget väder för positionen: Vaxholm, som utan position.
      visa(!r.vader && !vaderort && standardVader ? standardRad : r)
    })
    return () => { borta = true; clearTimeout(tid); ctrl.abort() }
  }, [vaderort, position, sokning, standard, standardVader])

  const lage = avgjord
    ? (hamtar ? 'byter' : 'klar')
    : (sokning === 'vantar' && !vaderort ? 'vantar' : 'hamtar')

  return (
    <div className="planera-vader" data-vader={lage} aria-live="polite" suppressHydrationWarning>
      <VaderRad vader={rad.vader} plats={rad.namn} />
    </div>
  )
}
