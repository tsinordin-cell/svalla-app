'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { track } from '@/lib/analytics-events'
import { setPendingAction, takePendingAction } from '@/lib/pendingAction'

interface Props {
  restaurantId?: string
  routeId?: string
  /** 'bild': rund knapp ovanpå en bild, samma stil som dela/tillbaka (.bild-knapp). */
  variant?: 'standard' | 'bild'
}

export default function BookmarkButton({ restaurantId, routeId, variant = 'standard' }: Props) {
  const supabase = useRef(createClient()).current
  const router = useRouter()
  const [saved,   setSaved]   = useState(false)
  const [userId,  setUserId]  = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [toast,   setToast]   = useState(false)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)

      const q = supabase.from('bookmarks').select('id')
        .eq('user_id', user.id)
      if (restaurantId) q.eq('restaurant_id', restaurantId)
      if (routeId)      q.eq('route_id', routeId)

      const { data } = await q.maybeSingle()
      setSaved(!!data)
      if (!restaurantId) return
      // Besökaren tryckte Spara utloggad, skapade konto och kom tillbaka hit:
      // då sparas platsen nu, så klicket blir gjort (samma mönster som Spara ön, lib/pendingAction.ts).
      if (data) { takePendingAction('save_place', restaurantId, { user, supabase }); return }
      if (takePendingAction('save_place', restaurantId, { user, supabase })) {
        const { error } = await supabase.from('bookmarks').insert({ user_id: user.id, restaurant_id: restaurantId, route_id: null })
        if (!error) {
          setSaved(true)
          setToast(true)
          setTimeout(() => setToast(false), 2400)
          track('bookmark_toggled', { entity_type: 'restaurant', entity_id: restaurantId, saved: true })
        }
      }
    }
    load()
  }, [restaurantId, routeId]) // eslint-disable-line

  async function toggle() {
    if (loading) return
    if (!userId) {
      // Utloggad (2026-12-21): knappen syns för alla. Ett tryck minns platsen och
      // går till att skapa konto; tillbaka på sidan sparas den (se load ovan).
      if (!restaurantId) return
      setPendingAction('save_place', restaurantId)
      const tillbaka = window.location.pathname + window.location.search
      router.push(`/logga-in?returnTo=${encodeURIComponent(tillbaka)}&mode=ny`)
      return
    }
    setLoading(true)
    const wasSaved = saved
    if (saved) {
      const q = supabase.from('bookmarks').delete().eq('user_id', userId)
      if (restaurantId) q.eq('restaurant_id', restaurantId)
      if (routeId)      q.eq('route_id', routeId)
      await q
      setSaved(false)
    } else {
      await supabase.from('bookmarks').insert({
        user_id:       userId,
        restaurant_id: restaurantId ?? null,
        route_id:      routeId      ?? null,
      })
      setSaved(true)
    }
    // Analytics — efter att DB-anropet är klart så vi vet att det lyckades.
    if (restaurantId) {
      track('bookmark_toggled', { entity_type: 'restaurant', entity_id: restaurantId, saved: !wasSaved })
    } else if (routeId) {
      track('bookmark_toggled', { entity_type: 'route', entity_id: routeId, saved: !wasSaved })
    }
    setLoading(false)
  }

  // Ruttbokmärken kräver fortfarande inloggning; platser visar knappen för alla.
  if (!userId && !restaurantId) return null

  const sparadRuta = toast && (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed', bottom: 'calc(96px + env(safe-area-inset-bottom, 0px))', left: '50%', transform: 'translateX(-50%)',
        background: 'rgba(20,30,40,0.92)', color: '#fff',
        padding: '12px 20px', borderRadius: 12, fontSize: 14, fontWeight: 600,
        boxShadow: '0 8px 32px rgba(0,0,0,0.25)', whiteSpace: 'nowrap',
        zIndex: 9999, animation: 'svalla-fade-in .2s ease',
      }}
    >
      Sparad: se din lista i <a href="/sparade" style={{ color: '#ffb27a', textDecoration: 'underline' }}>Sparade</a>
    </div>
  )

  if (variant === 'bild') {
    return (
      <>
      <button
        onClick={e => { e.preventDefault(); e.stopPropagation(); toggle() }}
        aria-label={saved ? 'Ta bort bokmärke' : 'Spara'}
        aria-pressed={saved}
        title={saved ? 'Sparad' : 'Spara'}
        className="bild-knapp press-feedback"
      >
        <svg viewBox="0 0 24 24" fill={saved ? '#f0a35e' : 'none'} stroke={saved ? '#f0a35e' : 'currentColor'} strokeWidth={2.2} aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
      </button>
      {sparadRuta}
      </>
    )
  }

  return (
    <>
    <button
      onClick={e => { e.preventDefault(); e.stopPropagation(); toggle() }}
      aria-label={saved ? 'Ta bort bokmärke' : 'Spara'}
      className="press-feedback"
      style={{
        width: 36, height: 36, borderRadius: '50%', border: 'none', cursor: 'pointer',
        background: saved ? 'var(--acc-12)' : 'var(--surface-2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all .15s', flexShrink: 0,
      }}
    >
      <svg viewBox="0 0 24 24" fill={saved ? '#c96e2a' : 'none'} stroke={saved ? '#c96e2a' : 'var(--txt3)'} strokeWidth={2} style={{ width: 18, height: 18 }}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    </button>
    {sparadRuta}
    </>
  )
}
