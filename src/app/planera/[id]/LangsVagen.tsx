import Link from 'next/link'
import Icon, { type IconName } from '@/components/Icon'
import SaveIslandButton from '@/components/SaveIslandButton'
import type { IslandChip } from '@/lib/islandsAlongRoute'

/**
 * "Längs vägen" (2026-12-10, ruttsidan med kartan först, Tom valde A).
 *
 * Öarna och stoppen längs rutten i en enda rad med kort, i den ordning man
 * passerar dem. Förut två listor under varandra. Varje kort leder dit det
 * gjorde förut: ön till sin ösida (/o/…), stoppet till sin platssida
 * (/upptack/…). Hjärtat på öarna sparar ön i Min skärgård som förut, och
 * öns egenskaper (gästhamn, krog, bad …) står som små ikoner.
 *
 * I mobilen bläddrar man i sidled, på datorn står korten två och två.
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

export default function LangsVagen({ poster, intressen }: { poster: LangsPost[]; intressen: string[] }) {
  return (
    <section aria-labelledby="langs-vagen">
      <h2 id="langs-vagen" style={{
        fontFamily: 'inherit', fontSize: 19, fontWeight: 700, color: 'var(--txt)',
        margin: '0 0 12px', letterSpacing: '-0.01em',
      }}>
        Längs vägen {poster.length > 0 && <span style={{ color: 'var(--txt3)', fontWeight: 500 }}>{poster.length}</span>}
      </h2>

      {poster.length === 0 ? (
        <div style={{ borderRadius: 18, padding: '18px 16px', background: 'rgba(30,92,130,0.05)' }}>
          <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--txt)', margin: '0 0 6px' }}>Inga registrerade stopp längs rutten</p>
          <p style={{ fontSize: 13, color: 'var(--txt3)', margin: '0 0 12px', lineHeight: 1.5 }}>
            Vi hittade inga platser som matchar dina intressen ({intressen.length > 0 ? intressen.join(', ') : 'alla'}) längs den här sträckan. Det kan bero på att rutten går utanför skärgårdsområden vi täcker, eller att platser ännu inte lagts till.
          </p>
          <Link href="/upptack" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--sea)', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>
            <Icon name="compass" size={18} /> Utforska platser i hela skärgården
          </Link>
        </div>
      ) : (
        <div className="rv-langs">
          {poster.map(p => {
            const omvag = !p.o && p.distKm > 5
            return (
              <div key={p.key} className="rv-tryck rv-kort" style={{
                position: 'relative', borderRadius: 18, background: 'var(--white)',
                boxShadow: '0 1px 2px rgba(0,30,50,0.06), 0 6px 18px rgba(0,30,50,0.06)',
              }}>
                <Link href={p.href} style={{ display: 'block', padding: 14, textDecoration: 'none', height: '100%', boxSizing: 'border-box' }}>
                  <span style={{
                    width: 38, height: 38, borderRadius: '50%',
                    background: `${p.farg}14`, color: p.farg,
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {/* 2026-12-10 (Tom): ikonen var liten i cirkeln, 19 → 26 px. De målade ikonerna har luft runt sig. */}
                    <Icon name={p.ikon} size={26} stroke={2} />
                  </span>
                  <span style={{
                    display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                    fontSize: 14, fontWeight: 700, color: 'var(--txt)', marginTop: 12, lineHeight: 1.25, minHeight: 35,
                  }}>
                    {p.namn}
                  </span>
                  <span style={{ display: 'block', fontSize: 12, color: 'var(--txt3)', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {p.typ} · <span style={omvag ? { color: '#c05010', fontWeight: 700 } : undefined}>{kmText(p.distKm)}{omvag ? ' omväg' : ''}</span>
                  </span>
                  {p.under && (
                    <span style={{ display: 'block', fontSize: 11.5, color: 'var(--txt3)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {p.under}
                    </span>
                  )}
                  {p.o && p.o.chips.length > 0 && (
                    <span style={{ display: 'flex', gap: 6, marginTop: 8, color: 'var(--txt3)' }}>
                      {p.o.chips.map(c => (
                        <span key={c} title={CHIP[c].label} aria-label={CHIP[c].label} style={{ display: 'inline-flex' }}>
                          <Icon name={CHIP[c].icon} size={13} stroke={2.2} />
                        </span>
                      ))}
                    </span>
                  )}
                </Link>
                {p.o && (
                  <span style={{ position: 'absolute', top: 10, right: 10 }}>
                    <SaveIslandButton islandSlug={p.o.slug} islandName={p.namn} variant="icon" />
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
