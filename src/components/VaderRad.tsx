/**
 * Vädret på en rad: ort, temperatur, vind och SMHI (utseendet från 2026-12-10,
 * Tom punkt 3 på /planera). Används av både WeatherPillServer och PlaneraVader.
 * Får raden inte plats kortas beskrivningen först, och ortnamnet bara när inget
 * annat finns att korta. SMHI står alltid kvar. Utan väder står orten kvar med en kort förklaring, i samma höjd.
 */
import Icon from './Icon'
import { weatherDesc, windDirLabel, beaufort, type CurrentWeather } from '@/lib/weatherServer'
import { SMHI_KALLA } from '@/lib/smhiSymbol'
import { ljusIkonSrc, ljusVaderikon, VADERIKON_PX, type Ikonval, type LjusIkon } from '@/lib/vaderradIkon'

function LjusBild({ namn, px }: { namn: LjusIkon; px: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={ljusIkonSrc(namn)} width={px} height={px} alt="" aria-hidden decoding="async" style={{ flexShrink: 0, display: 'block', objectFit: 'contain' }} />
}

export default function VaderRad({ vader, plats, tone = 'onDark', ikoner = 'ljusa' }: {
  vader: CurrentWeather | null
  plats?: string
  tone?: 'onDark' | 'onLight'
  /** Bara för förhandsvisningen: jämför med ikonerna som de var, eller med tilläggen. */
  ikoner?: Ikonval
}) {
  const mörk = tone === 'onDark'
  const färg = mörk ? 'rgba(255,255,255,0.92)' : 'var(--txt)'
  const dämpad = mörk ? 'rgba(255,255,255,0.62)' : 'var(--txt3)'
  const desc = vader ? weatherDesc(vader.weatherCode, vader.isDay) : null
  const ljus = mörk && vader && desc ? ljusVaderikon(desc.icon, vader.weatherCode, vader.isDay, ikoner) : null

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8, maxWidth: '100%', minWidth: 0,
      fontSize: 13, color: färg, whiteSpace: 'nowrap',
    }}>
      {plats && <span style={{ fontWeight: 700, flexShrink: 0, maxWidth: 'calc(100% - 200px)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{plats}</span>}
      {vader && desc ? (
        <>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, flexShrink: 0 }}>
            {ljus ? <LjusBild namn={ljus} px={VADERIKON_PX} /> : <Icon name={desc.icon} size={15} aria-hidden />}
            {vader.tempC}°
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
            {mörk && ikoner === 'fler' ? <LjusBild namn="wind" px={16} /> : <Icon name="wind" size={14} aria-hidden />}
            {vader.windMs.toLocaleString('sv-SE')} m/s {windDirLabel(vader.windDir)}
          </span>
          {/* Finns det mindre än 64 px kvar bryts beskrivningen ner till en dold rad, i stället
              för att visa en halv bokstav efter ett långt ortnamn. */}
          <span style={{ display: 'flex', flexWrap: 'wrap', minWidth: 0, height: '1.5em', lineHeight: 1.5, overflow: 'hidden', color: dämpad }}>
            <span style={{ width: 0, height: '100%' }} />
            <span style={{ flex: '1 1 64px', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {beaufort(vader.windMs)} · {desc.text}
            </span>
          </span>
          {/* Källa: SMHI:s villkor kräver att SMHI anges (src/lib/smhi.ts). */}
          <span title="Källa: SMHI" style={{ color: dämpad, fontSize: 11, flexShrink: 0 }}>{SMHI_KALLA}</span>
        </>
      ) : (
        <span style={{ color: dämpad, flexShrink: 0 }}>Vädret kunde inte hämtas</span>
      )}
    </div>
  )
}
