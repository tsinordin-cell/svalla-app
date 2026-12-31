import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import WeatherPillServer from '@/components/WeatherPillServer'
import { ISLAND_COORDS } from '@/lib/islandCoords'
import { kollektivaMal } from '@/lib/kollektivaMal'
import PlaneraVy from '@/app/planera/PlaneraVy'
import PlaneraVaderServer from '@/app/planera/PlaneraVaderServer'
import VaderRad from '@/components/VaderRad'
import type { Ikonval } from '@/lib/vaderradIkon'
import { hamtaFardigaTurer } from '@/app/planera/fardigaTurer'
import { simulera } from './simulera'

/**
 * Förhandsvisning (2026-12-29): väderraden på Planera följer starthamnen eller
 * positionen. Samma vy som /planera för en utloggad, men positionen låtsas vara
 * en annan, så att alla lägen kan provas var man än är. Finns bara i
 * förhandsversioner, aldrig på svalla.se.
 *  ?lage=sandhamn | orust | hav | usa | nekad | fraga | gammal-safari | gps-fel
 *        | langsam | vaderfel | vaderfel-position
 *  ?fore=1 visar raden som den är på svalla.se i dag.
 *  ?ram=390 visar sidan i en ram med den bredden (telefon).
 *  ?matt=1 visar vad raden har gjort: visade orter, platsfrågor, väderanrop, höjd.
 *  ?symbol=19 låtsas ett väder (SMHI:s symbol 1–27), &natt=1 på natten,
 *  &ikoner=forut | ljusa | fler väljer ikonerna (2026-12-31, ljusa väderikoner).
 *  ?satt=farja öppnar Färja och buss.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: väderraden på Planera',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

const VAXHOLM = ISLAND_COORDS.find(o => o.slug === 'vaxholm')!

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const p = await searchParams
  const ram = Number(p.ram)
  const symbol = Number(p.symbol)
  const latsas = symbol >= 1 && symbol <= 27
  if (ram >= 280 && ram <= 900) {
    const q = new URLSearchParams(Object.entries(p).filter((e): e is [string, string] => !!e[1] && e[0] !== 'ram'))
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#fff' }}>
        <iframe title="Telefon" src={`/designforslag/planera-vader?${q}`} style={{ width: ram, height: '100%', border: 'none', display: 'block' }} />
      </div>
    )
  }
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: simulera(p.lage ?? '', p.matt === '1') }} />
      <PlaneraVy
        inloggad={false}
        myRoutes={[]}
        turer={await hamtaFardigaTurer()}
        kollektivaMal={kollektivaMal().map(m => ({ slug: m.slug, namn: m.namn, region: m.region, avgangshamn: m.avgangshamn, destStopId: m.destStopId, originStopId: m.originStopId }))}
        satt={p.satt === 'farja' ? 'farja' : 'bat'}
        vader={latsas
          ? <div className="planera-vader" data-vader="klar">
              <VaderRad plats={p.ort ?? 'Sandhamn'} ikoner={(['forut', 'fler'].includes(p.ikoner ?? '') ? p.ikoner : 'ljusa') as Ikonval}
                vader={{ tempC: 4, windMs: 5.7, windDir: 225, weatherCode: symbol, isDay: p.natt !== '1' }} />
            </div>
          : p.fore === '1'
          ? <WeatherPillServer lat={VAXHOLM.lat} lng={VAXHOLM.lng} plats={VAXHOLM.name} variant="rad" />
          : <PlaneraVaderServer />}
      />
    </>
  )
}
