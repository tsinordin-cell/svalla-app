'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { analytics } from '@/lib/analytics'
import { setPendingAction, takePendingAction } from '@/lib/pendingAction'
import { GAMLA_SLUGS, slugVarianter } from '@/lib/gamlaSlugs'

/**
 * "Markera öarna som besökta" (2026-09-28, ruttplanerarens nästa steg).
 *
 * Sedan 2026-12-10 (ruttsidan med kartan först) är det en krok som rutan
 * "Besökt" bland ruttens handlingar använder. Logiken är oförändrad.
 *
 * Ett avslut på rutten som inte kräver GPS-loggning: ett tryck lägger alla
 * öar längs rutten i visited_islands, så Min skärgård växer. Utloggad →
 * registrering → tillbaka → markerat (pendingAction med ruttens id).
 *
 * Skriver bara egna rader (RLS), samma upsert som MarkVisitedButton.
 */
export function useMarkeraBesokt(routeId: string, slugs: string[], names: string[]) {
  const supabase = useRef(createClient()).current
  const router = useRouter()
  const [userId, setUserId] = useState<string | null>(null)
  const [state, setState] = useState<'idle' | 'saving' | 'done' | 'error'>('idle')
  const [hydrated, setHydrated] = useState(false)

  async function markAll(uid: string) {
    setState('saving')
    const now = new Date().toISOString()
    const { error } = await supabase.from('visited_islands').upsert(
      slugs.map(slug => ({ user_id: uid, island_slug: slug, visited_at: now })),
      { onConflict: 'user_id,island_slug', ignoreDuplicates: true },
    )
    if (error) { setState('error'); return }
    setState('done')
    for (let i = 0; i < slugs.length; i++) {
      analytics.islandMarkedVisited({ island_slug: slugs[i]!, island_name: names[i] ?? slugs[i]! })
    }
  }

  useEffect(() => {
    setHydrated(true)
    let cancelled = false
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || cancelled) return
      setUserId(user.id)
      // Alla redan besökta? Visa det i stället för knappen.
      const { data } = await supabase
        .from('visited_islands').select('island_slug')
        .eq('user_id', user.id).in('island_slug', slugs.flatMap(slugVarianter))
      const have = new Set((data ?? []).map(r => { const s = r.island_slug as string; return GAMLA_SLUGS[s] ?? s }))
      if (slugs.every(s => have.has(s))) { setState('done'); takePendingAction('mark_route_visited', routeId, { user, supabase }); return }
      // Kom hon tillbaka från registreringen? Då gör vi det hon tryckte på.
      if (takePendingAction('mark_route_visited', routeId, { user, supabase })) await markAll(user.id)
    }
    load()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeId, supabase])

  function klick() {
    if (state === 'saving' || state === 'done') return
    if (!userId) {
      setPendingAction('mark_route_visited', routeId)
      // Valda stopp (?via=) följer med tillbaka efter inloggningen.
      const via = new URLSearchParams(window.location.search).get('via')
      const tillbaka = `/planera/${routeId}${via ? `?via=${via}` : ''}`
      router.push(`/logga-in?returnTo=${encodeURIComponent(tillbaka)}&mode=ny`)
      return
    }
    void markAll(userId)
  }

  return { synlig: hydrated && slugs.length > 0, state, klick }
}
