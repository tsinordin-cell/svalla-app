'use client'
import { useState, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import AppTopBar from '@/components/AppTopBar'
import FollowListButton from '@/components/FollowListSheet'
import Icon, { type IconName } from '@/components/Icon'
import RouteMapSVG from '@/components/RouteMapSVG'
import { IconAnchor, IconSailboat } from '@/components/icons/SvallaIcons'
import { calcStreak, computeUnlocked, markenAttVisa } from '@/lib/achievements'
import { isProEnabled } from '@/lib/pro'
import { narmasteMarke, turFakta } from '@/lib/profilVisning'
import type { Trip, User } from '@/lib/supabase'
import { PROFIL_STIL } from './profilStil'
import { antalPlatser, platsnamn } from '@/lib/platsnamn'

/**
 * Den egna profilen (2026-12-29, Tom: "premium känsla, kvalité och användarvänlighet").
 * Turerna är sidans huvudsak och ligger direkt under namnet och siffrorna. Därefter öar, märken
 * och statistik, sist en lugn lista med det sparade. Meddelanden ligger bara i toppraden.
 * Här finns ingen hämtning: ProfilKlient hämtar, och /designforslag/profil visar provkonton.
 */

const MANADER = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']
const SVENSK_TID = 'Europe/Stockholm'
const turDag = (t: Trip) => new Date(t.started_at ?? t.created_at)
const datum = (t: Trip) => turDag(t).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: SVENSK_TID })
const kortDatum = (t: Trip) => turDag(t).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: SVENSK_TID })

/** Så många turer syns från början: en stor och fyra små. */
const FORSTA_TURER = 5
const FORSTA_MARKEN = 6

type ProfilUser = User & Partial<Record<'bio' | 'website' | 'nationality' | 'vessel_type' | 'vessel_name' | 'vessel_model' | 'home_port', string | null>>

export default function ProfilVy({ user, trips, foljare, foljer, besoktaOar, sparadeOar, onRedigera, tradar }: {
  user: User
  trips: Trip[]
  foljare: number
  foljer: number
  /** null: antalet gick inte att hämta, och då visas ingen siffra. */
  besoktaOar: number | null
  sparadeOar: number | null
  onRedigera: () => void
  tradar?: ReactNode
}) {
  const [allaTurer, setAllaTurer] = useState(false)
  const [allaMarken, setAllaMarken] = useState(false)
  const u = user as ProfilUser

  const mil = trips.reduce((s, t) => s + (t.distance ?? 0), 0)
  const platser = antalPlatser(trips)
  const streak = calcStreak(trips)
  const upplasta = computeUnlocked(trips, streak)
  const marken = markenAttVisa(upplasta.map(a => a.id))
  const nasta = narmasteMarke(trips, streak)
  // Det närmaste visas för sig med förlopp, så det upprepas inte i listan.
  const lasta = marken.filter(a => !upplasta.includes(a) && a.id !== nasta?.marke.id)

  const perManad = new Map<string, { namn: string; antal: number }>()
  for (const t of trips) {
    const d = turDag(t)
    const nyckel = d.toLocaleDateString('sv-SE', { year: 'numeric', month: '2-digit', timeZone: SVENSK_TID })
    const rad = perManad.get(nyckel) ?? { namn: MANADER[Number(nyckel.slice(5, 7)) - 1] ?? '', antal: 0 }
    rad.antal++
    perManad.set(nyckel, rad)
  }
  const staplar = [...perManad.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-6)
  const mest = Math.max(...staplar.map(([, v]) => v.antal), 1)

  const ar = new Date().getFullYear()
  // Årssidan filtrerar på started_at och ger 404 utan turer i år.
  const harAret = trips.some(t => t.started_at?.startsWith(String(ar)))
  const [senaste, ...resten] = trips
  const sma = allaTurer ? resten : resten.slice(0, FORSTA_TURER - 1)

  return (
    <div className="pv">
      <style>{PROFIL_STIL}</style>
      <AppTopBar variant="profil" doljPaDesktop overMorkYta />

      <div className="profil-hero" data-topprad-mork-yta="32" />

      <div className="pv-inre">
        <div className="pv-topp">
          <div className="pv-avatar">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {user.avatar ? <img src={user.avatar} alt="Din profilbild" /> : (user.username?.[0]?.toUpperCase() ?? '?')}
          </div>
          <div className="pv-knappar">
            <button type="button" className="pv-knapp" onClick={onRedigera}><Icon name="edit" size={15} /> Redigera</button>
            {user.username && <Link className="pv-knapp" href={`/u/${encodeURIComponent(user.username)}`} aria-label="Se profilen som andra ser den">Visa profil</Link>}
          </div>
        </div>

        <h1 className="pv-namn">{user.username}</h1>
        <div className="pv-foljer">
          <FollowListButton rad userId={user.id} mode="followers" count={foljare} dark={false} />
          <FollowListButton rad userId={user.id} mode="following" count={foljer} dark={false} />
        </div>
        {u.bio && <p className="pv-bio">{u.bio}</p>}
        {u.website && (
          <a className="pv-webb" href={u.website} target="_blank" rel="noopener noreferrer">
            <Icon name="globe" size={15} /> {u.website.replace(/^https?:\/\//, '')}
          </a>
        )}
        <div className="pv-chips">
          {u.vessel_name
            ? <span className="pv-chip"><IconSailboat size={14} /> {u.vessel_name}{u.vessel_model ? ` · ${u.vessel_model}` : ''}</span>
            : u.vessel_type && <span className="pv-chip"><IconSailboat size={14} /> {u.vessel_type}</span>}
          {u.home_port && <span className="pv-chip"><Icon name="anchor" size={14} /> {u.home_port}</span>}
          {u.nationality && <span className="pv-chip">{u.nationality}</span>}
          {streak > 1 && <span className="pv-chip pv-chip--rad"><Icon name="fire" size={14} /> {streak} veckor i rad</span>}
        </div>

        {trips.length > 0 && (
          <dl className="pv-siffror">
            <div><dt>{trips.length === 1 ? 'tur' : 'turer'}</dt><dd>{trips.length}</dd></div>
            {mil >= 1 && <div><dt>nautiska mil</dt><dd>{Math.round(mil).toLocaleString('sv-SE')}</dd></div>}
            <div><dt>{platser === 1 ? 'plats' : 'platser'}</dt><dd>{platser}</dd></div>
          </dl>
        )}

        {senaste ? (
          <section className="pv-del" aria-labelledby="pv-turer">
            <div className="pv-rubrikrad">
              <h2 className="pv-rubrik" id="pv-turer">Mina turer</h2>
              <span className="pv-antal">{trips.length}</span>
            </div>
            <TurKort tur={senaste} stor />
            {sma.length > 0 && <div className="pv-turer">{sma.map(t => <TurKort key={t.id} tur={t} />)}</div>}
            {trips.length > FORSTA_TURER && (
              <button type="button" className="pv-bred" aria-expanded={allaTurer} onClick={() => setAllaTurer(v => !v)}>
                {allaTurer ? 'Visa färre' : `Visa alla ${trips.length} turer`}
              </button>
            )}
            <Link className="pv-bred" href="/logga"><Icon name="plus" size={17} /> Logga en tur</Link>
          </section>
        ) : (
          <section className="pv-del pv-kort pv-tomt">
            <span className="pv-medalj" style={{ margin: '0 auto' }}><Icon name="sailboat" size={26} /></span>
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
          <div className="pv-rubrikrad">
            <h2 className="pv-rubrik" id="pv-marken">Märken</h2>
            <span className="pv-antal">{upplasta.length} av {marken.length}</span>
          </div>
          <div className="pv-kort pv-kort--luft">
            {upplasta.length > 0 && (
              <ul className="pv-marken">
                {(allaMarken ? upplasta : upplasta.slice(-FORSTA_MARKEN)).map(a => (
                  <li key={a.id} title={a.desc}><span className="pv-medalj"><Icon name={a.icon} size={24} /></span>{a.label}</li>
                ))}
              </ul>
            )}
            {nasta && (
              <div className="pv-nasta">
                <span className="pv-medalj pv-medalj--last pv-medalj--liten"><Icon name={nasta.marke.icon} size={20} /></span>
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
                    <span className="pv-medalj pv-medalj--last pv-medalj--liten"><Icon name={a.icon} size={20} /></span>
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

        {trips.length > 0 && (
          <section className="pv-del" aria-labelledby="pv-statistik">
            <div className="pv-rubrikrad"><h2 className="pv-rubrik" id="pv-statistik">Statistik</h2></div>
            <div className="pv-kort">
              {/* En ensam stapel säger inget, så diagrammet kommer med den andra månaden. */}
              {staplar.length > 1 && (
                <div className="pv-manader" style={{ padding: '18px 16px 12px' }}>
                  {staplar.map(([nyckel, v]) => (
                    <div key={nyckel}><b>{v.antal}</b><i style={{ height: Math.max(6, Math.round((v.antal / mest) * 64)) }} />{v.namn}</div>
                  ))}
                </div>
              )}
              <Rad href="/insikter" ikon="barChart" namn="Insikter" under="Sträcka, tid och trender" />
              {harAret && user.username && <Rad href={`/wrapped/${user.username}/${ar}`} ikon="sparkles" namn={`Ditt ${ar} på sjön`} under="Året sammanfattat, att spara eller dela" />}
              <Rad href="/topplista" ikon="trophy" namn="Topplista" />
            </div>
          </section>
        )}

        <section className="pv-del" aria-labelledby="pv-sparat">
          <div className="pv-rubrikrad"><h2 className="pv-rubrik" id="pv-sparat">Sparat</h2></div>
          <div className="pv-kort">
            <Rad href="/sparade" ikon="heart" namn="Sparade platser" />
            <Rad href="/planera#mina-rutter" ikon="route" namn="Mina rutter" />
            <Rad href="/loppis/sparat" ikon="bookmark" namn="Sparade annonser" />
            <Rad href="/loppis/mina-annonser" ikon="clipboard" namn="Mina annonser" />
          </div>
        </section>

        {tradar}

        <section className="pv-del pv-kort" aria-label="Mer">
          {isProEnabled() && <Rad href="/pro" ikon="star" namn="Svalla Pro" />}
          <Rad href="/importera" ikon="navigation" namn="Importera turer" under="GPX-fil från plotter eller annan app" />
          <Rad href="/profil/installningar" ikon="settings" namn="Inställningar" under="Tema, språk, konto och Logga ut" />
        </section>
      </div>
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

function Rad({ href, ikon, namn, under }: { href: string; ikon: IconName; namn: string; under?: string }) {
  return (
    <Link className="pv-rad" href={href}>
      <span className="pv-rad-ikon"><Icon name={ikon} size={21} /></span>
      <span className="pv-rad-text">
        <span className="pv-rad-namn">{namn}</span>
        {under && <span className="pv-rad-under">{under}</span>}
      </span>
      <Icon className="pv-pil" name="chevronRight" size={18} />
    </Link>
  )
}

function TurKort({ tur, stor = false }: { tur: Trip; stor?: boolean }) {
  const plats = platsnamn(tur.location_name) || 'Tur utan plats'
  const punkter = (tur.route_points?.length ?? 0) >= 2 ? tur.route_points! : null
  return (
    <Link className={`pv-tur${stor ? ' pv-tur--stor' : ''}${!tur.image && punkter ? ' pv-tur--karta' : ''}`} href={`/tur/${tur.id}`}>
      {tur.image
        ? <Image src={tur.image} alt="" fill priority={stor} style={{ objectFit: 'cover' }} sizes={stor ? '(max-width:560px) 100vw, 528px' : '(max-width:560px) 50vw, 260px'} />
        : punkter
          ? <RouteMapSVG points={punkter} w={stor ? 720 : 300} h={stor ? 540 : 300} />
          : <span className="pv-tur-ikon"><IconSailboat size={stor ? 56 : 34} /></span>}
      {tur.pinnar_rating === 3 && (
        <span className="pv-ankare" role="img" aria-label="Högsta betyg, tre ankare">
          {[0, 1, 2].map(i => <IconAnchor key={i} size={stor ? 13 : 11} />)}
        </span>
      )}
      <span className="pv-tur-text">
        <span className="pv-tur-plats">{plats}</span>
        <span className="pv-tur-fakta">{(stor ? [datum(tur), ...turFakta(tur)] : [kortDatum(tur)]).join(' · ')}</span>
      </span>
    </Link>
  )
}
