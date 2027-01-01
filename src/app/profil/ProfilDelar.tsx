import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import Icon, { type IconName } from '@/components/Icon'
import RouteMapSVG from '@/components/RouteMapSVG'
import { IconAnchor, IconSailboat } from '@/components/icons/SvallaIcons'
import type { Achievement } from '@/lib/achievements'
import { platsnamn } from '@/lib/platsnamn'
import { arstid, senasteManader, turDatum, turFakta } from '@/lib/profilVisning'
import type { Trip } from '@/lib/supabase'

/** Delarna som den egna profilen (/profil) och den publika (/u/[namn]) har gemensamt. Stilen: profilStil.ts. */

/** Texten ligger över kartans nedre del, så rutten läggs i den övre. */
const KARTANS_NEDERLUFT = 0.34

export function Siffror({ turer, mil, platser }: { turer: number; mil: number; platser: number }) {
  return (
    <dl className="pv-siffror">
      <div><dt>{turer === 1 ? 'tur' : 'turer'}</dt><dd>{turer}</dd></div>
      {mil >= 1 && <div><dt>nautiska mil</dt><dd>{Math.round(mil).toLocaleString('sv-SE')}</dd></div>}
      <div><dt>{platser === 1 ? 'plats' : 'platser'}</dt><dd>{platser}</dd></div>
    </dl>
  )
}

export function Rubrik({ id, children, antal }: { id: string; children: ReactNode; antal?: ReactNode }) {
  return (
    <div className="pv-rubrikrad">
      <h2 className="pv-rubrik" id={id}>{children}</h2>
      {antal !== undefined && <span className="pv-antal">{antal}</span>}
    </div>
  )
}

export function Rad({ href, ikon, namn, under }: { href: string; ikon: IconName; namn: string; under?: string }) {
  return (
    <Link className="pv-rad" href={href}>
      <span className="pv-rad-ikon"><Icon name={ikon} size={21} linje /></span>
      <span className="pv-rad-text">
        <span className="pv-rad-namn">{namn}</span>
        {under && <span className="pv-rad-under">{under}</span>}
      </span>
      <Icon className="pv-pil" name="chevronRight" size={18} />
    </Link>
  )
}

/** Rad som fälls ut på sidan, så att det mesta är stängt från början. */
export function Utfall({ ikon, namn, under, children }: { ikon: IconName; namn: string; under?: string; children: ReactNode }) {
  return (
    <details className="pv-fall">
      <summary className="pv-rad">
        <span className="pv-rad-ikon"><Icon name={ikon} size={21} linje /></span>
        <span className="pv-rad-text">
          <span className="pv-rad-namn">{namn}</span>
          {under && <span className="pv-rad-under">{under}</span>}
        </span>
        <Icon className="pv-pil" name="chevronRight" size={18} />
      </summary>
      {children}
    </details>
  )
}

/** Alla märken har linjeikoner (Tom 2026-12-29): målade och tecknade ikoner blandades i samma rad. */
export function Medalj({ ikon, last = false }: { ikon: IconName; last?: boolean }) {
  return (
    <span className={last ? 'pv-medalj pv-medalj--last pv-medalj--liten' : 'pv-medalj'}>
      <Icon name={ikon} size={last ? 20 : 24} stroke={last ? 1.8 : 1.6} linje />
    </span>
  )
}

export function Marken({ marken }: { marken: Achievement[] }) {
  return (
    <ul className="pv-marken">
      {marken.map(a => <li key={a.id} title={a.desc}><Medalj ikon={a.icon} />{a.label}</li>)}
    </ul>
  )
}

/** Turer per månad, sex månader i följd. Tomma månader syns som tomma. Utan minst två månader med turer: inget. */
export function Manader({ trips }: { trips: Trip[] }) {
  const manader = senasteManader(trips)
  if (manader.filter(m => m.antal > 0).length < 2) return null
  const mest = Math.max(...manader.map(m => m.antal))
  return (
    <div className="pv-manader" role="img" aria-label={`Turer per månad: ${manader.map(m => `${m.namn} ${m.antal}`).join(', ')}`}>
      {manader.map(m => (
        <div key={m.nyckel}>
          <b>{m.antal || ''}</b>
          <i className={m.antal ? undefined : 'pv-tom'} style={{ height: m.antal ? Math.max(8, Math.round((m.antal / mest) * 64)) : 3 }} />
          {m.namn}
        </div>
      ))}
    </div>
  )
}

export function TurKort({ tur, stor = false }: { tur: Trip; stor?: boolean }) {
  const plats = platsnamn(tur.location_name) || 'Tur utan plats'
  const punkter = (tur.route_points?.length ?? 0) >= 2 ? tur.route_points! : null
  return (
    <Link
      className={`pv-tur${stor ? ' pv-tur--stor' : ''}${!tur.image && punkter ? ' pv-tur--karta' : ''}`}
      data-arstid={tur.image || punkter ? undefined : arstid(tur)}
      href={`/tur/${tur.id}`}
    >
      {tur.image
        ? <Image src={tur.image} alt="" fill priority={stor} style={{ objectFit: 'cover' }} sizes={stor ? '(max-width:560px) 100vw, 528px' : '(max-width:560px) 50vw, 260px'} />
        : punkter
          ? <RouteMapSVG points={punkter} w={stor ? 720 : 300} h={stor ? 540 : 300} nederluft={KARTANS_NEDERLUFT} />
          : <span className="pv-tur-ikon"><IconSailboat size={stor ? 56 : 34} /></span>}
      {tur.pinnar_rating === 3 && (
        <span className="pv-ankare" role="img" aria-label="Högsta betyg, tre ankare">
          {[0, 1, 2].map(i => <IconAnchor key={i} size={stor ? 13 : 11} />)}
        </span>
      )}
      <span className="pv-tur-text">
        <span className="pv-tur-plats">{plats}</span>
        <span className="pv-tur-fakta">{(stor ? [turDatum(tur, true), ...turFakta(tur)] : [turDatum(tur)]).join(' · ')}</span>
      </span>
    </Link>
  )
}
