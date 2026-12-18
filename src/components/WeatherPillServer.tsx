/**
 * WeatherPillServer — väderpill utan klientberoende.
 *
 * Serverkomponent: datan hämtas innan sidan skickas, så det finns inget
 * "Laddar…"-tillstånd som kan fastna. Se weatherServer.ts för bakgrunden.
 *
 * Går vädret inte att hämta renderas ingenting. En saknad pill är ärligare
 * än en som snurrar.
 */
import Icon from './Icon'
import {
  fetchCurrentWeather, weatherDesc, windDirLabel, beaufort,
} from '@/lib/weatherServer'
import { SMHI_KALLA } from '@/lib/smhiSymbol'

export default async function WeatherPillServer({
  lat, lng, plats, tone = 'onDark', variant = 'pill',
}: {
  lat: number
  lng: number
  /** Ortnamnet som vädret gäller. Utan det vet man inte var vädret är (granskningen 2026-11-22). */
  plats?: string
  /** onDark = ljus text på mörk hero. onLight = mörk text på ljus yta. */
  tone?: 'onDark' | 'onLight'
  /**
   * pill = rundad ruta. rad = bara texten på en rad, utan ruta (2026-12-10, Tom
   * punkt 3 på /planera: mindre blått fält, vädret på en rad). Får raden inte
   * plats kortas beskrivningen med "…", SMHI står alltid kvar.
   */
  variant?: 'pill' | 'rad'
}) {
  const v = await fetchCurrentWeather(lat, lng)
  if (!v) return null

  const { icon, text } = weatherDesc(v.weatherCode, v.isDay)
  const mörk = tone === 'onDark'
  const färg = mörk ? 'rgba(255,255,255,0.92)' : 'var(--txt)'
  const dämpad = mörk ? 'rgba(255,255,255,0.62)' : 'var(--txt3)'

  if (variant === 'rad') {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, maxWidth: '100%', minWidth: 0,
        fontSize: 13, color: färg, whiteSpace: 'nowrap',
      }}>
        {plats && <span style={{ fontWeight: 700, flexShrink: 0 }}>{plats}</span>}
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, flexShrink: 0 }}>
          <Icon name={icon} size={15} aria-hidden />
          {v.tempC}°
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
          <Icon name="wind" size={14} aria-hidden />
          {v.windMs.toLocaleString('sv-SE')} m/s {windDirLabel(v.windDir)}
        </span>
        <span style={{ color: dämpad, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {beaufort(v.windMs)} · {text}
        </span>
        {/* Källa: SMHI:s villkor kräver att SMHI anges (src/lib/smhi.ts). */}
        <span title="Källa: SMHI" style={{ color: dämpad, fontSize: 11, flexShrink: 0 }}>{SMHI_KALLA}</span>
      </div>
    )
  }

  return (
    <div style={{
      // Bryts på två rader när den inte får plats: på /planera var den bredare än en
      // mobilskärm på 375 px (UX-genomgången 2026-12-01). Varje del bryts inte inuti.
      // 2026-12-09 (Tom, "Kör 1–3"): 12 px, tätare luft och utan lodstreck, så raden
      // får plats på en rad på en 390 px bred telefon. Delarna skiljs åt av ikonerna.
      display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', rowGap: 2, maxWidth: '100%',
      padding: '7px 12px', borderRadius: 20,
      background: mörk ? 'rgba(255,255,255,0.14)' : 'var(--white)',
      border: mörk ? '1px solid rgba(255,255,255,0.16)' : '1px solid var(--border)',
      fontSize: 12, color: färg, whiteSpace: 'nowrap',
    }}>
      {plats && <span style={{ fontWeight: 700 }}>{plats}</span>}
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
        <Icon name={icon} size={15} aria-hidden />
        {v.tempC}°
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <Icon name="wind" size={14} aria-hidden />
        {v.windMs.toLocaleString('sv-SE')} m/s {windDirLabel(v.windDir)}
      </span>
      <span style={{ color: dämpad }}>
        {beaufort(v.windMs)} · {text}
      </span>
      {/* Källa: SMHI:s villkor kräver att SMHI anges (src/lib/smhi.ts). */}
      <span title="Källa: SMHI" style={{ color: dämpad, fontSize: 11 }}>{SMHI_KALLA}</span>
    </div>
  )
}
