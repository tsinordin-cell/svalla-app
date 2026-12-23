'use client'
/**
 * "Vart ska du?" på Färjor: skriv en ö och gå till öns svar. Under ligger alla öar per område.
 * Allt finns i HTML från servern, så listan fungerar även för Google och utan sökning.
 */
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { sokO, type FarjeOmrade } from '@/lib/farjelista-sok'

const VANLIGA = ['sandhamn', 'vaxholm', 'grinda', 'uto', 'moja', 'finnhamn']

export function FarjeSok({ omraden }: { omraden: FarjeOmrade[] }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const alla = omraden.flatMap(o => o.oar)
  const traffar = sokO(alla, q)
  const skrivet = q.trim().length > 0

  return (
    <div className="fv">
      <form role="search" className="fv-rad" onSubmit={e => {
        e.preventDefault()
        if (traffar[0]) router.push(`/o/${traffar[0].slug}`)
        else if (skrivet) router.push(`/sok?q=${encodeURIComponent(q.trim())}`)
      }}>
        <Icon name="search" size={20} aria-hidden />
        <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Skriv en ö" aria-label="Vart ska du? Skriv en ö" autoComplete="off" />
        <button type="submit">Visa</button>
      </form>
      <p className="fv-antal" role="status">{skrivet ? `${traffar.length} ${traffar.length === 1 ? 'träff' : 'träffar'}` : ''}</p>
      {skrivet ? (
        traffar.length > 0 ? (
          <ul className="fv-lista fv-traffar">
            {traffar.map(o => (
              <li key={o.slug}><Link href={`/o/${o.slug}`}><span><b>{o.namn}</b>{o.kort && <span>{o.kort}</span>}</span><Icon name="arrowRight" size={18} aria-hidden /></Link></li>
            ))}
          </ul>
        ) : (
          <p className="fv-tom">Vi hittar ingen ö som heter så. <Link href={`/sok?q=${encodeURIComponent(q.trim())}`}>Sök på hela Svalla</Link></p>
        )
      ) : (
        <div className="fv-vanliga">
          {VANLIGA.map(s => alla.find(o => o.slug === s)).filter(o => !!o).map(o => <Link key={o.slug} href={`/o/${o.slug}`}>{o.namn}</Link>)}
        </div>
      )}
    </div>
  )
}
