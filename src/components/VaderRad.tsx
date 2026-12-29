/**
 * Vädret på en rad: ort, temperatur, vind och SMHI (utseendet från 2026-12-10,
 * Tom punkt 3 på /planera). Används av både WeatherPillServer och PlaneraVader.
 * Får raden inte plats kortas beskrivningen först, sedan ortnamnet. SMHI står
 * alltid kvar. Utan väder står orten kvar med en kort förklaring, i samma höjd.
 */
import Icon from './Icon'
import { weatherDesc, windDirLabel, beaufort, type CurrentWeather } from '@/lib/weatherServer'
import { SMHI_KALLA } from '@/lib/smhiSymbol'

export default function VaderRad({ vader, plats, tone = 'onDark' }: {
  vader: CurrentWeather | null
  plats?: string
  tone?: 'onDark' | 'onLight'
}) {
  const mörk = tone === 'onDark'
  const färg = mörk ? 'rgba(255,255,255,0.92)' : 'var(--txt)'
  const dämpad = mörk ? 'rgba(255,255,255,0.62)' : 'var(--txt3)'
  const desc = vader ? weatherDesc(vader.weatherCode, vader.isDay) : null

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8, maxWidth: '100%', minWidth: 0,
      fontSize: 13, color: färg, whiteSpace: 'nowrap',
    }}>
      {plats && <span style={{ fontWeight: 700, flexShrink: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{plats}</span>}
      {vader && desc ? (
        <>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, flexShrink: 0 }}>
            <Icon name={desc.icon} size={15} aria-hidden />
            {vader.tempC}°
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
            <Icon name="wind" size={14} aria-hidden />
            {vader.windMs.toLocaleString('sv-SE')} m/s {windDirLabel(vader.windDir)}
          </span>
          <span style={{ color: dämpad, flexShrink: 1000, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {beaufort(vader.windMs)} · {desc.text}
          </span>
          {/* Källa: SMHI:s villkor kräver att SMHI anges (src/lib/smhi.ts). */}
          <span title="Källa: SMHI" style={{ color: dämpad, fontSize: 11, flexShrink: 0 }}>{SMHI_KALLA}</span>
        </>
      ) : (
        <span style={{ color: dämpad, flexShrink: 0 }}>Vädret går inte att hämta just nu</span>
      )}
    </div>
  )
}
