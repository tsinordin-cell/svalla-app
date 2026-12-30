'use client'
import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import AppTopBar from '@/components/AppTopBar'
import FollowListButton from '@/components/FollowListSheet'
import Icon, { type IconName } from '@/components/Icon'
import { IconSailboat } from '@/components/icons/SvallaIcons'
import { calcStreak, markenAttVisa } from '@/lib/achievements'
import { antalPlatser } from '@/lib/platsnamn'
import { isProEnabled } from '@/lib/pro'
import { profilOmrade } from '@/lib/profilKarta'
import { nationalitet, narmasteMarke, upplastaSenastForst } from '@/lib/profilVisning'
import { Manader, Marken, Medalj, Rad, Rubrik, Siffror } from './ProfilDelar'
import ProfilKarta from './ProfilKarta'
import Turlista from './Turlista'
import type { Trip, User } from '@/lib/supabase'
import { PROFIL_STIL } from './profilStil'

/**
 * Den egna profilen (2026-12-29, Tom: "premium känsla, kvalité och användarvänlighet").
 * Utseendet "Sjökortet" valde Tom 2026-12-30: den senaste rutten på kartan överst, resten på ett ark.
 * "Logga en tur" direkt under siffrorna, sedan turerna, öar, märken, det sparade och statistik. Meddelanden ligger bara i toppraden.
 * Här finns ingen hämtning: ProfilKlient hämtar, och /designforslag/profil visar provkonton.
 */

const FORSTA_MARKEN = 3

const SPARAT: { href: string; ikon: IconName; namn: string }[] = [
  { href: '/sparade', ikon: 'heart', namn: 'Sparade platser' },
  { href: '/planera#mina-rutter', ikon: 'route', namn: 'Mina rutter' },
  { href: '/loppis/sparat', ikon: 'bookmark', namn: 'Sparade annonser' },
  { href: '/loppis/mina-annonser', ikon: 'clipboard', namn: 'Mina annonser' },
]

type ProfilUser = User & Partial<Record<'bio' | 'website' | 'nationality' | 'vessel_type' | 'vessel_name' | 'vessel_model' | 'home_port', string | null>>

export default function ProfilVy({ user, trips, kartTur, foljare, foljer, besoktaOar, sparadeOar, onRedigera, tradar }: {
  user: User
  /** Den senaste först. */
  trips: Trip[]
  /** Den senaste turen med rutt, för kartan överst. */
  kartTur: Trip | null
  foljare: number
  foljer: number
  /** null: antalet gick inte att hämta, och då visas ingen siffra. */
  besoktaOar: number | null
  sparadeOar: number | null
  onRedigera: () => void
  tradar?: ReactNode
}) {
  const [allaMarken, setAllaMarken] = useState(false)
  const u = user as ProfilUser

  const mil = trips.reduce((s, t) => s + (t.distance ?? 0), 0)
  const platser = antalPlatser(trips)
  const streak = calcStreak(trips)
  const upplasta = upplastaSenastForst(trips, streak)
  const marken = markenAttVisa(upplasta.map(a => a.id))
  const nasta = narmasteMarke(trips, streak)
  // Det närmaste visas för sig med förlopp, så det upprepas inte i listan.
  const lasta = marken.filter(a => !upplasta.includes(a) && a.id !== nasta?.marke.id)

  const ar = new Date().getFullYear()
  // Årssidan filtrerar på started_at och ger 404 utan turer i år.
  const harAret = trips.some(t => t.started_at?.startsWith(String(ar)))

  return (
    <div className="pv">
      <style>{PROFIL_STIL}</style>
      <AppTopBar variant="profil" doljPaDesktop overMorkYta />

      <div className="pv-karta profil-hero" data-topprad-mork-yta="32">
        <ProfilKarta tur={kartTur} omrade={profilOmrade([...trips.map(t => t.location_name), u.home_port])} />
      </div>

      <div className="pv-ark"><div className="pv-inre">
        <div className="pv-vem">
          <div className="pv-avatar">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {user.avatar ? <img src={user.avatar} alt="Din profilbild" /> : (user.username?.[0]?.toUpperCase() ?? '?')}
          </div>
          <div className="pv-vem-text">
            <h1 className="pv-namn">{user.username}</h1>
            <div className="pv-foljer">
              <FollowListButton rad userId={user.id} mode="followers" count={foljare} dark={false} />
              <FollowListButton rad userId={user.id} mode="following" count={foljer} dark={false} />
            </div>
          </div>
        </div>
        {u.bio && <p className="pv-bio">{u.bio}</p>}
        {u.website && (
          <a className="pv-webb" href={u.website} target="_blank" rel="noopener noreferrer">
            <Icon name="globe" size={15} /> {u.website.replace(/^https?:\/\//, '')}
          </a>
        )}
        <div className="pv-om">
          {u.vessel_name
            ? <span><IconSailboat size={15} /> {u.vessel_name}{u.vessel_model ? ` · ${u.vessel_model}` : ''}</span>
            : u.vessel_type && <span><IconSailboat size={15} /> {u.vessel_type}</span>}
          {u.home_port && <span><Icon name="anchor" size={15} linje /> {u.home_port}</span>}
          {u.nationality && <span>{nationalitet(u.nationality)}</span>}
          {streak > 1 && <span className="pv-om-rad"><Icon name="fire" size={15} linje /> {streak} veckor i rad</span>}
        </div>
        <div className="pv-knappar">
          <button type="button" className="pv-knapp" onClick={onRedigera}><Icon name="edit" size={15} /> Redigera</button>
          {user.username && <Link className="pv-knapp" href={`/u/${encodeURIComponent(user.username)}`} aria-label="Se profilen som andra ser den">Visa profil</Link>}
        </div>

        {trips.length > 0 && (
          <>
            <Siffror turer={trips.length} mil={mil} platser={platser} />
            <Link className="pv-huvudknapp" href="/logga"><Icon name="plus" size={18} /> Logga en tur</Link>
          </>
        )}

        {trips.length > 0 ? (
          <section className="pv-del" aria-labelledby="pv-turer">
            <Rubrik id="pv-turer" antal={trips.length}>Mina turer</Rubrik>
            <Turlista trips={trips} paKartan={kartTur?.id} />
          </section>
        ) : (
          <section className="pv-del pv-kort pv-tomt">
            <Medalj ikon="sailboat" />
            <h2>Din loggbok börjar här</h2>
            <p>Logga en tur med karta, bild och plats. Den hamnar överst på din profil.</p>
            <Link className="pv-huvudknapp" href="/logga">Logga din första tur</Link>
            <Link className="pv-textlank" href="/importera">Importera från plotter eller annan app</Link>
          </section>
        )}

        <section className="pv-del pv-kort">
          <Rad href="/min-skargard" ikon="map" namn="Min skärgård" under={oarText(besoktaOar, sparadeOar)} />
        </section>

        <section className="pv-del" aria-labelledby="pv-marken">
          <Rubrik id="pv-marken" antal={`${upplasta.length} av ${marken.length}`}>Märken</Rubrik>
          <div className="pv-kort pv-kort--luft">
            {upplasta.length > 0 && <Marken marken={allaMarken ? upplasta : upplasta.slice(0, FORSTA_MARKEN)} />}
            {nasta && (
              <div className="pv-nasta">
                <Medalj ikon={nasta.marke.icon} last />
                <div className="pv-nasta-text">
                  <div className="pv-nasta-topp"><span>Närmast: {nasta.marke.label}</span><span>{nasta.text}</span></div>
                  <div className="pv-stapel" aria-hidden><div style={{ width: `${Math.round(nasta.andel * 100)}%` }} /></div>
                </div>
              </div>
            )}
            {allaMarken && lasta.length > 0 && (
              <ul className="pv-lista">
                {lasta.map(a => (
                  <li key={a.id}>
                    <Medalj ikon={a.icon} last />
                    <div><strong>{a.label}</strong><span>{a.desc}</span></div>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" className="pv-bred" aria-expanded={allaMarken} onClick={() => setAllaMarken(v => !v)}>
              {allaMarken ? 'Visa färre' : `Visa alla ${marken.length} märken`}
            </button>
          </div>
        </section>

        <section className="pv-del" aria-labelledby="pv-sparat">
          <Rubrik id="pv-sparat">Sparat</Rubrik>
          <div className="pv-rutor">
            {SPARAT.map(l => <Link key={l.href} href={l.href}><Icon name={l.ikon} size={22} linje />{l.namn}</Link>)}
          </div>
        </section>

        {trips.length > 0 && (
          <section className="pv-del" aria-labelledby="pv-statistik">
            <Rubrik id="pv-statistik">Statistik</Rubrik>
            <div className="pv-kort">
              <Manader trips={trips} />
              <Rad href="/insikter" ikon="barChart" namn="Insikter" under="Sträcka, tid och trender" />
              {harAret && user.username && <Rad href={`/wrapped/${user.username}/${ar}`} ikon="sparkles" namn={`Ditt ${ar} på sjön`} under="Året sammanfattat, att spara eller dela" />}
              <Rad href="/topplista" ikon="trophy" namn="Topplista" />
            </div>
          </section>
        )}

        {tradar}

        <section className="pv-del pv-kort" aria-label="Mer">
          {isProEnabled() && <Rad href="/pro" ikon="star" namn="Svalla Pro" />}
          <Rad href="/importera" ikon="navigation" namn="Importera turer" under="GPX-fil från plotter eller annan app" />
          <Rad href="/profil/installningar" ikon="settings" namn="Inställningar" under="Tema, språk, konto och Logga ut" />
        </section>
      </div></div>
    </div>
  )
}

function oarText(besokta: number | null, sparade: number | null): string {
  const delar = [
    besokta ? `${besokta} ${besokta === 1 ? 'besökt ö' : 'besökta öar'}` : '',
    sparade ? `${sparade} ${sparade === 1 ? 'sparad' : 'sparade'}` : '',
  ].filter(Boolean)
  return delar.length ? delar.join(' · ') : 'Öarna du har besökt och sparat'
}
