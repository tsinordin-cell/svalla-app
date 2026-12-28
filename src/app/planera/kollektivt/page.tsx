import type { Metadata } from 'next'
import Link from 'next/link'
import { kollektivaMal, kollektivtMal } from '@/lib/kollektivaMal'
import KollektivFranTill from '../KollektivFranTill'
import { parseTransitDate } from '@/lib/transitDate'
import KollektivResa from './KollektivResa'
import { startEtikett } from '@/lib/kollektivResa'
import { tolkaFran } from '@/lib/avgangsplatser'

/**
 * Resesidan för Färja och buss i Planera (2026-12-17, Tom: "Ja, du kan börja
 * bygga" på upplägg A). Resan dit, sista båten hem och hur länge man hinner
 * vara på ön, med tider live från Trafiklab via /api/transit/resa.
 * Publik (undantag i middleware), så att en delad länk fungerar utan konto.
 * ?till=<slug>&datum=YYYY-MM-DD&fran=position|<knutpunkt>
 */
export const metadata: Metadata = {
  title: 'Färja och buss till skärgården',
  robots: { index: false, follow: true },
}

const HAV = 'linear-gradient(160deg, #13202f 0%, #1b3550 50%, #1e5c82 100%)'
const SERIF = 'var(--font-display), Georgia, serif'

export default async function Page({ searchParams }: { searchParams: Promise<{ till?: string; datum?: string; fran?: string }> }) {
  const { till, datum, fran } = await searchParams
  const mal = kollektivtMal(till)
  const dag = parseTransitDate(datum)
  const franTolkat = tolkaFran(fran)
  const franPosition = franTolkat !== 'ogiltig' && franTolkat.slag === 'position'
  const franPlats = franTolkat !== 'ogiltig' && franTolkat.slag === 'plats' ? franTolkat.plats : null
  const franSlug = franPlats?.slug ?? null

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', paddingBottom: 'calc(var(--fb-top) + 16px)' }}>
      <div className="under-klockan under-klockan--mork" style={{
        position: 'relative', background: HAV, overflow: 'hidden',
        padding: '10px 20px 34px', paddingTop: 'calc(12px + env(safe-area-inset-top, 0px))',
      }}>
        <div style={{ maxWidth: 560, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <Link href="/planera?satt=farja" prefetch={false} aria-label="Tillbaka till Planera" style={{
              width: 34, height: 34, borderRadius: 17, border: '1px solid rgba(255,255,255,0.16)', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.12)',
            }}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 19l-7-7 7-7" /></svg>
            </Link>
            <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)' }}>
              Färja och buss
            </span>
          </div>
          <h1 style={{ fontFamily: SERIF, fontSize: 28, fontWeight: 700, lineHeight: 1.12, color: '#fff', margin: '0 0 6px', letterSpacing: '-0.01em' }}>
            {mal ? `Till ${mal.namn}` : 'Välj en ö'}
          </h1>
          <p style={{ fontSize: 14, lineHeight: 1.45, color: 'rgba(255,255,255,0.78)', margin: 0 }}>
            {mal
              ? (franPosition ? 'Från där du är.' : `Från ${startEtikett(franPlats?.namn ?? mal.avgangshamn)}.`)
              : 'Välj ö och dag, så visar Svalla båten dit och sista båten hem.'}
          </p>
        </div>
        <svg aria-hidden viewBox="0 0 390 28" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -1, width: '100%', height: 28, display: 'block' }}>
          <path d="M0 18 C 65 4, 130 4, 195 14 S 325 26, 390 10 L 390 28 L 0 28 Z" fill="var(--bg)" />
        </svg>
      </div>

      <div style={{ maxWidth: 560, margin: '0 auto', padding: '4px 16px 0' }}>
        {mal ? (
          <KollektivResa
            mal={{ slug: mal.slug, namn: mal.namn, avgangshamn: mal.avgangshamn, tagline: mal.tagline, chips: mal.chips, stangd: mal.stangd }}
            startDag={dag === 'ogiltigt' ? null : dag}
            franPosition={franPosition}
            franSlug={franSlug}
          />
        ) : (
          // Länken saknar en ö vi har båttider för: samma ruta som på Planera, så att man kan välja direkt.
          <div style={{ marginTop: 8 }}>
            <KollektivFranTill mal={kollektivaMal().map(m => ({ slug: m.slug, namn: m.namn, region: m.region, avgangshamn: m.avgangshamn, destStopId: m.destStopId, originStopId: m.originStopId }))} />
          </div>
        )}
      </div>
    </div>
  )
}
