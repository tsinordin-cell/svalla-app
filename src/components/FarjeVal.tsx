'use client'
/**
 * "Vart ska du?" på Färjor: skriv en ö och gå till öns svar. Under ligger alla öar per område.
 * Allt finns i HTML från servern, så listan fungerar även för Google och utan sökning.
 */
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { sokO, sokPlats, type FarjeOmrade, type SokPlats } from '@/lib/farjelista-sok'

const VANLIGA = ['sandhamn', 'vaxholm', 'grinda', 'uto', 'moja', 'finnhamn']

/** medPlatser: hittar även krogar, hamnar och butiker. Namnen hämtas först när någon använder rutan. */
export function FarjeSok({ omraden, medPlatser = false }: { omraden: FarjeOmrade[]; medPlatser?: boolean }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const alla = omraden.flatMap(o => o.oar)
  const [platser, setPlatser] = useState<SokPlats[] | null>(null)
  const hamtar = useRef<Promise<SokPlats[] | null> | null>(null)
  const [laddar, setLaddar] = useState(false)
  const hamta = () => {
    if (!medPlatser || hamtar.current) return hamtar.current
    setLaddar(true)
    hamtar.current = fetch('/api/discovery?type=namn', { signal: AbortSignal.timeout(8000) })
      .then(r => r.ok ? r.json() as Promise<SokPlats[]> : Promise.reject())
      .then(d => { setPlatser(d); return d })
      .catch(() => { hamtar.current = null; return null })
      .finally(() => setLaddar(false))
    return hamtar.current
  }
  // Det som skrevs innan sidan laddat klart (långsamt nät) ska räknas. Går sökningen iväg ännu tidigare tar /sok emot den.
  const falt = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const v = falt.current?.value
    if (v) { setQ(v); hamta() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const oar = sokO(alla, q)
  const traffar = [
    ...oar.slice(0, medPlatser ? 4 : 6).map(o => ({ href: `/o/${o.slug}`, namn: o.namn, kort: o.kort })),
    ...(platser ? sokPlats(platser, q, 7 - Math.min(oar.length, 4)) : []).map(p => ({ href: `/upptack/${p.slug}`, namn: p.namn, kort: [p.typ, p.o].filter(Boolean).join(' · ') })),
  ]
  // "arholma försvar": ingen träff på hela frasen, så visa det första ordet hellre än inget
  const forsta = q.trim().split(/\s+/)[0] ?? ''
  const narmast = medPlatser && platser && traffar.length === 0 && forsta !== q.trim() && forsta.length > 3 ? sokO(alla, forsta)[0] : undefined
  const vantar = medPlatser && !platser && laddar && traffar.length === 0
  const skrivet = q.trim().length > 0

  return (
    <div className="fv">
      <form role="search" action="/sok" className="fv-rad" onSubmit={async e => {
        e.preventDefault()
        // Den som trycker Visa innan namnen hunnit fram ska ändå komma rätt
        const sen = traffar[0] || !skrivet || platser ? null : sokPlats(await hamta() ?? [], q, 1)[0]
        if (traffar[0]) router.push(traffar[0].href)
        else if (sen) router.push(`/upptack/${sen.slug}`)
        else if (skrivet) router.push(`/sok?q=${encodeURIComponent(q.trim())}`)
      }}>
        <Icon name="search" size={20} aria-hidden />
        <input ref={falt} name="q" type="search" value={q} onFocus={hamta} onChange={e => { hamta(); setQ(e.target.value) }} placeholder={medPlatser ? 'Ö, krog eller hamn' : 'Skriv en ö'} aria-label={medPlatser ? 'Vart ska du? Skriv en ö, krog eller hamn' : 'Vart ska du? Skriv en ö'} autoComplete="off" />
        <button type="submit">Visa</button>
      </form>
      <p className="fv-antal" role="status">{skrivet ? `${traffar.length} ${traffar.length === 1 ? 'träff' : 'träffar'}` : ''}</p>
      {skrivet ? (
        traffar.length > 0 ? (
          <ul className="fv-lista fv-traffar">
            {traffar.map(o => (
              <li key={o.href}><Link href={o.href}><span><b>{o.namn}</b>{o.kort && <span>{o.kort}</span>}</span><Icon name="arrowRight" size={18} aria-hidden /></Link></li>
            ))}
          </ul>
        ) : (
          <p className="fv-tom">{vantar ? 'Letar.' : medPlatser ? 'Vi hittar inget som heter så.' : 'Vi hittar ingen ö som heter så.'} {narmast ? <Link href={`/o/${narmast.slug}`}>Visa {narmast.namn}</Link> : <Link href={`/sok?q=${encodeURIComponent(q.trim())}`}>Sök på hela Svalla</Link>}</p>
        )
      ) : (
        <div className="fv-vanliga">
          {VANLIGA.map(s => alla.find(o => o.slug === s)).filter(o => !!o).map(o => <Link key={o.slug} href={`/o/${o.slug}`}>{o.namn}</Link>)}
        </div>
      )}
    </div>
  )
}
