'use client'

/**
 * Det man gör med rutten (2026-12-10, ruttsidan med kartan först, Tom valde A).
 *
 * En stor knapp, "Starta turen", och fyra små rutor under den: Logga, Besökt,
 * Spara och Dela. Förut var det här fyra olika lådor med text längs sidan
 * (huvudknapp, två mindre knappar, spara-rutan och dela-rutan). Allt som gick
 * att göra då går att göra nu:
 *
 * - Starta turen: GPS-loggning med rutten kopplad (/spara?planned_route_id=).
 * - Logga: manuell loggning med start och mål ifyllda (/logga/manuell).
 * - Besökt: lägger öarna längs rutten i Min skärgård (useMarkeraBesokt).
 * - Spara: gör rutten till ens egen (useSparaRutt). Rutan syns bara där det
 *   går att spara, precis som förut.
 * - Dela: telefonens egen delameny. Där den saknas (oftast datorn) öppnas
 *   länken att kopiera, WhatsApp och SMS, samma som förut.
 */

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Icon, { type IconName } from '@/components/Icon'
import { useSparaRutt, SparaKontoRuta } from '@/components/useSparaRutt'
import { useMarkeraBesokt } from './useMarkeraBesokt'
import { useViaSok } from './viaKontext'

const ORANGE = '#b5591a'
const GRON = '#157a3e'

type Props = {
  routeId: string
  doneTripId: string | null
  startName: string
  endName: string
  oar: { slugs: string[]; names: string[] }
  spara: { hasOwner: boolean; isLoggedIn: boolean; ownsRoute: boolean }
}

function Ruta({ ikon, label, onClick, href, klar, upptagen, aktiv }: {
  ikon: IconName; label: string; onClick?: () => void; href?: string
  klar?: boolean; upptagen?: boolean; aktiv?: boolean
}) {
  const ruta = (
    <>
      <span style={{
        width: 52, height: 52, borderRadius: 16,
        background: klar ? 'rgba(21,122,62,0.10)' : aktiv ? 'rgba(30,92,130,0.16)' : 'rgba(30,92,130,0.08)',
        color: klar ? GRON : 'var(--sea)',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        opacity: upptagen ? 0.6 : 1,
      }}>
        <Icon name={klar ? 'check' : ikon} size={22} stroke={2} />
      </span>
      <span style={{ fontSize: 12, fontWeight: 600, color: klar ? GRON : 'var(--txt2)', textAlign: 'center', lineHeight: 1.25 }}>
        {label}
      </span>
    </>
  )
  const stil = {
    all: 'unset' as const, boxSizing: 'border-box' as const, cursor: upptagen ? 'wait' : 'pointer',
    flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column' as const,
    alignItems: 'center', gap: 6, textDecoration: 'none',
  }
  if (href) return <Link href={href} className="rv-tryck" style={stil}>{ruta}</Link>
  return (
    <button type="button" className="rv-tryck" onClick={onClick} disabled={upptagen} aria-expanded={aktiv} style={stil}>
      {ruta}
    </button>
  )
}

function DelaPanel({ url, text }: { url: string; text: string }) {
  const [kopierad, setKopierad] = useState(false)
  const waUrl = `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`
  const smsUrl = `sms:?body=${encodeURIComponent(`${text} ${url}`)}`
  const knapp = {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '9px 14px', borderRadius: 10, fontSize: 12, fontWeight: 700, textDecoration: 'none',
  } as const
  return (
    <div style={{ borderRadius: 16, padding: 14, background: 'rgba(30,92,130,0.05)' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <div style={{
          flex: 1, fontSize: 12, color: 'var(--txt3)', background: 'var(--white)',
          padding: '10px 12px', borderRadius: 10,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0,
        }}>
          {url.replace(/^https:\/\//, '')}
        </div>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(url).then(() => {
              setKopierad(true)
              setTimeout(() => setKopierad(false), 2000)
            }).catch(() => {})
          }}
          style={{
            flexShrink: 0, padding: '10px 14px', borderRadius: 10, border: 'none',
            background: kopierad ? 'rgba(42,157,92,0.12)' : 'rgba(10,123,140,0.10)',
            color: kopierad ? '#2a9d5c' : 'var(--sea)',
            fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
          }}
        >
          {kopierad ? 'Kopierad' : 'Kopiera'}
        </button>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        <a href={waUrl} target="_blank" rel="noopener noreferrer" style={{
          ...knapp, background: 'rgba(37,211,102,0.1)', border: '1px solid rgba(37,211,102,0.2)', color: '#128c3e',
        }}>
          WhatsApp
        </a>
        <a href={smsUrl} style={{
          ...knapp, background: 'rgba(10,123,140,0.08)', border: '1px solid rgba(10,123,140,0.15)', color: 'var(--sea)',
        }}>
          <Icon name="mail" size={14} stroke={2} />
          SMS
        </a>
      </div>
    </div>
  )
}

export default function RuttHandlingar({ routeId, doneTripId, startName, endName, oar, spara }: Props) {
  const router = useRouter()
  const [laddar, setLaddar] = useState<'gps' | 'manuell' | null>(null)
  const [panel, setPanel] = useState<'dela' | 'spara' | null>(null)
  const [harDelameny, setHarDelameny] = useState(false)
  const [nyssBesokt, setNyssBesokt] = useState(false)
  const besokt = useMarkeraBesokt(routeId, oar.slugs, oar.names)
  const sparad = useSparaRutt({ routeId, ...spara })
  // Valda stopp (?via=) följer med när man delar eller måste logga in först.
  const via = useViaSok()
  const delaUrl = `https://svalla.se/planera/${routeId}${via}`

  useEffect(() => { setHarDelameny(typeof navigator !== 'undefined' && !!navigator.share) }, [])

  const delaText = `Kolla in ${startName} → ${endName} på Svalla.\n\nSkapa ett gratis konto på Svalla så kan du spara öar och planera dina egna turer.`

  async function ga(till: 'gps' | 'manuell') {
    setLaddar(till)
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      router.push(`/logga-in?returnTo=${encodeURIComponent(`/planera/${routeId}${via}`)}`)
      return
    }
    router.push(till === 'gps' ? `/spara?planned_route_id=${routeId}` : `/logga/manuell?planned_route_id=${routeId}`)
  }

  async function dela() {
    if (harDelameny) {
      try { await navigator.share({ title: 'Rutt på Svalla', text: delaText, url: delaUrl }) } catch { /* avbröt */ }
      return
    }
    setPanel(p => p === 'dela' ? null : 'dela')
  }

  let panelInnehall: ReactNode = null
  if (panel === 'dela') panelInnehall = <DelaPanel url={delaUrl} text={delaText} />
  if (panel === 'spara' && sparad.fall === 'konto') panelInnehall = <SparaKontoRuta routeId={routeId} nyckel={sparad.nyckel} />

  const sparaKlar = sparad.fall === 'agd' || sparad.status === 'saved'

  return (
    <div>
      {doneTripId ? (
        <div style={{
          borderRadius: 16, padding: '14px 16px', background: 'rgba(42,157,92,0.10)',
          border: '1px solid rgba(42,157,92,0.2)', display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span style={{ color: GRON, display: 'inline-flex' }}><Icon name="check" size={20} stroke={2.4} /></span>
          <span style={{ fontSize: 15, fontWeight: 700, color: GRON, flex: 1 }}>Du har gjort den här turen</span>
          <Link href={`/tur/${doneTripId}`} style={{ fontSize: 14, fontWeight: 700, color: 'var(--sea)', textDecoration: 'none' }}>
            Se turen →
          </Link>
        </div>
      ) : (
        <button
          type="button"
          className="rv-tryck"
          onClick={() => ga('gps')}
          disabled={laddar !== null}
          style={{
            all: 'unset', boxSizing: 'border-box', cursor: 'pointer', width: '100%',
            height: 56, borderRadius: 16, background: ORANGE, color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
            fontSize: 17, fontWeight: 700, boxShadow: '0 8px 24px rgba(181,89,26,0.30)',
            opacity: laddar === 'gps' ? 0.7 : 1,
          }}
        >
          <Icon name="navigation" size={20} stroke={2.4} /> Starta turen
        </button>
      )}

      <div style={{ display: 'flex', marginTop: 18, gap: 4 }}>
        {doneTripId
          ? <Ruta ikon="check" label="Turen" href={`/tur/${doneTripId}`} />
          : <Ruta ikon="edit" label={laddar === 'manuell' ? 'Öppnar…' : 'Logga'} upptagen={laddar !== null} onClick={() => ga('manuell')} />}
        {besokt.synlig && (
          <Ruta
            ikon="flag"
            label={besokt.state === 'saving' ? 'Markerar…' : besokt.state === 'error' ? 'Försök igen' : 'Besökt'}
            klar={besokt.state === 'done'}
            upptagen={besokt.state === 'saving'}
            onClick={() => { if (besokt.state !== 'done') setNyssBesokt(true); besokt.klick() }}
          />
        )}
        {sparad.fall && (
          <Ruta
            ikon="bookmark"
            label={sparaKlar ? 'Sparad' : sparad.status === 'saving' ? 'Sparar…' : sparad.status === 'error' ? 'Försök igen' : 'Spara'}
            klar={sparaKlar}
            upptagen={sparad.status === 'saving'}
            aktiv={panel === 'spara'}
            onClick={() => {
              if (sparaKlar) return
              if (sparad.fall === 'claim') { void sparad.handleClaim(); return }
              setPanel(p => p === 'spara' ? null : 'spara')
            }}
          />
        )}
        <Ruta ikon="send" label="Dela" aktiv={panel === 'dela'} onClick={() => { void dela() }} />
      </div>

      {nyssBesokt && besokt.state === 'done' && (
        <p role="status" style={{ margin: '12px 0 0', fontSize: 13, fontWeight: 600, color: GRON, textAlign: 'center' }}>
          {oar.slugs.length === 1 ? `${oar.names[0]} är markerad som besökt.` : `${oar.slugs.length} öar är markerade som besökta i Min skärgård.`}
        </p>
      )}
      {panelInnehall && <div style={{ marginTop: 14 }}>{panelInnehall}</div>}
      {sparad.toast}
    </div>
  )
}
