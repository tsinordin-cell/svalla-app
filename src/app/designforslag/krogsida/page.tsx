import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Icon, { type IconName } from '@/components/Icon'
import BilderOchFotografer from '@/components/BilderOchFotografer'
import { hamtaPlatsSidaBundle, naraPlatserFran, rutterNaraPlatsen } from '@/lib/platsSidaData'
import { Bildbok, oFoto, stalleFoto } from '../guider/underlag'
import '../guider/guider.css'
import './krogsida.css'

/**
 * Krogsidans nedre halva i samma stil som ösidan (2026-12-31, Toms uppdrag om det grafiska).
 * Den övre halvan (foto, namn, boka, öppettider) är bra i dag och rörs inte, så den visas inte här.
 * Samma uppgifter ur databasen som på /upptack/sandhamn-sandhamns-vardshus. Bara i förhandsversioner.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: krogsidan',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

const ORD: Record<string, [string, IconName]> = {
  restaurant: ['Restaurang', 'utensils'], cafe: ['Kafé', 'coffee'], bar: ['Bar', 'beer'],
  shop: ['Butik', 'tag'], attraction: ['Sevärdhet', 'castle'], beach: ['Badplats', 'beach'],
  hotel: ['Hotell', 'bed'], marina: ['Gästhamn', 'anchor'], sauna: ['Bastu', 'fire'],
}
const km = (n: number) => (n < 1 ? `${Math.round((n * 1000) / 50) * 50} m` : `${n.toFixed(1).replace('.', ',')} km`)

export default async function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const b = await hamtaPlatsSidaBundle('sandhamn-sandhamns-vardshus')
  if (!b || typeof b.rad.latitude !== 'number' || typeof b.rad.longitude !== 'number') notFound()
  const bok = new Bildbok()
  const nara = naraPlatserFran(b.naraUnderlag, { id: b.rad.id, latitude: b.rad.latitude, longitude: b.rad.longitude })
  const rutter = rutterNaraPlatsen(b.rutter, b.rad.latitude, b.rad.longitude)
  const o = bok.ta('Mer om Sandhamn', oFoto('sandhamn'))
  return (
    <div className="gd ks">
      <section>
        <h2 className="gd-h2">I närheten</h2>
        <div className="ks-nara">
          {nara.map(p => {
            const foto = bok.ta(p.name, stalleFoto(p.name))
            const [ord, ikon] = ORD[p.type ?? ''] ?? ['Plats', 'pin']
            return (
              <Link key={p.id} href={`/upptack/${p.slug ?? p.id}`}>
                <span className="ks-bild" style={foto ? { backgroundImage: `url("${foto.url}")` } : undefined}>
                  {!foto && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/ikoner/${ikon}.webp`} alt="" width={40} height={40} />
                  )}
                </span>
                <span className="ks-namn"><b>{p.name}</b><small>{ord}</small></span>
                <span className="ks-km">{km(p.km)}</span>
                <Icon name="chevronRight" size={18} stroke={2} />
              </Link>
            )
          })}
        </div>
        <p className="ks-not">Avstånd fågelvägen.</p>
      </section>
      <div className="ks-par">
      {b.turer.length > 0 && (
        <section>
          <h2 className="gd-h2">Turer hit</h2>
          <div className="ks-kar">
            {b.turer.map(t => (
              <Link key={t.id} href={`/tur/${t.id}`} className="ks-kort" style={{ backgroundImage: `url("${t.image}")` }}>
                <b>{t.users.username}</b><span>{new Date(t.created_at).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long' })}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      {rutter.length > 0 && (
        <section>
          <h2 className="gd-h2">Rutter som passar</h2>
          <div className="ks-rader">
            {rutter.map(r => (
              <Link key={r.id} href={`/rutter/${r.id}`}>
                <span className="ks-rutt"><Icon name="route" size={22} stroke={2} /></span>
                <span><b>{r.title}</b><small>{r.start_location} till {r.destination}{r.duration_label ? `. ${r.duration_label.replace('–', ' till ')}` : ''}</small></span>
                <Icon name="chevronRight" size={20} stroke={2} />
              </Link>
            ))}
          </div>
        </section>
      )}
      </div>
      <Link href="/o/sandhamn" className="ks-o" style={o ? { backgroundImage: `url("${o.url}")` } : undefined}>
        <span><b>Mer om Sandhamn</b><small>Båtar, boende, bad och gästhamn</small></span>
        <i aria-hidden="true"><Icon name="arrowRight" size={18} stroke={2.2} /></i>
      </Link>
      <BilderOchFotografer bilder={bok.rader} ort="Sandhamn" />
    </div>
  )
}
