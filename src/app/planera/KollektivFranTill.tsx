'use client'
/**
 * Rutan med Från, Till och dag när Färja och buss är valt på Planera
 * (2026-12-17, upplägg A). Samma vita ruta, rader och knapp som FranTill,
 * så att de två lägena ser ut som samma sida.
 *
 *  - Från: öns vanliga startpunkt (förvalt, t.ex. Strömkajen), "Där jag är nu"
 *    eller en verifierad knutpunkt (Strömkajen, Slussen, Stavsnäs vinterhamn
 *    med flera). Positionen frågas efter först på resesidan, och skickas
 *    aldrig i adressen. Knutpunkten står i adressen som fran=<slug>.
 *  - Till: bara öar och orter med Trafiklab-verifierad brygga (kollektivaMal).
 *  - Dag: i dag och 14 dagar framåt, samma gräns som båttiderna på /utflykt.
 * Väljarna är telefonens egna (select under raden), som i FranTill.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { MAX_TRANSIT_DAYS_AHEAD } from '@/lib/transitDate'
import { dagEtikett, kommandeDagar, kortHamn } from '@/lib/kollektivResa'
import { avgangsplats, grupperadeAvgangsplatser, kollektivResaHref } from '@/lib/avgangsplatser'

const BLA = '#1e5c82'

/** Det klienten behöver om varje mål. */
export type MalIVal = { slug: string; namn: string; region: string; avgangshamn: string; destStopId?: string; originStopId?: string }

const KNAPP: React.CSSProperties = {
  marginTop: 6, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
  padding: '11px 16px', borderRadius: 14, textDecoration: 'none', border: 'none', cursor: 'pointer',
  color: '#fff', fontSize: 15, fontWeight: 800, fontFamily: 'inherit',
  boxShadow: '0 4px 12px rgba(30,92,130,0.24)', boxSizing: 'border-box',
  // Bakgrunden sist, se FranTill (regeln D1 i globals.css).
  background: BLA,
}

function idagStockholm(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
}


export default function KollektivFranTill({ mal }: { mal: MalIVal[] }) {
  const [fran, setFran] = useState('hamn')
  const [till, setTill] = useState('')
  const [dag, setDag] = useState('')
  // Dagens datum sätts först i webbläsaren, så att servern och telefonen inte visar olika dagar.
  const [idag, setIdag] = useState<string | null>(null)
  const tillRef = useRef<HTMLSelectElement>(null)

  useEffect(() => { const d = idagStockholm(); setIdag(d); setDag(d) }, [])

  const grupper = useMemo(() => {
    const regioner = Array.from(new Set(mal.map(m => m.region)))
    return regioner.map(r => ({ region: r, mal: mal.filter(m => m.region === r) }))
  }, [mal])
  const dagar = useMemo(() => (idag ? kommandeDagar(idag, MAX_TRANSIT_DAYS_AHEAD + 1) : []), [idag])

  const valt = mal.find(m => m.slug === till) ?? null
  const knutpunkter = useMemo(() => grupperadeAvgangsplatser(valt), [valt])
  const valdPlats = avgangsplats(fran)
  // Om ön byts och den valda knutpunkten inte hör dit längre, tillbaka till vanlig startpunkt.
  useEffect(() => {
    if (fran === 'hamn' || fran === 'position') return
    if (!valdPlats || !knutpunkter.some(g => g.platser.some(p => p.slug === fran))) setFran('hamn')
  }, [fran, valdPlats, knutpunkter])
  // Startpunkten är den Svalla räknar båttiderna från: en kaj (Strömkajen) eller en
  // station (Stockholm C) där resan med buss eller tåg och båt börjar.
  const franText = fran === 'position'
    ? 'Där jag är nu'
    : valdPlats
      ? valdPlats.namn
      : valt ? kortHamn(valt.avgangshamn) : 'Vanlig startpunkt'
  const href = valt ? kollektivResaHref({ slug: valt.slug, dag, idag, fran }) : null

  function oppnaTill() {
    const el = tillRef.current
    if (!el) return
    el.focus()
    try { el.showPicker?.() } catch { /* äldre webbläsare: fokus räcker */ }
  }

  return (
    <div className="planera-yta" style={{
      background: 'var(--white)', borderRadius: 20, padding: 6,
      boxShadow: '0 12px 32px rgba(0,0,0,0.28)',
    }}>
      <div style={{ position: 'relative' }}>
        <label style={RAD}>
          {fran === 'position' ? (
            <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={BLA} strokeWidth={3} strokeLinecap="round" style={{ flexShrink: 0 }}>
              <circle cx="12" cy="12" r="5" /><path d="M12 1v4M12 19v4M1 12h4M19 12h4" />
            </svg>
          ) : (
            <span aria-hidden style={{ width: 13, height: 13, borderRadius: 7, flexShrink: 0, border: `2.5px solid ${BLA}`, background: 'var(--white)', boxSizing: 'border-box' }} />
          )}
          <Text etikett="Från" varde={franText} tom={!valt && fran === 'hamn'} />
          <select aria-label="Från" value={fran} onChange={e => setFran(e.target.value)} style={VALJARE}>
            <option value="hamn">{valt ? `${kortHamn(valt.avgangshamn)} (vanlig startpunkt)` : 'Vanlig startpunkt'}</option>
            <option value="position">Där jag är nu</option>
            {knutpunkter.map(g => (
              <optgroup key={g.grupp} label={g.grupp}>
                {g.platser.map(p => <option key={p.slug} value={p.slug}>{p.namn}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <div style={{ height: 1, background: 'rgba(10,30,50,0.08)', margin: '0 14px 0 44px' }} />
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <label style={{ ...RAD, flex: 1, minWidth: 0, paddingRight: 8 }}>
            <span aria-hidden style={{ width: 13, height: 13, borderRadius: 7, flexShrink: 0, border: '2.5px solid var(--acc)', background: 'var(--acc)', boxSizing: 'border-box' }} />
            <Text etikett="Till" varde={valt?.namn ?? 'Välj ö'} tom={!valt} />
            <select ref={tillRef} aria-label="Till" value={till} onChange={e => setTill(e.target.value)} style={VALJARE}>
              <option value="">Välj ö</option>
              {grupper.map(g => (
                <optgroup key={g.region} label={g.region}>
                  {g.mal.map(m => <option key={m.slug} value={m.slug}>{m.namn}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          {/* Dagen som en liten knapp till höger om målet, som i en kartapp. */}
          <label className="planera-chip" style={{
            position: 'relative', flexShrink: 0, marginRight: 8, padding: '7px 11px', borderRadius: 999,
            display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer',
            fontSize: 12.5, fontWeight: 700, color: BLA, background: 'rgba(30,92,130,0.08)',
          }}>
            <Icon name="calendar" size={13} stroke={2.3} />
            <span>{idag && dag ? dagEtikett(dag, idag) : 'I dag'}</span>
            <select aria-label="Dag" value={dag} onChange={e => setDag(e.target.value)} style={VALJARE}>
              {dagar.map(d => <option key={d} value={d}>{idag ? dagEtikett(d, idag) : d}</option>)}
            </select>
          </label>
        </div>
        <span aria-hidden style={{ position: 'absolute', left: 20, top: 33, height: 32, borderLeft: '2px dotted rgba(30,92,130,0.35)' }} />
      </div>

      {href ? (
        <Link href={href} style={KNAPP}>
          <BatIkon />
          Visa resan
        </Link>
      ) : (
        <button type="button" onClick={oppnaTill} style={KNAPP}>
          <BatIkon />
          Välj ö
        </button>
      )}
    </div>
  )
}

const RAD: React.CSSProperties = { position: 'relative', display: 'flex', alignItems: 'center', gap: 14, padding: '8px 14px', cursor: 'pointer' }
const VALJARE: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', fontSize: 16 }

function Text({ etikett, varde, tom }: { etikett: string; varde: string; tom: boolean }) {
  return (
    <span style={{ flex: 1, minWidth: 0 }}>
      <span style={{ display: 'block', fontSize: 10.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--txt3)' }}>{etikett}</span>
      <span style={{
        display: 'block', fontSize: 15, fontWeight: tom ? 500 : 700,
        color: tom ? 'var(--txt3)' : 'var(--txt)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
      }}>{varde}</span>
    </span>
  )
}

function BatIkon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3.5 15.5 5.5 19h13l2-3.5H3.5Z" /><path d="M6 15.5V10h12v5.5" /><path d="M9.5 10V6.5h5V10" />
    </svg>
  )
}
