'use client'
import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { IconSailboat } from '@/components/icons/SvallaIcons'
import RouteMapSVG from '@/components/RouteMapSVG'
import { platsnamn } from '@/lib/platsnamn'
import { FORSTA_TURER, perManad, turFakta } from '@/lib/profilVisning'
import { createClient, type Trip } from '@/lib/supabase'
import { TurKort } from './ProfilDelar'

/** Så många rutter hämtas när hela listan öppnas. Kartservern tar 60 nya kartor i minuten. */
const RUTTER_I_LISTAN = 30

type Rutt = Trip['route_points']
const harRutt = (r: Rutt | undefined) => (r?.length ?? 0) >= 2

/**
 * Turerna i sidled, och hela listan månad för månad bakom en knapp (Tom 2026-12-30).
 * Turerna kommer sorterade med den senaste först. `paKartan`: turen som redan syns i sidans topp.
 */
export default function Turlista({ trips, paKartan }: { trips: Trip[]; paKartan?: string }) {
  const [alla, setAlla] = useState(false)
  const [rutter, setRutter] = useState<Map<string, Rutt> | null>(null)
  const rad = trips.length > 1 ? trips.filter(t => t.id !== paKartan).slice(0, FORSTA_TURER - 1) : trips

  async function vaxla() {
    setAlla(v => !v)
    if (alla || rutter) return
    const saknas = trips.filter(t => !t.image && !t.route_points).slice(0, RUTTER_I_LISTAN).map(t => t.id)
    if (saknas.length === 0) return
    // Går det inte att hämta visas båtikonen, som för turer utan rutt.
    const { data } = await createClient().from('trips').select('id, route_points').in('id', saknas)
    if (data) setRutter(new Map(data.map(r => [r.id as string, r.route_points as Rutt])))
  }

  if (trips.length === 0) return null
  return (
    <>
      {alla
        ? <Manadslista trips={trips.map(t => (rutter?.has(t.id) ? { ...t, route_points: rutter.get(t.id)! } : t))} />
        : rad.length === 1
          ? <TurKort tur={rad[0]!} stor />
          : <div className="pv-sidled">{rad.map(t => <TurKort key={t.id} tur={t} />)}</div>}
      {trips.length > 2 && (
        <button type="button" className="pv-bred" aria-expanded={alla} onClick={vaxla}>
          {alla ? 'Visa färre' : `Visa alla ${trips.length} turer`}
        </button>
      )}
    </>
  )
}

function Manadslista({ trips }: { trips: Trip[] }) {
  return (
    <div className="pv-logg">
      {perManad(trips).map(m => (
        <section key={m.namn}>
          <h3>{m.namn}</h3>
          {m.turer.map(({ tur, dag }) => (
            <Link key={tur.id} href={`/tur/${tur.id}`} className="pv-post">
              <span className="pv-dag">{dag}</span>
              <span className="pv-post-text">
                <b>{platsnamn(tur.location_name) || 'Tur utan plats'}</b>
                {turFakta(tur).length > 0 && <span>{turFakta(tur).join(' · ')}</span>}
              </span>
              <span className="pv-mini">
                {tur.image
                  ? <Image src={tur.image} alt="" fill sizes="72px" style={{ objectFit: 'cover' }} />
                  : harRutt(tur.route_points) ? <RouteMapSVG points={tur.route_points!} w={78} h={78} /> : <IconSailboat size={24} />}
              </span>
            </Link>
          ))}
        </section>
      ))}
      {/* Kartkällan krävs av licensen. På så små kartor står den en gång, under listan. */}
      {trips.some(t => !t.image && harRutt(t.route_points)) && <p className="pv-kalla">Kartor: © OpenMapTiles © OpenStreetMap</p>}
    </div>
  )
}
