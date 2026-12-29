'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import type { Trip, User } from '@/lib/supabase'
import Image from 'next/image'
import Link from 'next/link'
import AppTopBar from '@/components/AppTopBar'
import { markenAttVisa, computeUnlocked, calcStreak } from '@/lib/achievements'
import ProfilFel from './error'
import EmptyState from '@/components/EmptyState'
import { isProEnabled } from '@/lib/pro'
import FollowListButton from '@/components/FollowListSheet'
import ProfileForumSubscriptions from '@/components/ProfileForumSubscriptions'
import { Pencil, Flame, Eye, Globe, Award, Sparkles, FolderOpen, MessageCircle, BarChart2, Trophy } from '@/components/icons/LucideIcons'
import { IconAnchor, IconSailboat } from '@/components/icons/SvallaIcons'
import Icon from '@/components/Icon'
import EditSheet from './RedigeraProfilArk'
import { PROFILBILD_BORTTAGEN } from '@/lib/profilbildHandelse'

// ── Page ──────────────────────────────────────────────────────────────────────
export default function ProfilPage() {
  const router     = useRouter()
  const [supabase] = useState(() => createClient())
  const [user,           setUser]           = useState<User | null>(null)
  const [trips,          setTrips]          = useState<Trip[]>([])
  const [loading,        setLoading]        = useState(true)
  const [fel,            setFel]            = useState<Error | null>(null)
  const [forsok,         setForsok]         = useState(0)
  const [editing,        setEditing]        = useState(false)
  const [followersCount, setFollowersCount] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const [showAllBadges,  setShowAllBadges]  = useState(false)

  useEffect(() => {
    async function load() {
      const { data: { user: authUser }, error: authFel } = await supabase.auth.getUser()
      // Utan nät svarar getUser också utan användare. Det är inte samma sak som utloggad.
      if (!authUser && authFel?.name === 'AuthRetryableFetchError') throw authFel
      if (!authUser) { router.push('/logga-in'); return }
      const [profilSvar, turSvar, { count: fwers }, { count: fwing }] = await Promise.all([
        // email hämtas inte ur users (revision 2026-10-02): e-post ska bara
        // läsas på servern. Den egna adressen finns i inloggningen och läggs på nedan.
        // Egen rad via min_profil() (integritet 2026-11-20): de valbara fälten går
        // inte längre att läsa direkt ur users, inte ens för en själv.
        supabase.rpc('min_profil').maybeSingle(),
        supabase.from('trips').select('id, user_id, boat_type, distance, duration, average_speed_knots, max_speed_knots, image, location_name, caption, pinnar_rating, started_at, ended_at, created_at').eq('user_id', authUser.id).is('deleted_at', null).order('created_at', { ascending: false }),
        supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', authUser.id),
        supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', authUser.id),
      ])
      // Ett fel får aldrig se ut som ett tomt konto (0 turer, "Inga turer ännu").
      if (profilSvar.error || turSvar.error) throw new Error(`Profilen kunde inte hämtas: ${(profilSvar.error ?? turSvar.error)!.message}`)
      if (!profilSvar.data) throw new Error('Profilen kunde inte hämtas: raden saknas')
      setUser({ ...profilSvar.data, email: authUser.email ?? '' } as User)
      setTrips((turSvar.data as unknown as Trip[]) ?? [])
      setFollowersCount(fwers ?? 0)
      setFollowingCount(fwing ?? 0)
      setLoading(false)
    }
    load().catch(e => setFel(e instanceof Error ? e : new Error(String(e))))
  }, [forsok]) // eslint-disable-line

  if (fel) return <ProfilFel error={fel} reset={() => { setFel(null); setLoading(true); setForsok(n => n + 1) }} />

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 32, height: 32, borderRadius: '50%', border: '2.5px solid #1e5c82', borderTopColor: 'transparent', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    )
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const u = user as any
  const totalDist   = trips.reduce((a, t) => a + (t.distance ?? 0), 0)
  const streak      = calcStreak(trips)
  const uniqueLocs  = new Set(trips.map(t => t.location_name).filter(Boolean)).size
  const unlockedAch = computeUnlocked(trips, streak)
  const marken      = markenAttVisa(unlockedAch.map(a => a.id))
  const lockedAch   = marken.filter(a => !unlockedAch.includes(a))
  const pinnar3     = trips.filter(t => t.pinnar_rating === 3).length

  // Monthly bars
  const MONTHS = ['Jan','Feb','Mar','Apr','Maj','Jun','Jul','Aug','Sep','Okt','Nov','Dec']
  const monthMap: Record<string, { label: string; count: number }> = {}
  for (const t of trips) {
    const d   = new Date(t.created_at)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    if (!monthMap[key]) monthMap[key] = { label: MONTHS[d.getMonth()] ?? '', count: 0 }
    monthMap[key].count++
  }
  const monthBars = Object.entries(monthMap).sort(([a], [b]) => a.localeCompare(b)).slice(-6)
  const maxBar    = Math.max(...monthBars.map(([, v]) => v.count), 1)

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 'calc(var(--nav-h) + env(safe-area-inset-bottom,0px) + 24px)' }}>

      {editing && user && (
        <EditSheet user={user} onClose={() => setEditing(false)} onSaved={updated => { setUser(updated); setEditing(false) }}
          onBildBorttagen={() => {
            setUser(u => (u ? { ...u, avatar: null } : u))
            // Menyn har hämtat sin egen kopia av bildens adress.
            window.dispatchEvent(new Event(PROFILBILD_BORTTAGEN))
          }} />
      )}

      {/* ── Sticky header ── 2026-11-23 (menyförslaget): gemensam topprad. Kugghjulet
          leder till /profil/installningar med tema, språk, konto och Logga ut.
          Redigera ligger nu vid avataren. Huset till startsidan är borta. */}
      {/* 2026-11-24 (Tom): loggan i stället för sidnamnet, som Flöde, Forum och Topplista. */}
      {/* 2026-11-25 (Tom): raden ligger genomskinlig med vita ikoner över den mörka ytan
          och blir vit när man skrollat förbi den. Ytan går upp under raden och
          telefonens statusrad (klassen profil-hero i globals.css, bara under 1024 px). */}
      <AppTopBar variant="profil" doljPaDesktop overMorkYta />

      {/* ── Cover hero ── */}
      <div className="profil-hero" data-topprad-mork-yta="32" style={{
        height: 140,
        background: 'linear-gradient(160deg, #0d2240 0%, #1a4a5e 50%, #0a7b8c 100%)',
        position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 80% 80% at 60% 120%, rgba(45,125,138,0.5) 0%, transparent 60%)' }} />
        <div style={{ position: 'absolute', bottom: -1, left: 0, right: 0, height: 32, background: 'var(--bg)', clipPath: 'ellipse(55% 100% at 50% 100%)' }} />
      </div>

      <div style={{ maxWidth: 520, margin: '0 auto', padding: '0 16px' }}>

        {/* ── Avatar + actions row ── */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, marginTop: -44, marginBottom: 14 }}>
          <div style={{
            width: 88, height: 88, borderRadius: '50%', flexShrink: 0,
            background: 'var(--grad-sea)',
            border: '4px solid var(--bg)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 32, fontWeight: 600, color: '#fff',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(0,45,60,0.22)',
            position: 'relative',
          }}>
            {user?.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatar}
                alt={user.username ?? 'Avatar'}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
              />
            ) : (
              user?.username?.[0]?.toUpperCase() ?? '?'
            )}
          </div>
          <div style={{ display: 'flex', gap: 6, paddingBottom: 4, marginLeft: 'auto' }}>
            {streak > 0 && (
              <div style={{ background: 'linear-gradient(135deg,#ff6b35,#f7931e)', borderRadius: 12, padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 4, boxShadow: '0 2px 8px rgba(255,107,53,0.35)' }}>
                <Flame size={14} color="#fff" />
                <span style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>{streak}</span>
                <span style={{ fontSize: 9, fontWeight: 600, color: 'rgba(255,255,255,0.75)' }}>v</span>
              </div>
            )}
            {user && (
              <button onClick={() => setEditing(true)} style={{ padding: '6px 12px', borderRadius: 12, border: '1.5px solid rgba(10,123,140,0.2)', background: 'var(--white)', fontSize: 12, color: 'var(--sea)', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, minHeight: 32 }}>
                <Pencil size={12} /> Redigera
              </button>
            )}
            {user?.username && (
              <Link href={`/u/${encodeURIComponent(user.username)}`} style={{ padding: '6px 12px', borderRadius: 12, border: '1.5px solid rgba(10,123,140,0.2)', background: 'var(--white)', fontSize: 12, color: 'var(--sea)', fontWeight: 700, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Eye size={12} /> Min sida
              </Link>
            )}
          </div>
        </div>

        {/* ── Name + bio + chips ── */}
        <div style={{ marginBottom: 16 }}>
          {/* 2026-12-14 (Tom: "Byt alla sex"): användarnamn i vanlig font, inte rubrikfonten. */}
          <h1 style={{ fontFamily: 'inherit', fontVariantNumeric: 'lining-nums', fontSize: 22, fontWeight: 700, color: 'var(--txt)', margin: '0 0 4px', letterSpacing: '-0.4px' }}>{user?.username}</h1>
          {u?.bio && <p style={{ fontSize: 14, color: 'var(--txt2)', lineHeight: 1.55, margin: '0 0 10px' }}>{u.bio}</p>}
          {u?.website && (
            <a href={u.website} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, color: 'var(--sea)', fontWeight: 600, textDecoration: 'none', marginBottom: 8 }}>
              <Globe size={13} /> {u.website.replace(/^https?:\/\//, '')}
            </a>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {u?.nationality && <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--txt2)', background: 'rgba(10,123,140,0.07)', borderRadius: 20, padding: '4px 10px' }}>{u.nationality}</span>}
            {u?.vessel_type && !u?.vessel_name && <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--txt2)', background: 'rgba(10,123,140,0.07)', borderRadius: 20, padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: 4 }}><IconSailboat size={12} /> {u.vessel_type}</span>}
            {u?.vessel_name && <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--txt2)', background: 'rgba(10,123,140,0.07)', borderRadius: 20, padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: 4 }}><IconSailboat size={12} /> {u.vessel_name}{u.vessel_model ? ` · ${u.vessel_model}` : ''}</span>}
            {u?.home_port && <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--txt2)', background: 'rgba(10,123,140,0.07)', borderRadius: 20, padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="anchor" size={12} stroke={2} /> {u.home_port}</span>}
          </div>
        </div>

        {/* ── Stats bar ── */}
        <div style={{ background: 'var(--white)', borderRadius: 18, marginBottom: 16, boxShadow: '0 1px 8px rgba(0,45,60,0.07)', overflow: 'hidden' }}>
          <div style={{ display: 'flex' }}>
            {([
              { val: trips.length,         label: 'Turer'   },
              { val: totalDist.toFixed(0), label: 'NM'      },
              { val: uniqueLocs,           label: 'Platser' },
              ...(pinnar3 > 0 ? [{ val: pinnar3, label: 'Magiska' }] : []),
            ]).map(({ val, label }) => (
              <div key={label} style={{
                flex: 1, padding: '14px 0', textAlign: 'center',
                borderRight: '1px solid rgba(10,123,140,0.07)',
              }}>
                <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--txt)', lineHeight: 1, letterSpacing: '-0.3px' }}>{val}</div>
                <div style={{ fontSize: 9, fontWeight: 600, color: 'var(--txt3)', marginTop: 3, textTransform: 'uppercase', letterSpacing: '0.4px' }}>{label}</div>
              </div>
            ))}
          </div>
          {user && (
            <div style={{ borderTop: '1px solid rgba(10,123,140,0.07)', display: 'flex' }}>
              <div style={{ flex: 1, padding: '10px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRight: '1px solid rgba(10,123,140,0.07)' }}>
                <FollowListButton userId={user.id} mode="followers" count={followersCount} dark={false} />
              </div>
              <div style={{ flex: 1, padding: '10px 0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FollowListButton userId={user.id} mode="following" count={followingCount} dark={false} />
              </div>
            </div>
          )}
        </div>

        {/* ── Första turen ──
            Nya konton utan turer: uppmaningen låg längst ner under märkena och
            syntes inte utan att scrolla (granskningen 2026-11-22, fixlistan nr 10).
            Nu står den direkt under siffrorna. Med turer ligger rutnätet kvar längst ner. */}
        {trips.length === 0 && (
          <div style={{ background: 'var(--white)', borderRadius: 18, overflow: 'hidden', boxShadow: '0 1px 8px rgba(0,45,60,0.07)', marginBottom: 16 }}>
            <EmptyState
              icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>}
              title="Inga turer ännu"
              body="Logga din första tur och börja bygga din historia till havs."
              cta={{ label: 'Logga en tur', href: '/logga' }}
              marginTop={0}
            />
          </div>
        )}

        {/* ── Shortcuts: Sparade platser + Mina rutter ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
          <Link href="/sparade" style={{
            display: 'flex', alignItems: 'center', gap: 12,
            background: 'var(--white)', borderRadius: 18,
            padding: '14px 14px',
            boxShadow: '0 1px 8px rgba(0,45,60,0.07)',
            textDecoration: 'none', color: 'inherit',
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: 'rgba(232,146,74,0.12)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--accent, #c96e2a)',
              flexShrink: 0,
            }}>
              <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)' }}>Sparade platser</div>
              <div style={{ fontSize: 11, color: 'var(--txt3)', marginTop: 2 }}>Krogar & bryggor</div>
            </div>
          </Link>
          <Link href="/planera#mina-rutter" style={{
            display: 'flex', alignItems: 'center', gap: 12,
            background: 'var(--white)', borderRadius: 18,
            padding: '14px 14px',
            boxShadow: '0 1px 8px rgba(0,45,60,0.07)',
            textDecoration: 'none', color: 'inherit',
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: 'rgba(10,123,140,0.10)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--sea)',
              flexShrink: 0,
            }}>
              <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/>
                <path d="M5 8c0 5 6 3 9 8"/>
              </svg>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)' }}>Mina rutter</div>
              <div style={{ fontSize: 11, color: 'var(--txt3)', marginTop: 2 }}>Planera & spara</div>
            </div>
          </Link>
        </div>

        {/* ── Shortcuts: Loppis (mina annonser + sparade annonser) ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
          <Link href="/loppis/mina-annonser" style={{
            display: 'flex', alignItems: 'center', gap: 12,
            background: 'var(--white)', borderRadius: 18,
            padding: '14px 14px',
            boxShadow: '0 1px 8px rgba(0,45,60,0.07)',
            textDecoration: 'none', color: 'inherit',
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: 'rgba(10,123,140,0.10)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--sea)',
              flexShrink: 0,
            }}>
              <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
              </svg>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)' }}>Mina annonser</div>
              <div style={{ fontSize: 11, color: 'var(--txt3)', marginTop: 2 }}>Loppis & köp/sälj</div>
            </div>
          </Link>
          <Link href="/loppis/sparat" style={{
            display: 'flex', alignItems: 'center', gap: 12,
            background: 'var(--white)', borderRadius: 18,
            padding: '14px 14px',
            boxShadow: '0 1px 8px rgba(0,45,60,0.07)',
            textDecoration: 'none', color: 'inherit',
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: 'rgba(220,38,38,0.10)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#dc2626',
              flexShrink: 0,
            }}>
              <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)' }}>Sparade annonser</div>
              <div style={{ fontSize: 11, color: 'var(--txt3)', marginTop: 2 }}>Wishlist från Loppis</div>
            </div>
          </Link>
        </div>

        {/* ── Achievements grid ── */}
        {marken.length > 0 && (() => {
          const LOCKED_DEFAULT = 4
          const visibleLocked = showAllBadges ? lockedAch : lockedAch.slice(0, LOCKED_DEFAULT)
          const hiddenCount   = lockedAch.length - LOCKED_DEFAULT
          const badgesToShow  = [...unlockedAch, ...visibleLocked]
          return (
            <div style={{ background: 'var(--white)', borderRadius: 18, padding: '14px', marginBottom: 16, boxShadow: '0 1px 8px rgba(0,45,60,0.07)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px', display: 'flex', alignItems: 'center', gap: 5 }}><Award size={11} /> Märken</div>
                <span style={{ fontSize: 12, fontWeight: 600, color: unlockedAch.length > 0 ? 'var(--sea)' : 'var(--txt3)' }}>
                  {unlockedAch.length}/{marken.length} upplåsta
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                {badgesToShow.map(a => {
                  const unlocked = unlockedAch.includes(a)
                  return (
                    <div key={a.id} title={`${a.label}, ${a.desc}`} aria-label={`${a.label}, ${unlocked ? 'upplåst' : 'låst'}`} style={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      gap: 4, padding: '9px 4px 7px',
                      borderRadius: 14,
                      // Fixlistan nr 10: låsta märken var gråa på grått med 60 % opacitet
                      // och syntes knappt. Nu full färg på text och ikon, och låst/upplåst
                      // skiljs med streckad ram + lås i stället för att tona ner allt.
                      background: unlocked ? 'var(--surface-3)' : 'var(--white)',
                      border: unlocked ? '1.5px solid var(--sea)' : '1.5px dashed var(--txt3)',
                      boxShadow: unlocked ? '0 2px 8px rgba(0,45,60,0.07)' : 'none',
                      position: 'relative',
                    }}>
                      {unlocked ? (
                        <div style={{
                          position: 'absolute', top: 5, right: 5,
                          width: 7, height: 7, borderRadius: '50%',
                          background: 'var(--green)',
                        }} />
                      ) : (
                        <svg aria-hidden width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', top: 5, right: 5, color: 'var(--txt3)' }}>
                          <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
                        </svg>
                      )}
                      <span aria-hidden style={{ color: unlocked ? 'var(--sea)' : 'var(--txt2)', display: 'flex' }}><Icon name={a.icon} size={20} /></span>
                      <span style={{
                        fontSize: 10, fontWeight: 600,
                        color: unlocked ? 'var(--txt)' : 'var(--txt2)',
                        textAlign: 'center', lineHeight: 1.3,
                        // maxWidth 56 klippte långa ord som "Saltvattenblod" till
                        // "Saltvattenblc". Avstavning på svenska (lang="sv"), och
                        // radbrytning i ordet som reserv om webbläsaren saknar den.
                        maxWidth: '100%', overflow: 'hidden',
                        hyphens: 'auto', WebkitHyphens: 'auto', overflowWrap: 'anywhere',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                      } as React.CSSProperties}>{a.label}</span>
                    </div>
                  )
                })}
              </div>

              {/* Expand / collapse */}
              {!showAllBadges && hiddenCount > 0 && (
                <button onClick={() => setShowAllBadges(true)} style={{
                  display: 'block', width: '100%', marginTop: 10,
                  padding: '9px', borderRadius: 12,
                  border: '1.5px solid rgba(10,123,140,0.12)',
                  background: 'rgba(10,123,140,0.04)',
                  fontSize: 12, fontWeight: 600, color: 'var(--sea)',
                  cursor: 'pointer', fontFamily: 'inherit',
                }}>
                  Visa {hiddenCount} fler märken
                </button>
              )}
              {showAllBadges && lockedAch.length > LOCKED_DEFAULT && (
                <button onClick={() => setShowAllBadges(false)} style={{
                  display: 'block', width: '100%', marginTop: 10,
                  padding: '9px', borderRadius: 12,
                  border: 'none', background: 'none',
                  fontSize: 12, fontWeight: 600, color: 'var(--txt3)',
                  cursor: 'pointer', fontFamily: 'inherit',
                }}>
                  Visa färre
                </button>
              )}

              {/* Next to unlock hint */}
              {lockedAch.length > 0 && (() => {
                const next = lockedAch[0]!
                return (
                  <div style={{ marginTop: 10, padding: '10px 12px', background: 'rgba(201,110,42,0.07)', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{filter: 'grayscale(0.3)', opacity: 0.8}} aria-hidden><Icon name={next.icon} size={20} /></span>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--acc)', marginBottom: 2 }}>Nästa: {next.label}</div>
                      <div style={{ fontSize: 11, color: 'var(--txt3)', lineHeight: 1.4 }}>{next.desc}</div>
                    </div>
                  </div>
                )
              })()}
            </div>
          )
        })()}

        {/* ── Activity chart ── */}
        {monthBars.length > 0 && (
          <div style={{ background: 'var(--white)', borderRadius: 18, padding: '16px 16px 12px', boxShadow: '0 1px 8px rgba(0,45,60,0.07)', marginBottom: 16 }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 14 }}>Aktivitet</div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', height: 56 }}>
              {monthBars.map(([key, v]) => (
                <div key={key} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: 9, fontWeight: 600, color: 'var(--sea)' }}>{v.count}</span>
                  <div style={{ width: '100%', borderRadius: '4px 4px 0 0', background: 'var(--sea)', height: `${Math.max(6, (v.count / maxBar) * 36)}px` }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              {monthBars.map(([key, v]) => (
                <div key={key} style={{ flex: 1, textAlign: 'center', fontSize: 9, fontWeight: 600, color: 'var(--txt3)' }}>{v.label}</div>
              ))}
            </div>
          </div>
        )}

        {/* ── Trip grid ── */}
        {trips.length > 0 && (
        <div style={{ background: 'var(--white)', borderRadius: 18, overflow: 'hidden', boxShadow: '0 1px 8px rgba(0,45,60,0.07)' }}>
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px 10px' }}>
                <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>Mina turer</div>
                <span style={{ fontSize: 11, color: 'var(--txt3)' }}>{trips.length} st</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 2, padding: '0 2px 2px' }}>
                {trips.map(t => (
                  <Link key={t.id} href={`/tur/${t.id}`} style={{ position: 'relative', aspectRatio: '1/1', overflow: 'hidden', background: 'var(--grad-sea)', display: 'block', borderRadius: 4 }}>
                    {t.image ? (
                      <Image src={t.image} alt={t.location_name ?? 'Tur'} fill style={{ objectFit: 'cover' }} sizes="(max-width:520px) 33vw, 160px" />
                    ) : (
                      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.4 }}><IconSailboat size={24} /></div>
                    )}
                    {t.pinnar_rating === 3 && (
                      <div style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.5)', borderRadius: 6, padding: '2px 5px', display: 'flex', gap: 1, alignItems: 'center' }}>
                        {[0,1,2].map(i => <IconAnchor key={i} size={7} style={{ color: '#fff' }} />)}
                      </div>
                    )}
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(to top,rgba(0,20,35,0.6) 0%,transparent 100%)', padding: '12px 5px 5px' }}>
                      {t.location_name && <p style={{ fontSize: 9, fontWeight: 700, color: '#fff', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.location_name}</p>}
                    </div>
                  </Link>
                ))}
              </div>
            </>
        </div>
        )}

        {/* ── Svalla Wrapped CTA ──
            Visas bara när kontot har minst en tur med start i år. Wrapped-sidan
            filtrerar på started_at inom året och ger 404 utan turer
            (granskningen 2026-11-22: nya konton möttes av 404 härifrån). */}
        {user?.username && trips.some(t => t.started_at?.startsWith(String(new Date().getFullYear()))) && (
          <Link href={`/wrapped/${user.username}/${new Date().getFullYear()}`} style={{ textDecoration: 'none', display: 'block', marginTop: 12 }}>
            <div style={{
              position: 'relative', overflow: 'hidden',
              background: 'linear-gradient(135deg, #0a3a5a 0%, #1e5c82 50%, #c96e2a 180%)',
              borderRadius: 18, padding: '16px 18px',
              boxShadow: '0 4px 18px rgba(10,60,90,0.18)',
              display: 'flex', alignItems: 'center', gap: 14,
              WebkitTapHighlightColor: 'transparent',
            }}>
              <div aria-hidden style={{
                position: 'absolute', inset: 0, pointerEvents: 'none',
                background: 'radial-gradient(circle at 85% -20%, rgba(255,255,255,0.18) 0%, transparent 55%)',
              }} />
              <div style={{ flexShrink: 0, position: 'relative', display: 'flex', alignItems: 'center' }}><Sparkles size={28} color="#fff" /></div>
              <div style={{ flex: 1, minWidth: 0, position: 'relative' }}>
                <div style={{ fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.75)', textTransform: 'uppercase', letterSpacing: '0.7px' }}>
                  Svalla Wrapped {new Date().getFullYear()}
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginTop: 2 }}>
                  Se din säsongsrecap
                </div>
              </div>
              <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.5} style={{ width: 16, height: 16, flexShrink: 0, position: 'relative' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>
        )}

        {/* ── GPX Import ── */}
        <Link href="/importera" style={{ textDecoration: 'none', display: 'block', marginTop: 12 }}>
          <div style={{
            background: 'var(--white)', borderRadius: 16, padding: '13px 16px',
            display: 'flex', alignItems: 'center', gap: 12,
            boxShadow: '0 1px 8px rgba(0,45,60,0.07)',
            WebkitTapHighlightColor: 'transparent',
          }}>
            <FolderOpen size={22} style={{ flexShrink: 0, color: 'var(--sea)' }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--txt)' }}>Importera GPX</div>
              <div style={{ fontSize: 12, color: 'var(--txt3)' }}>Ladda upp turer från GPS-enhet eller annan app</div>
            </div>
            <svg viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth={2} style={{ width: 14, height: 14, flexShrink: 0 }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </Link>

        {/* ── Fler verktyg ── */}
        <div style={{ background: 'var(--white)', borderRadius: 18, marginTop: 12, boxShadow: '0 1px 8px rgba(0,45,60,0.07)', overflow: 'hidden' }}>
          {[
            { href: '/meddelanden', icon: <MessageCircle size={20} style={{ color: 'var(--sea)' }} />, label: 'Meddelanden', sub: 'Direktmeddelanden med andra seglare' },
            { href: '/insikter',   icon: <BarChart2 size={20} style={{ color: 'var(--sea)' }} />,    label: 'Insikter',    sub: 'Din seglingsstatistik och trender' },
            { href: '/topplista',  icon: <Trophy size={20} style={{ color: 'var(--sea)' }} />,       label: 'Topplista',   sub: 'Veckans och genom tidernas bästa seglare' },
            // Check-in och Bjud in borttagna 2026-09-29: tabellerna check_ins/invites finns inte (se PR #409).
          ].map(({ href, icon, label, sub }, i, arr) => (
            <Link key={href} href={href} style={{ textDecoration: 'none', display: 'block' }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '13px 16px',
                borderBottom: i < arr.length - 1 ? '1px solid rgba(10,123,140,0.06)' : 'none',
                WebkitTapHighlightColor: 'transparent',
              }}>
                <span style={{ width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--txt)' }}>{label}</div>
                  <div style={{ fontSize: 12, color: 'var(--txt3)' }}>{sub}</div>
                </div>
                <svg viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth={2} style={{ width: 14, height: 14, flexShrink: 0 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </Link>
          ))}
        </div>

        {/* ── Svalla Pro CTA ── */}
        {isProEnabled() && (
          <Link href="/pro" style={{ textDecoration: 'none', display: 'block', marginTop: 12 }}>
            <div style={{
              position: 'relative', overflow: 'hidden',
              background: 'linear-gradient(135deg, #0d2a3e 0%, #1e5c82 60%, #2d7d8a 100%)',
              borderRadius: 18, padding: '16px 18px',
              boxShadow: '0 4px 18px rgba(10,60,90,0.18)',
              display: 'flex', alignItems: 'center', gap: 14,
              WebkitTapHighlightColor: 'transparent',
            }}>
              <div aria-hidden style={{
                position: 'absolute', inset: 0, pointerEvents: 'none',
                background: 'radial-gradient(circle at 85% -20%, rgba(255,255,255,0.14) 0%, transparent 55%)',
              }} />
              <div style={{ flexShrink: 0, position: 'relative', display: 'flex', alignItems: 'center' }}><IconAnchor size={26} style={{ color: '#fff' }} /></div>
              <div style={{ flex: 1, minWidth: 0, position: 'relative' }}>
                <div style={{ fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.70)', textTransform: 'uppercase', letterSpacing: '0.7px' }}>
                  Svalla Pro
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginTop: 2 }}>
                  Uppgradera din segling
                </div>
              </div>
              <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.5} style={{ width: 16, height: 16, flexShrink: 0, position: 'relative' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>
        )}

        {/* ── Trådar du följer ── */}
        {user?.id && <ProfileForumSubscriptions userId={user.id} />}

        {/* ── Inställningar ── 2026-11-23 (menyförslaget): tema, språk, konto och
            Logga ut ligger på /profil/installningar, bakom kugghjulet i toppraden.
            Raden här gör att de går att hitta även utan att känna igen kugghjulet. */}
        <Link href="/profil/installningar" style={{
          display: 'flex', alignItems: 'center', gap: 12, marginTop: 12, padding: '14px 16px', minHeight: 56,
          background: 'var(--white)', borderRadius: 18, boxShadow: '0 1px 8px rgba(0,45,60,0.07)',
          textDecoration: 'none', color: 'var(--txt)',
        }}>
          <span style={{ width: 36, height: 36, borderRadius: 12, background: 'var(--teal-12)', color: 'var(--sea)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon name="settings" size={18} stroke={2} />
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>Inställningar</span>
            <span style={{ display: 'block', fontSize: 12, color: 'var(--txt3)', marginTop: 2 }}>Tema, språk, konto och Logga ut</span>
          </span>
          <Icon name="chevronRight" size={18} stroke={2} style={{ color: 'var(--txt3)' }} />
        </Link>
      </div>
    </div>
  )
}
