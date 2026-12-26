'use client'
import { ruttArAnvandbar, harTal } from '@/lib/dela-klistermarken'
import { kortPlats, oarForPlats } from '@/lib/loggade-oar'
import Image from 'next/image'
import Link from 'next/link'
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import type { Trip } from '@/lib/supabase'
import LikeButton from './LikeButton'
import Comments from './Comments'
import TripShareModal from './TripShareModal'
import TurBildvisare from './TurBildvisare'
import dynamic from 'next/dynamic'
import ShareTripModal from './ShareTripModal'
import Icon from '@/components/Icon'
import RouteMapSVG from './RouteMapSVG'
import ProfileTeaserPopover from './ProfileTeaserPopover'
import TripActions from './TripActions'
import { formatDurationMin } from '@/lib/gps'
import { timeAgoKompakt, absoluteDate } from '@/lib/utils'
import { renderMentions } from './Comments'
import { fontSize, fontWeight } from '@/lib/tokens'

// Leaflet laddas först när någon öppnar en rutt, inte med flödet.
const TurKartvisare = dynamic(() => import('./TurKartvisare'), { ssr: false })

function fmt(n: number, dec = 1) {
  return n % 1 === 0 ? n.toString() : n.toFixed(dec).replace('.', ',')   // decimalkomma (2026-11-02)
}

/**
 * next/image kräver whitelistad domän i next.config.ts (remotePatterns).
 * Om en bild-URL kommer från en domän som INTE finns där kraschar rendringen.
 * Den här helpern returnerar true bara för URL:er vi vet att next/image klarar.
 * Alla andra URL:er serveras via plain <img> längre ner i komponenten.
 */
function isNextImageSafe(url: string): boolean {
  if (!url) return false
  try {
    const u = new URL(url)
    if (u.hostname.endsWith('.supabase.co')) return true
    if (u.hostname === 'images.unsplash.com') return true
    return false
  } catch {
    return false
  }
}

/** Returns true if the URL points to a video file */
function isVideo(url: string): boolean {
  try {
    const path = new URL(url).pathname.toLowerCase()
    return /\.(mp4|mov|webm|m4v)(\?|$)/.test(path)
  } catch {
    return /\.(mp4|mov|webm|m4v)(\?|$)/i.test(url)
  }
}

// Boat type → inline SVG icon (no emoji)
function BoatIcon({ type, size = 13 }: { type: string; size?: number }) {
  const s = size
  // Sailboat
  if (type === 'Segelbåt' || type === 'Katamaran' || type === 'Segeljolle') return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}>
      <path d="M2 20h20M12 4v12M12 4L5 16h14L12 4Z" />
    </svg>
  )
  // Motorboat / RIB
  if (type === 'Motorbåt' || type === 'RIB') return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}>
      <path d="M2 18h20l-3-6H5l-3 6Z" /><path d="M7 12V8l5-3 5 3v4" />
    </svg>
  )
  // Kayak / SUP — paddle
  if (type === 'Kajak' || type === 'SUP') return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}>
      <ellipse cx="12" cy="18" rx="9" ry="3" /><path d="M12 4v14" /><path d="M8 8l4-4 4 4" />
    </svg>
  )
  // Default — anchor
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}>
      <circle cx="12" cy="5" r="3" /><line x1="12" y1="8" x2="12" y2="22" /><path d="M5 12H2a10 10 0 0020 0h-3" />
    </svg>
  )
}



/** CSS scroll-snap photo carousel — no external deps */
function PhotoCarousel({
  photos, alt, priority, onError, idx, onIdxChange, sizes,
}: {
  photos: string[]
  alt: string
  priority?: boolean
  onError: (i: number) => void
  idx: number
  onIdxChange: (i: number) => void
  sizes?: string
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const ticking   = useRef(false)

  // Sync dot indicator on scroll
  function handleScroll() {
    if (ticking.current) return
    ticking.current = true
    requestAnimationFrame(() => {
      ticking.current = false
      const el = scrollRef.current
      if (!el) return
      const w = el.offsetWidth
      const i = Math.round(el.scrollLeft / w)
      onIdxChange(i)
    })
  }

  function scrollTo(i: number) {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({ left: i * el.offsetWidth, behavior: 'smooth' })
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* Scroll container */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        onClick={e => e.stopPropagation()}
        style={{
          display: 'flex',
          width: '100%', height: '100%',
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        } as React.CSSProperties}
      >
        {photos.map((src, i) => (
          <div key={src} style={{
            position: 'relative',
            flexShrink: 0,
            width: '100%', height: '100%',
            scrollSnapAlign: 'start',
            background: '#000',
          }}>
            {isVideo(src) ? (
              <video
                src={src}
                muted
                playsInline
                autoPlay
                loop
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : isNextImageSafe(src) ? (
              <Image
                src={src}
                alt={`${alt} ${i + 1}`}
                fill
                className="object-cover"
                sizes={sizes ?? '100vw'}
                priority={priority && i === 0}
                onError={() => onError(i)}
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={src}
                alt={`${alt} ${i + 1}`}
                loading={priority && i === 0 ? 'eager' : 'lazy'}
                decoding="async"
                onError={() => onError(i)}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
              />
            )}
          </div>
        ))}
      </div>

      {/* Dot indicators */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          position: 'absolute', bottom: 8, left: 0, right: 0,
          display: 'flex', justifyContent: 'center', gap: 5,
          pointerEvents: 'none',
        }}
      >
        {photos.map((_, i) => (
          <button
            key={i}
            onClick={e => { e.stopPropagation(); scrollTo(i) }}
            aria-label={`Bild ${i + 1} av ${photos.length}`}
            aria-pressed={i === idx}
            style={{
              width: i === idx ? 16 : 5,
              height: 5, borderRadius: 3,
              background: i === idx ? '#fff' : 'rgba(255,255,255,0.5)',
              transition: 'width .2s, background .2s',
              cursor: 'pointer',
              pointerEvents: 'all',
              border: 'none', padding: 0,
            }}
          />
        ))}
      </div>

      {/* Counter badge (top-right) */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          position: 'absolute', top: 8, right: 8,
          background: 'rgba(0,0,0,0.45)',
          backdropFilter: 'blur(4px)',
          borderRadius: 20, padding: '3px 8px',
          fontSize: 11, fontWeight: fontWeight.bold, color: '#fff',
          pointerEvents: 'none',
        }}
      >
        {idx + 1}/{photos.length}
      </div>
    </div>
  )
}

/**
 * variant 'kort' (standard): det rundade kortet, som på /tagg och tidigare i flödet.
 * variant 'band' (flödet, 2026-11-27, förhandsvisning): "loggbok i band". Inlägget
 * går kant i kant i kolumnen, platsen är en tagg (2026-11-27), siffrorna står under texten och
 * bilden eller kartan ligger kant i kant. Bara FeedTabs skickar 'band'.
 */
export default function TripCard({ trip, priority = false, variant = 'kort' }: { trip: Trip; priority?: boolean; variant?: 'kort' | 'band' }) {
  const band = variant === 'band'
  const router = useRouter()
  const [imgErr,        setImgErr]        = useState(false)
  const [expanded,      setExpanded]      = useState(false)
  const [showShareDM,   setShowShareDM]   = useState(false)
  const [photoErrors,   setPhotoErrors]   = useState<Set<number>>(new Set())
  const [photoIdx,      setPhotoIdx]      = useState(0)
  const [lightbox,      setLightbox]      = useState<'photo' | 'map' | null>(null)

  const username = trip.users?.username ?? 'Okänd'
  const avatar   = trip.users?.avatar_url
  const dur      = formatDurationMin(trip.duration)

  // Parse route_points defensively — may come as JSON string if not stored as JSONB
  const routePoints: { lat: number; lng: number }[] | null = (() => {
    const raw = trip.route_points
    if (!raw) return null
    if (Array.isArray(raw)) return raw.length >= 2 ? raw : null
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) && parsed.length >= 2 ? parsed : null
      } catch { return null }
    }
    return null
  })()

  // All photos: primary image + extra images array
  const allPhotos = Array.from(new Set(
    [trip.image, ...(trip.images ?? [])].filter(Boolean) as string[]
  )).filter((_, i) => !photoErrors.has(i))

  // 2026-10-26: en rutt där alla punkter ligger på samma ställe ger inget kartkort (ruttArAnvandbar).
  const hasRoute  = ruttArAnvandbar(routePoints)
  const hasPhoto  = allPhotos.length > 0 && !imgErr
  const hasMedia  = hasPhoto || hasRoute

  const distNum = trip.distance ?? 0
  const avgNum  = trip.average_speed_knots ?? 0
  const maxNum  = trip.max_speed_knots ?? 0
  const statsRow = [
    { label: 'Distans', value: distNum >= 0.01 ? fmt(distNum) : '—', unit: 'NM' },
    { label: 'Tid',     value: dur || '—' },
    { label: 'Snitt',   value: avgNum >= 0.5 ? fmt(avgNum) : '—', unit: 'kn' },
    { label: 'Topp',    value: maxNum >= 0.5 ? fmt(maxNum) : '—', unit: 'kn' },
  ].filter(s => s.value !== '—')
  // Granskningen 2026-11-22: manuellt loggade turer utan distans/tid visade en
  // hel rad med fyra streck. Tomma fält döljs; finns inget värde alls döljs raden.

  const MAX_CAPTION = 120
  const caption = trip.caption ?? ''
  const captionTruncated = !expanded && caption.length > MAX_CAPTION
    ? caption.slice(0, MAX_CAPTION) + '…'
    : caption

  // ── Delarna. Kortet visar media, siffror, text. Bandet visar taggar, text, siffror, media.
  // Bandet (2026-11-27, Toms önskan): platsen är en tagg, inte en rubrik. Bara första
  // delen av det geokodade namnet ("Vaxholm, Stockholms län, Sverige" → "Vaxholm").
  // Finns platsen som ösida på Svalla blir taggen en länk dit.
  const malPlats   = trip.location_name ? kortPlats(trip.location_name) : ''
  const startPlats = trip.start_location ? kortPlats(trip.start_location) : ''
  const platsText  = startPlats && malPlats && startPlats !== malPlats
    ? `${startPlats} → ${malPlats}`
    : (malPlats || startPlats)
  const platsSlug  = band && malPlats ? (oarForPlats(malPlats)[0] ?? null) : null
  const magisk     = trip.pinnar_rating === 3

  const magiskEl = magisk ? (
    <div style={{
      flexShrink: 0,
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '4px 10px 4px 8px',
      borderRadius: 999,
      background: 'var(--amber-50, #fbefe4)',
      border: '1px solid rgba(201,110,42,0.18)',
      color: 'var(--amber, #c96e2a)',
      fontSize: 11, fontWeight: 600, letterSpacing: '0.04em',
    }}>
      <span style={{ display: 'inline-flex', gap: 1 }}>
        {[0,1,2].map(i => (
          <svg key={i} width={9} height={9} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 20c4-4 16-4 20 0M12 4C8 8 4 10 2 20M12 4c4 4 8 6 10 16" />
          </svg>
        ))}
      </span>
      Magisk tur
    </div>
  ) : null

  const platsTaggStil: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0, maxWidth: '100%',
    padding: '4px 10px 4px 8px', borderRadius: 999,
    background: 'var(--teal-12)', color: 'var(--ink, #162d3a)',
    fontSize: 12, fontWeight: 600, lineHeight: 1.3, textDecoration: 'none',
  }
  const platsInnehall = (
    <>
      <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, opacity: 0.75 }} aria-hidden="true">
        <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0Z" /><circle cx="12" cy="10" r="3" />
      </svg>
      <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{platsText}</span>
    </>
  )

  const taggarEl = band && (platsText || magisk) ? (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, padding: '10px 16px 0' }}>
      {platsText && (platsSlug
        ? <Link href={`/o/${platsSlug}`} onClick={e => e.stopPropagation()} aria-label={`Plats: ${platsText}. Öppna ${malPlats} på Svalla`} style={platsTaggStil}>{platsInnehall}</Link>
        : <span aria-label={`Plats: ${platsText}`} style={platsTaggStil}>{platsInnehall}</span>)}
      {magiskEl}
    </div>
  ) : null

  const mediaEl = hasMedia && (
        <div style={band ? { marginTop: 12 } : undefined}>
          {hasPhoto && hasRoute ? (
            /* 50/50 grid med padding och rundade inre hörn */
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: band ? 2 : 3,
              padding: band ? 0 : '0 16px',
              marginBottom: band ? 0 : 12,
            }}>
              <div
                style={{
                  aspectRatio: '1/1',
                  borderRadius: band ? 0 : '14px 4px 4px 14px',
                  overflow: 'hidden',
                  position: 'relative',
                  background: 'var(--teal-12)',
                  cursor: 'zoom-in',
                }}
                onClick={e => { e.stopPropagation(); setLightbox('photo') }}
              >
                {allPhotos.length > 1 ? (
                  <PhotoCarousel
                    photos={allPhotos}
                    alt={trip.location_name ?? `Tur av ${username}`}
                    priority={priority}
                    onError={i => setPhotoErrors(prev => new Set([...prev, i]))}
                    idx={photoIdx}
                    onIdxChange={setPhotoIdx}
                    sizes="(max-width: 640px) 50vw, 320px"
                  />
                ) : isNextImageSafe(allPhotos[0]!) ? (
                  <Image
                    src={allPhotos[0]!}
                    alt={trip.location_name ?? `Tur av ${username}`}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 50vw, 320px"
                    priority={priority}
                    onError={() => setImgErr(true)}
                  />
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={allPhotos[0]!}
                    alt={trip.location_name ?? `Tur av ${username}`}
                    loading={priority ? 'eager' : 'lazy'}
                    decoding="async"
                    onError={() => setImgErr(true)}
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                )}
              </div>
              <div
                style={{
                  aspectRatio: '1/1',
                  borderRadius: band ? 0 : '4px 14px 14px 4px',
                  overflow: 'hidden',
                  position: 'relative',
                  background: 'var(--map-preview-bg)',
                  cursor: 'zoom-in',
                }}
                onClick={e => { e.stopPropagation(); setLightbox('map') }}
              >
                <RouteMapSVG points={routePoints!} w={300} h={300} />
              </div>
            </div>
          ) : hasPhoto ? (
            /* Foto(n) — karusell eller enskilt 4:3 */
            <div
              style={{ position: 'relative', width: '100%', aspectRatio: '4/3', background: 'var(--teal-12)', overflow: 'hidden', cursor: 'zoom-in' }}
              onClick={e => { e.stopPropagation(); setLightbox('photo') }}
            >
              {allPhotos.length > 1 ? (
                <PhotoCarousel
                  photos={allPhotos}
                  alt={trip.location_name ?? `Tur av ${username}`}
                  priority={priority}
                  onError={i => setPhotoErrors(prev => new Set([...prev, i]))}
                  idx={photoIdx}
                  onIdxChange={setPhotoIdx}
                  sizes="(max-width: 640px) 100vw, 640px"
                />
              ) : isNextImageSafe(allPhotos[0]!) ? (
                <Image
                  src={allPhotos[0]!}
                  alt={trip.location_name ?? `Tur av ${username}`}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, 640px"
                  priority={priority}
                  onError={() => setImgErr(true)}
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={allPhotos[0]!}
                  alt={trip.location_name ?? `Tur av ${username}`}
                  loading={priority ? 'eager' : 'lazy'}
                  decoding="async"
                  onError={() => setImgErr(true)}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                />
              )}
            </div>
          ) : (
            /* Bara rutt */
            <div style={band ? undefined : { padding: '0 16px', marginBottom: 12 }}>
              <div
                style={{ position: 'relative', width: '100%', aspectRatio: band ? '16/8' : '16/7', borderRadius: band ? 0 : 14, overflow: 'hidden', background: 'var(--map-preview-bg)', cursor: 'zoom-in' }}
                onClick={e => { e.stopPropagation(); setLightbox('map') }}
              >
                <RouteMapSVG points={routePoints!} w={600} h={band ? 300 : 262} />
              </div>
            </div>
          )}
        </div>
      )

  // Bandet: siffrorna vänsterställda, etikett över värdet, utan ram runt raden.
  const statsEl = band
    ? statsRow.length > 0 && (
      <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 22, rowGap: 6, padding: '10px 16px 0' }}>
        {statsRow.map(s => (
          <div key={s.label}>
            <div style={{ fontSize: 11, color: 'var(--ink-muted, #54737f)', fontWeight: 500 }}>{s.label}</div>
            <div style={{ fontSize: 19, fontWeight: 700, color: 'var(--ink, #162d3a)', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
              {s.value}
              {s.unit && (
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted, #54737f)', marginLeft: 2 }}>{s.unit}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    )
    : statsRow.length > 0 && <div style={{
        display: 'flex',
        borderTop: '1px solid var(--hairline, rgba(22,45,58,0.08))',
        borderBottom: '1px solid var(--hairline, rgba(22,45,58,0.08))',
        background: 'var(--stats-row-bg)',
      }}>
        {statsRow.map((s, i) => (
          <div key={s.label} style={{
            flex: 1,
            padding: '12px 8px 11px',
            textAlign: 'center',
            borderLeft: i > 0 ? '1px solid var(--hairline, rgba(22,45,58,0.08))' : 'none',
          }}>
            <div style={{
              fontSize: 22, fontWeight: 750,
              color: s.value === '—' ? 'var(--ink-soft, #8ea7b1)' : 'var(--ink, #162d3a)',
              lineHeight: 1, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums',
            }}>
              {s.value}
              {s.unit && s.value !== '—' && (
                <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--ink-muted, #6a8a96)', marginLeft: 2 }}>
                  {s.unit}
                </span>
              )}
            </div>
            <div style={{
              fontSize: 10.5, color: 'var(--ink-soft, #8ea7b1)', marginTop: 3,
              fontWeight: 500, letterSpacing: '0.09em', textTransform: 'uppercase',
            }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>

  const captionEl = caption ? (
        <div style={{ padding: band ? `${taggarEl ? 8 : 10}px 16px 0` : '14px 22px 4px', fontSize: 14, color: 'var(--ink, #162d3a)', lineHeight: band ? 1.5 : 1.55 }}>
          {!band && <><span style={{ fontWeight: 600 }}>{username}</span>{' '}</>}
          <span>{renderMentions(captionTruncated)}</span>
          {caption.length > MAX_CAPTION && (
            <button
              onClick={e => { e.stopPropagation(); setExpanded(v => !v) }}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 13, color: 'var(--ink-muted, #6a8a96)', padding: '0 0 0 4px', fontWeight: 500,
              }}
            >
              {expanded ? 'Visa mindre' : 'Visa mer'}
            </button>
          )}
        </div>
      ) : null

  return (
    <article
      onClick={() => router.push(`/tur/${trip.id}`)}
      className={band ? 'trip-band' : 'trip-card card-hover'}
      style={band ? {
        background: 'var(--surface, #ffffff)',
        overflow: 'hidden',
        WebkitTapHighlightColor: 'transparent',
        cursor: 'pointer',
      } : {
        background: 'var(--surface, #ffffff)',
        borderRadius: 22,
        overflow: 'hidden',
        boxShadow: 'var(--shadow-card, 0 4px 24px rgba(0,45,60,0.10))',
        border: '1px solid var(--hairline)',
        WebkitTapHighlightColor: 'transparent',
        cursor: 'pointer',
      }}
    >
      {/* Hela kortet är klickbart med mus, men ett klick på <article> når inte
          tangentbord eller skärmläsare. Länken syns först när den får fokus
          (granskningen 2026-11-22). */}
      <Link
        href={`/tur/${trip.id}`}
        onClick={e => e.stopPropagation()}
        className="sr-only focus:not-sr-only focus:block focus:px-5 focus:pt-3 text-sm font-semibold"
        style={{ color: 'var(--sea)' }}
      >
        Öppna turen{trip.location_name ? `: ${trip.location_name}` : ''}
      </Link>

      {/* ── 1. Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: band ? '14px 16px 0' : '16px 20px 14px' }}>
        <Link
          href={`/u/${encodeURIComponent(username)}`}
          onClick={e => e.stopPropagation()}
          style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', flex: 1, minWidth: 0 }}
        >
          {/* Avatar — long-press visar teaser */}
          <ProfileTeaserPopover username={username}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%', flexShrink: 0, overflow: 'hidden',
              position: 'relative',
              background: 'var(--grad-sea)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: fontSize.small, fontWeight: fontWeight.semibold, color: '#fff',
              border: '1px solid var(--hairline)',
            }}>
              {avatar
                ? <Image src={avatar} alt={username} fill sizes="40px" style={{ objectFit: 'cover' }} />
                : username[0]?.toUpperCase() ?? '?'}
            </div>
          </ProfileTeaserPopover>

          {/* Name + meta */}
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: band ? 14 : 15, fontWeight: 600, color: 'var(--ink, #162d3a)', lineHeight: 1.2 }}>
              {username}
            </div>
            <div style={{
              fontSize: band ? 12 : 12.5, color: 'var(--ink-muted, #6a8a96)', marginTop: 2, fontWeight: 500,
              display: 'flex', alignItems: 'center', gap: 5,
              overflow: 'hidden', whiteSpace: 'nowrap',
            }}>
              <span suppressHydrationWarning title={absoluteDate(trip.created_at)} style={{ flexShrink: 0, cursor: 'help' }}>{timeAgoKompakt(trip.created_at)}</span>
              {trip.boat_type && !(band && trip.boat_type === 'Annat') && (
                <>
                  <span style={{ opacity: 0.35, flexShrink: 0 }}>·</span>
                  <span style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <BoatIcon type={trip.boat_type} size={12} />
                    {trip.boat_type}
                  </span>
                </>
              )}
              {trip.location_name && !band && (
                <>
                  <span style={{ opacity: 0.35, flexShrink: 0 }}>·</span>
                  {/* minWidth 0 + en egen textspann: annars klipps namnet tvärt utan
                      tre punkter (text-overflow verkar inte på en flex-behållare). */}
                  <span style={{ minWidth: 0, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                      <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0Z" /><circle cx="12" cy="10" r="3" />
                    </svg>
                    <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{trip.location_name}</span>
                  </span>
                </>
              )}
            </div>
          </div>
        </Link>

        {/* Magisk badge: i kortet uppe i huvudet, i bandet i taggraden. */}
        {!band && magiskEl}

        {/* Tre-punkts-meny. Dela och kopiera syns för alla.
            Egna turer: redigera, exportera, ta bort. Andras: anmälan sist. */}
        <div onClick={e => e.stopPropagation()} style={{ flexShrink: 0 }}>
          <TripActions
            tripId={trip.id}
            ownerId={trip.user_id}
            username={trip.users?.username ?? null}
            locationName={trip.location_name}
            utanCirkel
          />
        </div>

      </div>

      {band
        ? <>{taggarEl}{captionEl}{statsEl}{mediaEl}</>
        : <>{mediaEl}{statsEl}{captionEl}</>}

      {/* ── 5. Actions ── */}
      <div onClick={e => e.stopPropagation()} style={{ padding: band ? '10px 16px 12px' : '12px 22px 16px' }}>
        <div style={{ display: 'flex', gap: band ? 18 : 20, alignItems: 'center' }}>
          <LikeButton
            tripId={trip.id}
            initialCount={trip.likes_count}
            initialLiked={trip.user_liked}
            compact
          />
          <Comments
            tripId={trip.id}
            initialCount={trip.comments_count}
            compact
          />
          {/* Skicka som DM */}
          <button
            onClick={() => setShowShareDM(true)}
            aria-label="Skicka som meddelande"
            style={{
              background: 'none', border: 'none', cursor: 'pointer', padding: '4px 6px',
              color: 'var(--ink-soft, #8ea7b1)', display: 'flex', alignItems: 'center', gap: 5,
              fontSize: 13, fontWeight: 600,
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            {/* 2026-11-24: pappersflygplan för "skicka som meddelande". Pilen upp ur lådan
                betyder dela utåt och sitter nu på Dela-knappen till höger. */}
            <Icon name="send" size={21} stroke={1.75} />
          </button>
          <div style={{ marginLeft: 'auto' }}>
            <TripShareModal variant="rad" tripId={trip.id} title={trip.location_name ?? 'Min tur'} url={`https://svalla.se/tur/${trip.id}`} hasPhoto={hasPhoto} hasRoute={hasRoute} hasStats={harTal({ distanceNM: trip.distance ?? null, sekunder: (trip.duration ?? 0) > 0 ? trip.duration * 60 : null, toppKn: trip.max_speed_knots ?? null, snittKn: trip.average_speed_knots ?? null })} />
          </div>
        </div>
      </div>

      {/* ── 6. Tagged crew ── */}
      {trip.tagged_users && trip.tagged_users.length > 0 && (
        <div
          onClick={e => e.stopPropagation()}
          style={{ padding: band ? '0 16px 12px' : '0 22px 14px', fontSize: 12.5, color: 'var(--ink-muted, #6a8a96)', display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13, flexShrink: 0, opacity: 0.6 }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
          </svg>
          <span>med</span>
          {trip.tagged_users.map((u, i) => (
            <span key={u.username}>
              {i > 0 && <span style={{ marginRight: 4 }}>&</span>}
              <Link
                href={`/u/${encodeURIComponent(u.username)}`}
                style={{ color: 'var(--sea)', fontWeight: 700, textDecoration: 'none' }}
              >
                @{u.username}
              </Link>
            </span>
          ))}
        </div>
      )}

      {/* Share to DM modal */}
      {showShareDM && (
        <ShareTripModal trip={trip} onClose={() => setShowShareDM(false)} />
      )}

      {/* Bilder: helskärmsvisaren (2026-11-24). */}
      {lightbox === 'photo' && allPhotos.length > 0 && (
        <TurBildvisare
          bilder={allPhotos}
          start={photoIdx}
          onByt={setPhotoIdx}
          onStang={() => setLightbox(null)}
          namn={username}
          rad={[timeAgoKompakt(trip.created_at), trip.location_name].filter(Boolean).join(' · ')}
          tal={[
            trip.distance >= 0.1 ? `${trip.distance.toFixed(1).replace('.', ',')} NM` : null,
            (trip.duration ?? 0) > 0 ? formatDurationMin(trip.duration) : null,
          ].filter(Boolean) as string[]}
          text={caption || null}
        />
      )}

      {/* Rutten: helskärmskarta som går att dra och zooma (2026-11-24). */}
      {lightbox === 'map' && routePoints && (
        <TurKartvisare
          punkter={routePoints}
          onStang={() => setLightbox(null)}
          namn={username}
          rad={[
            timeAgoKompakt(trip.created_at),
            trip.start_location && trip.location_name && trip.start_location !== trip.location_name
              ? `${trip.start_location} → ${trip.location_name}`
              : (trip.location_name ?? trip.start_location),
          ].filter(Boolean).join(' · ')}
          tal={[
            trip.distance >= 0.1 ? `${trip.distance.toFixed(1).replace('.', ',')} NM` : null,
            (trip.duration ?? 0) > 0 ? formatDurationMin(trip.duration) : null,
          ].filter(Boolean) as string[]}
          turHref={`/tur/${trip.id}`}
        />
      )}
    </article>
  )
}
