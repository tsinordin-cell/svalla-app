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
import { kartrutter, profilOmrade } from '@/lib/profilKarta'
import { nationalitet, narmasteMarke, upplastaSenastForst } from '@/lib/profilVisning'
import { Manader, Marken, Medalj, Rad, Rubrik, Siffror, Utfall } from './ProfilDelar'
import ProfilKarta from './ProfilKarta'
import Turlista from './Turlista'
import type { Trip, User } from '@/lib/supabase'
import { PROFIL_STIL } from './profilStil'

/**
 * Den egna profilen (2026-12-29, Tom: "premium känsla, kvalité och användarvänlighet").
 * Utseendet "Sjökortet" valde Tom 2026-12-30: rutterna på kartan överst, resten på ett ark.
 * 2026-12-31 (Tom, "superrörigt"): en lugn karta, en rad om båten, tre siffror, en knapp och tre turer. Allt annat är stängda rader. Meddelanden ligger bara i toppraden.
 * Här finns ingen hämtning: ProfilKlient hämtar, och /designforslag/profil visar provkonton.
 */

const SPARAT: { href: string; ikon: IconName; namn: string }[] = [
  { href: '/sparade', ikon: 'heart', namn: 'Sparade platser' },
  { href: '/planera#mina-rutter', ikon: 'route', namn: 'Mina rutter' },
  { href: '/loppis/sparat', ikon: 'bookmark', namn: 'Sparade annonser' },
  { href: '/loppis/mina-annonser', ikon: 'clipboard', namn: 'Mina annonser' },
]

type ProfilUser = User & Partial<Record<'bio' | 'website' | 'nationality' | 'vessel_type' | 'vessel_name' | 'vessel_model' | 'home_port', string | null>>

export default function ProfilVy({ user, trips, foljare, foljer, besoktaOar, sparadeOar, onRedigera, tradar }: {
  user: User
  /** Den senaste först. */
  trips: Trip[]
  foljare: number
  foljer: number
  /** null: antalet gick inte att hämta, och då visas ingen siffra. */
  besoktaOar: number | null
  sparadeOar: number | null
  onRedigera: () => void
  tradar?: ReactNode
}) {
  const u = user as ProfilUser

  const mil = trips.reduce((s, t) => s + (t.distance ?? 0), 0)
  const karta = kartrutter(trips)
  const platser = antalPlatser(trips)
  const streak = calcStreak(trips)
  const upplasta = upplastaSenastForst(trips, streak)
  const marken = markenAttVisa(upplasta.map(a => a.id))
  const nasta = narmasteMarke(trips, streak)
  // Det närmaste visas för sig med förlopp, så det upprepas inte i listan.
  const lasta = marken.filter(a => !upplasta.includes(a) && a.id !== nasta?.marke.id)

  const bat = u.vessel_name ? [u.vessel_name, u.vessel_model].filter(Boolean).join(' ') : u.vessel_type
  const om = [bat, u.home_port, u.nationality && nationalitet(u.nationality)].filter(Boolean)

  const ar = new Date().getFullYear()
  // Årssidan filtrerar på started_at och ger 404 utan turer i år.
  const harAret = trips.some(t => t.started_at?.startsWith(String(ar)))

  return (
    <div className="pv">
      <style>{PROFIL_STIL}</style>
      <AppTopBar variant="profil" doljPaDesktop overMorkYta />

      <div className="pv-karta profil-hero" data-topprad-mork-yta="32">
        <ProfilKarta {...karta} omrade={profilOmrade([...trips.map(t => t.location_name), u.home_port])} />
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
          <button type="button" className="pv-rund" onClick={onRedigera} aria-label="Redigera profilen"><Icon name="edit" size={18} /></button>
        </div>
        {u.bio && <p className="pv-bio">{u.bio}</p>}
        {om.length > 0 && <p className="pv-om">{om.join(' · ')}</p>}
        {u.website && (
          <a className="pv-webb" href={u.website} target="_blank" rel="noopener noreferrer">
            <Icon name="globe" size={15} /> {u.website.replace(/^https?:\/\//, '')}
          </a>
        )}

        {trips.length > 0 && (
          <>
            <Siffror turer={trips.length} mil={mil} platser={platser} />
            <Link className="pv-huvudknapp" href="/logga"><Icon name="plus" size={18} /> Logga en tur</Link>
          </>
        )}

        {trips.length > 0 ? (
          <section className="pv-del" aria-labelledby="pv-turer">
            <Rubrik id="pv-turer">Mina turer</Rubrik>
            <Turlista trips={trips} />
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

        <section className="pv-del pv-kort" aria-label="Ditt båtliv">
          <Rad href="/min-skargard" ikon="map" namn="Min skärgård" under={oarText(besoktaOar, sparadeOar)} />
          <Utfall ikon="trophy" namn="Märken" under={`${upplasta.length} av ${marken.length}`}>
            <div className="pv-fall-luft">
              {upplasta.length > 0 && <Marken marken={upplasta} />}
              {nasta && (
                <div className="pv-nasta">
                  <Medalj ikon={nasta.marke.icon} last />
                  <div className="pv-nasta-text">
                    <div className="pv-nasta-topp"><span>Närmast: {nasta.marke.label}</span><span>{nasta.text}</span></div>
                    <div className="pv-stapel" aria-hidden><div style={{ width: `${Math.round(nasta.andel * 100)}%` }} /></div>
                  </div>
                </div>
              )}
              {lasta.length > 0 && (
                <ul className="pv-lista">
                  {lasta.map(a => (
                    <li key={a.id}>
                      <Medalj ikon={a.icon} last />
                      <div><strong>{a.label}</strong><span>{a.desc}</span></div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Utfall>
          {trips.length > 0 && (
            <Utfall ikon="barChart" namn="Statistik" under={streak > 1 ? `${streak} veckor i rad` : undefined}>
              <Manader trips={trips} />
              <Rad href="/insikter" ikon="trendingUp" namn="Insikter" under="Sträcka, tid och trender" />
              {harAret && user.username && <Rad href={`/wrapped/${user.username}/${ar}`} ikon="sparkles" namn={`Ditt ${ar} på sjön`} />}
              <Rad href="/topplista" ikon="users" namn="Topplista" />
            </Utfall>
          )}
          <Utfall ikon="bookmark" namn="Sparat">
            {SPARAT.map(l => <Rad key={l.href} href={l.href} ikon={l.ikon} namn={l.namn} />)}
          </Utfall>
        </section>

        {tradar}

        <section className="pv-del pv-kort" aria-label="Mer">
          {isProEnabled() && <Rad href="/pro" ikon="star" namn="Svalla Pro" />}
          {user.username && <Rad href={`/u/${encodeURIComponent(user.username)}`} ikon="user" namn="Se profilen som andra ser den" />}
          <Rad href="/importera" ikon="navigation" namn="Importera turer" />
          <Rad href="/profil/installningar" ikon="settings" namn="Inställningar" />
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
