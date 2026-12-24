'use client'
/**
 * Annonsrutnätet på /forum/loppis, med filter.
 *
 * Varför klientkomponent (rester efter revisionen, 2026-10-07): filtret
 * (?cat=, ?priceMin=, ?priceMax=, ?location=) styr bara vad som SYNS, inte
 * vilken resurs som visas. Så länge servern läste query-strängen tvingades
 * hela kategorisidan att renderas om vid varje besök (uppmätt: x-vercel-cache
 * MISS, private/no-store). Nu renderar servern alla annonser i HTML:en och
 * den här komponenten filtrerar dem. Samma mönster som ProfileTabs.tsx
 * (CLAUDE.md p27): utgångsläget är "inget filter" på både server och klient,
 * URL:en läses en gång efter montering, och hålls sedan i synk med
 * history.replaceState så att ett filter går att dela och bokmärka.
 */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import type { ListingData } from '@/lib/forum'
import { SvallaSegel } from '@/components/SvallaLogo'
import { radbrytRubrik, utdrag } from '@/lib/forum-utils'
import TradLista from '../TradLista'
import Tomt from '../Tomt'
import LoppisFilters, { TOMT_FILTER, type LoppisFilter } from '@/components/LoppisFilters'

export type ThreadWithListing = {
  id: string
  title: string
  body: string
  created_at: string
  /** Antal svar, och om tråden är ett startinlägg. Visas bara för trådar utan annons. */
  svar: number
  startinlagg: boolean
  /** Boostad vid sidans generering (servern jämför boosted_until med klockan). */
  boostad: boolean
  listing_data?: ListingData | null
  author?: { username: string; avatar: string | null } | null
}

function formatPrice(price?: number): string {
  if (typeof price !== 'number' || !Number.isFinite(price)) return 'Pris på förfrågan'
  if (price === 0) return 'Skänkes'
  return `${new Intl.NumberFormat('sv-SE').format(price)} kr`
}

function filterFranUrl(search: string): LoppisFilter {
  const sp = new URLSearchParams(search)
  const tal = (v: string | null) => {
    if (!v) return null
    const n = Number(v.replace(/[^0-9]/g, ''))
    return Number.isFinite(n) && v.replace(/[^0-9]/g, '') !== '' ? n : null
  }
  const cat = sp.get('cat')
  const location = sp.get('location')?.trim()
  return {
    cat: cat && cat !== 'Alla' ? cat : null,
    priceMin: tal(sp.get('priceMin')),
    priceMax: tal(sp.get('priceMax')),
    location: location ? location : null,
  }
}

function urlFranFilter(filter: LoppisFilter): string {
  const sp = new URLSearchParams()
  if (filter.cat) sp.set('cat', filter.cat)
  if (filter.priceMin !== null) sp.set('priceMin', String(filter.priceMin))
  if (filter.priceMax !== null) sp.set('priceMax', String(filter.priceMax))
  if (filter.location) sp.set('location', filter.location)
  const qs = sp.toString()
  return qs ? `/forum/loppis?${qs}` : '/forum/loppis'
}

export default function LoppisGrid({ threads }: { threads: ThreadWithListing[] }) {
  // Utgångsläget måste vara samma på server och klient, annars blir det
  // hydreringsfel. Därför alltid "inget filter" först; URL:en läses efter mount.
  const [filter, setFilter] = useState<LoppisFilter>(TOMT_FILTER)

  useEffect(() => {
    setFilter(filterFranUrl(window.location.search))
  }, [])

  function byt(next: LoppisFilter) {
    setFilter(next)
    window.history.replaceState(null, '', urlFranFilter(next))
  }

  // Bara annonser med listing_data (gamla forum-trådar utan visas inte i grid)
  const allAds = threads.filter(t => !!t.listing_data)
  const legacyThreads = threads.filter(t => !t.listing_data)

  const filtered = allAds.filter(t => {
    const ld = t.listing_data!
    if (filter.cat && ld.category !== filter.cat) return false
    if (filter.priceMin !== null) {
      if (typeof ld.price !== 'number' || ld.price < filter.priceMin) return false
    }
    if (filter.priceMax !== null) {
      if (typeof ld.price !== 'number' || ld.price > filter.priceMax) return false
    }
    if (filter.location && !ld.location?.toLowerCase().includes(filter.location.toLowerCase())) return false
    return true
  })

  // Boostade annonser sorteras först. Inom varje grupp behålls den ursprungliga
  // ordningen (senast last_reply_at från Supabase).
  const ads = [
    ...filtered.filter(t => t.boostad),
    ...filtered.filter(t => !t.boostad),
  ]

  return (
    <>
      {/* Filter-rad (alltid synlig om det finns annonser totalt) */}
      {allAds.length > 0 && (
        <LoppisFilters filter={filter} onChange={byt} totalCount={allAds.length} filteredCount={ads.length} />
      )}

      {/* Inga matchande efter filter */}
      {allAds.length > 0 && ads.length === 0 && (
        <Tomt ikon="tag" rubrik="Inga annonser matchar" text="Prova ett annat pris, en annan plats eller en annan kategori.">
          <button type="button" className="fo-ny fo-ny--ljus" onClick={() => byt(TOMT_FILTER)}>Visa alla annonser</button>
        </Tomt>
      )}

      {ads.length > 0 && (
        <ul className="fo-annonser">
          {ads.map(t => {
            const ld = t.listing_data!
            const status = ld.status ?? 'aktiv'
            const bild = ld.images?.[0]
            return (
              <li key={t.id}>
                <Link href={`/forum/loppis/${t.id}`} className={status === 'sald' ? 'fo-annons fo-annons--sald' : 'fo-annons'}>
                  <div className="fo-annons-bild">
                    {bild
                      ? <Image src={bild} alt="" fill sizes="(max-width: 639px) 50vw, 240px" style={{ objectFit: 'cover' }} loading="lazy" />
                      : <span className="fo-annons-utan"><SvallaSegel size={30} color="currentColor" />Ingen bild</span>}
                    <div className="fo-annons-marken">
                      {status !== 'aktiv' && <span className="fo-annons-marke">{status === 'sald' ? 'Såld' : 'Reserverad'}</span>}
                      {t.boostad && <span className="fo-annons-marke fo-annons-marke--boost">Boostad</span>}
                    </div>
                  </div>
                  <div className="fo-annons-text">
                    <div className="fo-annons-pris">{formatPrice(ld.price)}</div>
                    <h3 className="fo-annons-titel">{radbrytRubrik(t.title)}</h3>
                    {ld.location && <div className="fo-annons-plats">{ld.location}</div>}
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      {legacyThreads.length > 0 && (
        <section aria-labelledby="fo-loppistradar">
          {allAds.length > 0 && <div className="fo-h"><h2 id="fo-loppistradar">Diskussioner</h2></div>}
          <TradLista rader={legacyThreads.map(t => ({
            id: t.id,
            kategori: 'loppis',
            titel: t.title,
            utdrag: utdrag(t.body),
            om: t.author?.username ?? 'Borttagen användare',
            bild: t.author?.avatar ?? null,
            svar: t.svar,
            startinlagg: t.startinlagg,
          }))} />
        </section>
      )}
    </>
  )
}
