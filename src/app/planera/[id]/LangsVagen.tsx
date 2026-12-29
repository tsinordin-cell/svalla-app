'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import Icon, { type IconName } from '@/components/Icon'
import SaveIslandButton from '@/components/SaveIslandButton'
import { minnsRutten } from '@/lib/franRutt'
import type { IslandChip } from '@/lib/islandsAlongRoute'

/**
 * "Längs vägen" — öarna och stoppen längs rutten, i den ordning man passerar
 * dem, i två grupper: Stopp och Öar.
 *
 * 2026-12-12 (Max punkt 3, Tom valde "Direkt, lägg till med plus"): en lista
 * under kartan i stället för en rad kort i sidled. Varje rad har platsens
 * bild där vi har en (annars kategoriikonen), och stoppen har en knapp:
 * plus lägger till stoppet i rutten, minus tar bort det. Rutten börjar alltid
 * direkt från start till mål; sjöleden, tiden och sträckan räknas om i
 * PlaneraRouteSection när man trycker.
 *
 * Öarna har spara-hjärtat som förut och leder till sin ösida. Stoppen leder
 * till sin platssida när man trycker på namnet.
 */

export type LangsPost = {
  key: string
  namn: string
  typ: string
  under: string
  ikon: IconName
  farg: string
  distKm: number
  href: string
  /** Bara för öar: spara-hjärtat och öns egenskaper. */
  o?: { slug: string; chips: IslandChip[] }
  /** Bara för stopp: läget, för att lägga till stoppet i rutten. */
  stopp?: { lat: number; lng: number }
  /** Bild vi redan har (ösidans foto, platsens egen bild eller lagrat foto). */
  bild?: string
  /** Fotograf och licens för Commons-bilder. Ska visas. */
  kredit?: { text: string; href: string | null }
}

const CHIP: Record<IslandChip, { label: string; icon: IconName }> = {
  'gästhamn': { label: 'Gästhamn', icon: 'anchor' },
  krog:       { label: 'Krog',     icon: 'utensils' },
  bad:        { label: 'Bad',      icon: 'waves' },
  bastu:      { label: 'Bastu',    icon: 'sun' },
  natur:      { label: 'Natur',    icon: 'leaf' },
  barn:       { label: 'Med barn', icon: 'child' },
  lugnt:      { label: 'Lugnt',    icon: 'moon' },
}

const kmText = (d: number) => (d < 1 ? '<1 km' : `${String(Math.round(d * 10) / 10).replace('.', ',')} km`)

type Props = {
  poster: LangsPost[]
  intressen: string[]
  /** Nycklarna för stoppen som ligger i rutten. */
  valda: string[]
  onVaxla: (key: string) => void
  /** Stoppet vars plus/minus just räknas om. */
  laddar: string | null
  /** Stopp som inte gick att nå, med beskedet. */
  fel: { key: string; text: string } | null
  /** Falskt när det inte finns någon sjöväg att lägga stopp på. */
  kanLaggaTill: boolean
}

export default function LangsVagen({ poster, intressen, valda, onVaxla, laddar, fel, kanLaggaTill }: Props) {
  // Stopp och öar var för sig (Tom 2026-12-29, "mer strukturerad"): de har olika
  // knappar, plus och hjärta, och stod blandade i samma lista.
  const stopp = poster.filter(p => p.stopp)
  const oar = poster.filter(p => !p.stopp)
  const grupper = [
    { rubrik: 'Stopp', under: kanLaggaTill ? 'Tryck på plus för att lägga till ett stopp i rutten.' : null, poster: stopp },
    { rubrik: 'Öar', under: null, poster: oar },
  ].filter(g => g.poster.length > 0)
  const krediter = poster.filter(p => p.bild && p.kredit)

  return (
    <section aria-labelledby="langs-vagen">
      <h2 id="langs-vagen" className="rv-rubrik">Längs vägen</h2>
      {poster.length > 0 && <p style={{ fontSize: 13, color: 'var(--txt3)', margin: '4px 0 0' }}>Avstånden är räknade från rutten.</p>}

      {poster.length === 0 ? (
        <div style={{ borderRadius: 18, padding: '18px 16px', background: 'rgba(30,92,130,0.05)', marginTop: 12 }}>
          <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--txt)', margin: '0 0 6px' }}>Inga registrerade stopp längs rutten</p>
          <p style={{ fontSize: 13, color: 'var(--txt3)', margin: '0 0 12px', lineHeight: 1.5 }}>
            Vi hittade inga platser som matchar dina intressen ({intressen.length > 0 ? intressen.join(', ') : 'alla'}) längs den här sträckan. Det kan bero på att rutten går utanför skärgårdsområden vi täcker, eller att platser ännu inte lagts till.
          </p>
          <Link href="/upptack" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--sea)', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>
            <Icon name="compass" size={18} /> Utforska platser i hela skärgården
          </Link>
        </div>
      ) : (
        <>
          {grupper.map(g => (
            <div key={g.rubrik} style={{ marginTop: 18 }}>
              <h3 className="rv-delrubrik">{g.rubrik} <span style={{ color: 'var(--txt3)', fontWeight: 500 }}>{g.poster.length}</span></h3>
              {g.under && <p style={{ fontSize: 13, color: 'var(--txt3)', margin: '2px 0 0' }}>{g.under}</p>}
        <ul className="rv-lista">
          {g.poster.map(p => {
            const vald = valda.includes(p.key)
            const omvag = !p.o && p.distKm > 5
            const radFel = fel?.key === p.key ? fel.text : null
            const upptagen = laddar === p.key
            return (
              <li key={p.key} className={vald ? 'rv-rad rv-rad-vald' : 'rv-rad'}>
                {/* Minns rutten, så att ö- och platssidan kan visa vägen tillbaka hit. */}
                <Link href={p.href} className="rv-rad-lank" onClick={() => minnsRutten(p.href)}>
                  <Tumme bild={p.bild} ikon={p.ikon} farg={p.farg} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{
                      display: 'block', fontSize: 15, fontWeight: 700, color: 'var(--txt)', lineHeight: 1.25,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>
                      {p.namn}
                    </span>
                    <span style={{ display: 'block', fontSize: 12.5, color: 'var(--txt3)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {vald ? (
                        <span style={{ color: 'var(--sea)', fontWeight: 700 }}>I rutten</span>
                      ) : (
                        <>{p.o ? '' : `${p.typ} · `}<span style={omvag ? { color: '#c05010', fontWeight: 700 } : undefined}>{kmText(p.distKm)}{omvag ? ' omväg' : ''}</span></>
                      )}
                      {/* Öns namn upprepas inte när det redan står i platsens namn. */}
                      {p.under && !p.namn.includes(p.under) ? ` · ${p.under}` : ''}
                    </span>
                    {p.o && p.o.chips.length > 0 && (
                      <span style={{ display: 'flex', gap: 7, marginTop: 5, color: 'var(--txt3)' }}>
                        {p.o.chips.map(c => (
                          <span key={c} title={CHIP[c].label} aria-label={CHIP[c].label} style={{ display: 'inline-flex' }}>
                            <Icon name={CHIP[c].icon} size={13} stroke={2.2} />
                          </span>
                        ))}
                      </span>
                    )}
                    {radFel && (
                      <span role="alert" style={{ display: 'block', fontSize: 12.5, color: '#b3352f', fontWeight: 600, marginTop: 3 }}>
                        {radFel}
                      </span>
                    )}
                  </span>
                </Link>
                {p.o && (
                  <span className="rv-rad-knapp">
                    <SaveIslandButton islandSlug={p.o.slug} islandName={p.namn} variant="icon" />
                  </span>
                )}
                {p.stopp && kanLaggaTill && (
                  <span className="rv-rad-knapp">
                    <button
                      type="button"
                      className={vald ? 'rv-plus rv-plus-vald' : 'rv-plus'}
                      onClick={() => onVaxla(p.key)}
                      disabled={laddar !== null}
                      aria-pressed={vald}
                      aria-label={vald ? `Ta bort ${p.namn} ur rutten` : `Lägg till ${p.namn} i rutten`}
                    >
                      {upptagen ? (
                        <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2.6} aria-hidden style={{ animation: 'planera-spin 0.9s linear infinite' }}>
                          <path strokeLinecap="round" d="M12 3a9 9 0 0 1 9 9" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" aria-hidden>
                          <path d="M5 12h14" />
                          {!vald && <path d="M12 5v14" />}
                        </svg>
                      )}
                    </button>
                  </span>
                )}
              </li>
            )
          })}
        </ul>
            </div>
          ))}
        </>
      )}

      {krediter.length > 0 && (
        <details style={{ fontSize: 12, color: 'var(--txt3)', lineHeight: 1.7, margin: '10px 0 0' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Bildkällor (Wikimedia Commons)</summary>
          <p style={{ margin: '8px 0 0' }}>
            {krediter.map((p, i) => (
              <span key={p.key}>
                {i > 0 && ' · '}
                {p.namn}:{' '}
                {p.kredit!.href
                  ? <a href={p.kredit!.href} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>{p.kredit!.text}</a>
                  : p.kredit!.text}
              </span>
            ))}
          </p>
        </details>
      )}
    </section>
  )
}

/** Bild i raden. Om bilden inte går att hämta visas kategorins ikon i stället för en trasig bild. */
function Tumme({ bild, ikon, farg }: { bild?: string; ikon: IconName; farg: string }) {
  const [trasig, setTrasig] = useState(false)
  const visaBild = !!bild && !trasig
  return (
    <span className="rv-tumme" style={visaBild ? undefined : { background: `${farg}14`, color: farg }}>
      {visaBild ? (
        <Image src={bild} alt="" fill sizes="64px" style={{ objectFit: 'cover' }} onError={() => setTrasig(true)} />
      ) : (
        <Icon name={ikon} size={22} stroke={2} />
      )}
    </span>
  )
}
