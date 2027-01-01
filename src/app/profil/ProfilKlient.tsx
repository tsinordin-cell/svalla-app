'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import type { Trip, User } from '@/lib/supabase'
import ProfileForumSubscriptions from '@/components/ProfileForumSubscriptions'
import { GAMLA_SLUGS } from '@/lib/gamlaSlugs'
import { PROFILBILD_BORTTAGEN } from '@/lib/profilbildHandelse'
import { RUTTER_PA_KARTAN } from '@/lib/profilKarta'
import { senasteForst } from '@/lib/profilVisning'
import ProfilFel from './error'
import ProfilLaddar from './loading'
import ProfilVy from './ProfilVy'
import EditSheet from './RedigeraProfilArk'

export default function ProfilKlient({ oarSlugs }: { oarSlugs: string[] }) {
  const router = useRouter()
  const [supabase] = useState(createClient)
  const [user, setUser] = useState<User | null>(null)
  const [trips, setTrips] = useState<Trip[]>([])
  const [fel, setFel] = useState<Error | null>(null)
  const [forsok, setForsok] = useState(0)
  const [editing, setEditing] = useState(false)
  const [antal, setAntal] = useState<{ foljare: number; foljer: number; besokta: number | null; sparade: number | null }>({ foljare: 0, foljer: 0, besokta: null, sparade: null })

  useEffect(() => {
    let avbruten = false
    async function load() {
      const { data: { user: authUser }, error: authFel } = await supabase.auth.getUser()
      // Utan nät svarar getUser också utan användare. Det är inte samma sak som utloggad.
      if (!authUser && authFel?.name === 'AuthRetryableFetchError') throw authFel
      if (!authUser) { router.push('/logga-in'); return }
      const [profilSvar, turSvar, foljare, foljer, besokta, sparade, ruttSvar] = await Promise.all([
        // email hämtas inte ur users (revision 2026-10-02): e-post ska bara
        // läsas på servern. Den egna adressen finns i inloggningen och läggs på nedan.
        // Egen rad via min_profil() (integritet 2026-11-20): de valbara fälten går
        // inte längre att läsa direkt ur users, inte ens för en själv.
        supabase.rpc('min_profil').maybeSingle(),
        supabase.from('trips').select('id, user_id, boat_type, distance, duration, average_speed_knots, max_speed_knots, image, location_name, caption, pinnar_rating, started_at, ended_at, created_at').eq('user_id', authUser.id).is('deleted_at', null).order('created_at', { ascending: false }),
        supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', authUser.id),
        supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', authUser.id),
        supabase.from('visited_islands').select('island_slug').eq('user_id', authUser.id),
        supabase.from('saved_islands').select('island_slug').eq('user_id', authUser.id),
        // GPS-spåren är stora: bara de som ritas på kartan. Går de inte att hämta visas farvattnet utan rutter.
        supabase.from('trips').select('id, route_points').eq('user_id', authUser.id).is('deleted_at', null).not('route_points', 'is', null).order('started_at', { ascending: false, nullsFirst: false }).limit(RUTTER_PA_KARTAN),
      ])
      // Ett fel får aldrig se ut som ett tomt konto (0 turer, "Inga turer ännu").
      if (profilSvar.error || turSvar.error) throw new Error(`Profilen kunde inte hämtas: ${(profilSvar.error ?? turSvar.error)!.message}`)
      if (!profilSvar.data) throw new Error('Profilen kunde inte hämtas: raden saknas')
      if (avbruten) return

      const oar = new Set(oarSlugs)
      const antalOar = (svar: { data: { island_slug: string }[] | null; error: unknown }) =>
        svar.error || !svar.data ? null : new Set(svar.data.map(r => GAMLA_SLUGS[r.island_slug] ?? r.island_slug).filter(s => oar.has(s))).size
      const spar = new Map((ruttSvar.data ?? []).map(s => [s.id as string, s.route_points as Trip['route_points']]))
      const turer = senasteForst(((turSvar.data ?? []) as unknown as Trip[]).map(t => (spar.has(t.id) ? { ...t, route_points: spar.get(t.id)! } : t)))
      setAntal({ foljare: foljare.count ?? 0, foljer: foljer.count ?? 0, besokta: antalOar(besokta), sparade: antalOar(sparade) })
      setTrips(turer)
      setUser({ ...profilSvar.data, email: authUser.email ?? '' } as User)
    }
    load().catch(e => { if (!avbruten) setFel(e instanceof Error ? e : new Error(String(e))) })
    return () => { avbruten = true }
  }, [forsok, oarSlugs, router, supabase])

  if (fel) return <ProfilFel error={fel} reset={() => { setFel(null); setUser(null); setForsok(n => n + 1) }} />
  if (!user) return <ProfilLaddar />

  return (
    <>
      {editing && (
        <EditSheet user={user} onClose={() => setEditing(false)} onSaved={updated => { setUser(updated); setEditing(false) }}
          onBildBorttagen={() => {
            setUser(u => (u ? { ...u, avatar: null } : u))
            // Menyn har hämtat sin egen kopia av bildens adress.
            window.dispatchEvent(new Event(PROFILBILD_BORTTAGEN))
          }} />
      )}
      <ProfilVy
        user={user}
        trips={trips}
        foljare={antal.foljare}
        foljer={antal.foljer}
        besoktaOar={antal.besokta}
        sparadeOar={antal.sparade}
        onRedigera={() => setEditing(true)}
        tradar={<ProfileForumSubscriptions userId={user.id} />}
      />
    </>
  )
}
