import Image from 'next/image'
import Link from 'next/link'
import BackButtonInline from '@/components/BackButtonInline'
import DmButton from '@/components/DmButton'
import FollowButton from '@/components/FollowButton'
import FollowListButton from '@/components/FollowListSheet'
import FollowPrefsButton from '@/components/FollowPrefsButton'
import Icon from '@/components/Icon'
import ProfileMoreMenu from '@/components/ProfileMoreMenu'
import ProfileTabs from '@/components/ProfileTabs'
import { IconSailboat } from '@/components/icons/SvallaIcons'
import { Manader, Marken, Medalj, Rad, Rubrik, Siffror } from '@/app/profil/ProfilDelar'
import ProfilKarta from '@/app/profil/ProfilKarta'
import Turlista from '@/app/profil/Turlista'
import { PROFIL_STIL } from '@/app/profil/profilStil'
import { calcStreak } from '@/lib/achievements'
import { formatForumDate } from '@/lib/forum'
import { antalPlatser } from '@/lib/platsnamn'
import { kartrutter, profilOmrade } from '@/lib/profilKarta'
import { antalDagar, medLagomSpar, nationalitet, senasteForst, upplastaSenastForst } from '@/lib/profilVisning'
import type { Trip } from '@/lib/supabase'

/**
 * Den publika profilen, samma delar och ordning som den egna (2026-12-29, Tom: "Kör" på samma stil).
 * Ritar bara: page.tsx hämtar, och /designforslag/profil visar provkonton.
 */

export type PublikAnvandare = {
  id: string; username: string; avatar: string | null
  /** Bara det som användaren valt att visa. */
  bio?: string | null; website?: string | null; nationality?: string | null; experience_years?: number | string | null
  vessel_name?: string | null; vessel_model?: string | null; home_port?: string | null
}
export type Annons = { id: string; title: string; image: string | null; price: number | null }
export type Inlagg = { id: string; href: string; rubrik: string; text?: string; datum: string; svar?: number }

const FORSTA_OAR = 8

export default function PublikProfil({ user, trips: osorterade, taggade, foljare, foljer, annonser, oar, antalOar, ar, tradar, svar, pro }: {
  user: PublikAnvandare
  trips: Trip[]
  taggade: Trip[]
  foljare: number
  foljer: number
  annonser: Annons[]
  /** Besökta öar, den senaste först. */
  oar: { slug: string; name: string }[]
  antalOar: number
  /** Året för sammanfattningen, om den finns. */
  ar: number | null
  tradar: Inlagg[]
  svar: Inlagg[]
  pro: boolean
}) {
  const trips = senasteForst(osorterade)
  const karta = kartrutter(trips)
  const streak = calcStreak(trips)
  const marken = upplastaSenastForst(trips, streak)
  const mil = trips.reduce((s, t) => s + (t.distance ?? 0), 0)

  return (
    <div className="pv">
      <style>{PROFIL_STIL}</style>
      {/* 2026-11-25 (Tom): ingen rad överst. Tillbaka-knappen ligger rund över den mörka ytan och står
          kvar när man skrollar. Följ, meddelande, notisval och mer-menyn (blockera, rapportera) ligger
          uppe till höger. Knapparna renderar inget på ens egen profil. */}
      <BackButtonInline fallback="/feed" flytande />
      <div className="pv-karta u-profil-hero">
        <ProfilKarta {...karta} omrade={profilOmrade([...trips.map(t => t.location_name), user.home_port])} />
        <div className="u-profil-hero-knappar">
          <FollowPrefsButton followingId={user.id} followingUsername={user.username} iHero />
          <DmButton targetUserId={user.id} targetUsername={user.username} iHero />
          <FollowButton targetUserId={user.id} hideCount darkBg />
          <ProfileMoreMenu targetUserId={user.id} targetUsername={user.username} targetAvatar={user.avatar ?? undefined} iHero />
        </div>
      </div>

      <div className="pv-ark"><div className="pv-inre">
        <div className="pv-vem">
          <div className="pv-avatar">
            {user.avatar ? <Image src={user.avatar} alt={user.username} width={92} height={92} /> : user.username[0]?.toUpperCase()}
          </div>
          <div className="pv-vem-text">
            <h1 className="pv-namn">{user.username}</h1>
            <div className="pv-foljer">
              <FollowListButton rad userId={user.id} mode="followers" count={foljare} dark={false} />
              <FollowListButton rad userId={user.id} mode="following" count={foljer} dark={false} />
            </div>
          </div>
        </div>
        {user.bio && <p className="pv-bio">{user.bio}</p>}
        {user.website && (
          <a className="pv-webb" href={user.website} target="_blank" rel="noopener noreferrer">
            <Icon name="globe" size={15} /> {user.website.replace(/^https?:\/\//, '')}
          </a>
        )}
        <div className="pv-om">
          {pro && <span><Icon name="star" size={15} linje /> Svalla Pro</span>}
          {user.vessel_name && <span><IconSailboat size={15} /> {user.vessel_name}{user.vessel_model ? ` · ${user.vessel_model}` : ''}</span>}
          {user.home_port && <span><Icon name="anchor" size={15} linje /> {user.home_port}</span>}
          {user.experience_years && <span>{user.experience_years} år till havs</span>}
          {user.nationality && <span>{nationalitet(user.nationality)}</span>}
          {streak > 1 && <span className="pv-om-rad"><Icon name="fire" size={15} linje /> {streak} veckor i rad</span>}
        </div>

        {trips.length > 0 && <Siffror turer={trips.length} mil={mil} platser={antalPlatser(trips)} dagar={antalDagar(trips)} />}

        {/* Flikvalet ligger i ProfileTabs (klient). Servern läser INTE searchParams: det tvingar dynamisk
            rendering, och då får revalidate ingen effekt. Panelerna ritas här på servern. */}
        <div className="pv-del">
          <ProfileTabs
            username={user.username}
            antal={{ turer: trips.length, taggad: taggade.length, forum: tradar.length + svar.length }}
            turer={trips.length > 0
              ? <Turlista key="turer" trips={medLagomSpar(trips)} paKartan={karta.tur?.id} />
              : <div key="tomt" className="pv-kort pv-tomt"><Medalj ikon="sailboat" /><h2>Inga turer ännu</h2><p>{user.username} har inte loggat någon tur på Svalla än.</p></div>}
            taggad={<Turlista key="taggad" trips={medLagomSpar(senasteForst(taggade))} />}
            forum={<Forum key="forum" tradar={tradar} svar={svar} />}
          />
        </div>

        {marken.length > 0 && (
          <section className="pv-del" aria-labelledby="pv-marken">
            <Rubrik id="pv-marken" antal={marken.length}>Märken</Rubrik>
            <div className="pv-kort pv-kort--luft"><Marken marken={marken} /></div>
          </section>
        )}

        {oar.length > 0 && (
          <section className="pv-del" aria-labelledby="pv-oar">
            <Rubrik id="pv-oar" antal={`${oar.length} av ${antalOar}`}>Besökta öar</Rubrik>
            <div className="pv-oar">
              {oar.slice(0, FORSTA_OAR).map(o => <Link key={o.slug} className="pv-o" href={`/o/${o.slug}`}>{o.name}</Link>)}
              {oar.length > FORSTA_OAR && <span className="pv-o pv-o--fler">och {oar.length - FORSTA_OAR} till</span>}
            </div>
          </section>
        )}

        {(ar !== null || trips.length > 1) && <Statistik trips={trips} ar={ar} username={user.username} />}

        {annonser.length > 0 && (
          <section className="pv-del" aria-labelledby="pv-annonser">
            <Rubrik id="pv-annonser">Säljer just nu</Rubrik>
            <div className="pv-turer pv-turer--forst">
              {annonser.map(a => (
                <Link key={a.id} className="pv-kort pv-annons" href={`/forum/loppis/${a.id}`}>
                  <span className="pv-annons-bild">{a.image ? <Image src={a.image} alt="" fill sizes="(max-width:560px) 50vw, 260px" style={{ objectFit: 'cover' }} /> : <Icon name="image" size={26} />}</span>
                  <span className="pv-annons-text">
                    <strong>{a.price !== null ? `${new Intl.NumberFormat('sv-SE').format(a.price)} kr` : 'Pris på förfrågan'}</strong>
                    <span>{a.title}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div></div>
    </div>
  )
}

function Statistik({ trips, ar, username }: { trips: Trip[]; ar: number | null; username: string }) {
  const diagram = Manader({ trips })
  if (!diagram && ar === null) return null
  return (
    <section className="pv-del" aria-labelledby="pv-statistik">
      <Rubrik id="pv-statistik">Statistik</Rubrik>
      <div className="pv-kort">
        {diagram}
        {ar !== null && <Rad href={`/wrapped/${encodeURIComponent(username)}/${ar}`} ikon="sparkles" namn={`${ar} på sjön`} under="Året sammanfattat" />}
      </div>
    </section>
  )
}

function Forum({ tradar, svar }: { tradar: Inlagg[]; svar: Inlagg[] }) {
  return (
    <div>
      {[{ rubrik: 'Trådar', rader: tradar }, { rubrik: 'Svar', rader: svar }].filter(d => d.rader.length > 0).map(d => (
        <div key={d.rubrik} className="pv-forum">
          <h3>{d.rubrik}</h3>
          <div className="pv-kort">
            {d.rader.map(r => (
              <Link key={r.id} className="pv-inlagg" href={r.href}>
                <strong>{r.rubrik}</strong>
                {r.text && <span className="pv-inlagg-text">{r.text}</span>}
                <span>{formatForumDate(r.datum)}{r.svar ? ` · ${r.svar} svar` : ''}</span>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
