'use client'
import { decimal } from '@/lib/gps'
import { useEffect, useState } from 'react'
import {
  fetchWeatherAt, fetchPlaceName, weatherDesc, windDirLabel,
  STANDARD_VADERPUNKT, inomSmhi, type WeatherPoint,
} from '@/lib/weatherGrid'
import { noteraPosition } from '@/lib/delatPosition'
import { emojiToIcon } from '@/lib/iconMap'
import Icon from '@/components/Icon'
import { SMHI_KALLA } from '@/lib/smhiSymbol'

// Utan GPS: samma punkt som Utforska-kartans startvy, så att siffrorna stämmer
// överens mellan Flöde och Utforska (fixlistan nr 6, 2026-11-23).
const FALLBACK_LAT = STANDARD_VADERPUNKT.lat
const FALLBACK_LNG = STANDARD_VADERPUNKT.lng

// SMHI:s punktprognos (/api/vader) täcker bara Norden, lat 54–72 och lng 4–32.
// En position utanför (t.ex. någon i USA med GPS på) fick 400 och raden
// försvann helt. Då används standardpunkten i stället, som utan GPS (inomSmhi).

export default function FeedWeatherRow({ position }: {
  /** Bara för förhandsvisning: tvinga en position i stället för GPS. */
  position?: { lat: number; lng: number }
} = {}) {
  const [data,  setData]  = useState<WeatherPoint | null>(null)
  const [place, setPlace] = useState<string | null>(null)

  useEffect(() => {
    const ctrl = new AbortController()

    function load(lat: number, lng: number) {
      if (!inomSmhi(lat, lng)) { lat = FALLBACK_LAT; lng = FALLBACK_LNG }
      fetchWeatherAt(lat, lng, ctrl.signal)
        .then(w => { if (!ctrl.signal.aborted && w) setData(w) })
        .catch(() => {})
      fetchPlaceName(lat, lng, ctrl.signal)
        .then(n => { if (!ctrl.signal.aborted && n) setPlace(n) })
        .catch(() => {})
    }

    if (position) {
      load(position.lat, position.lng)
    } else if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => {
          noteraPosition(pos.coords.latitude, pos.coords.longitude)
          load(pos.coords.latitude, pos.coords.longitude)
        },
        ()  => load(FALLBACK_LAT, FALLBACK_LNG),
        { timeout: 5000, maximumAge: 300_000 },
      )
    } else {
      load(FALLBACK_LAT, FALLBACK_LNG)
    }

    return () => ctrl.abort()
  }, [position?.lat, position?.lng]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!data) return null

  const desc = weatherDesc(data.weatherCode, data.isDay)

  return (
    <div style={{
      // 2026-11-27 (Tom): tätare mot hälsningen (2 → 0) och mot I vinter under (10 → 0).
      maxWidth: 640, margin: '0 auto', padding: '0 20px',
      display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'nowrap', overflow: 'hidden',
      fontSize: 13, color: 'var(--txt3)', fontWeight: 500,
    }}>
      <span style={{lineHeight: 1, flexShrink: 0}} aria-hidden><Icon name={emojiToIcon(desc.emoji)} size={15} /></span>
      <span style={{ fontWeight: 700, color: 'var(--txt2)', flexShrink: 0 }}>{data.temp}°</span>
      <span style={{ opacity: 0.4, flexShrink: 0 }}>·</span>
      <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="var(--sea)" strokeWidth={2}
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
        <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
        <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
        <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
      </svg>
      <span style={{ flexShrink: 0 }}>{decimal(data.windSpeed)} m/s {windDirLabel(data.windDir)}</span>
      {place && (
        <>
          <span style={{ opacity: 0.4, flexShrink: 0 }}>·</span>
          <span style={{
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            fontWeight: 600, color: 'var(--txt2)',
          }}>{place}</span>
        </>
      )}
      {/* Källa: SMHI:s villkor kräver att SMHI anges (src/lib/smhi.ts). */}
      <span style={{ opacity: 0.4, flexShrink: 0 }}>·</span>
      <span title="Källa: SMHI" style={{ flexShrink: 0, fontSize: 11 }}>{SMHI_KALLA}</span>
    </div>
  )
}
