'use client'
import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { IconSailboat } from '@/components/icons/SvallaIcons'
import RouteMapSVG from '@/components/RouteMapSVG'
import { platsnamn } from '@/lib/platsnamn'
import { FORSTA_TURER, perManad, turDatum, turFakta } from '@/lib/profilVisning'
import { createClient, type Trip } from '@/lib/supabase'

/** Så många rutter hämtas när hela listan öppnas. Kartservern tar 60 nya kartor i minuten. */
const RUTTER_I_LISTAN = 30

type Rutt = Trip['route_points']
const harRutt = (r: Rutt | undefined) => (r?.length ?? 0) >= 2

/**
 * Turerna som en enkel lista, de tre senaste först och resten månad för månad bakom en knapp (Tom 2026-12-31).
 * Rader i stället för stora kort: en tur utan bild och rutt blev annars en stor tom ruta.
 * Turerna kommer sorterade med den senaste först.
 */
export default function Turlista({ trips }: { trips: Trip[] }) {
  const [alla, setAlla] = useState(false)
  const [rutter, setRutter] = useState<Map<string, Rutt> | null>(null)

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
  const visade = (alla ? trips : trips.slice(0, FORSTA_TURER)).map(t => (rutter?.has(t.id) ? { ...t, route_points: rutter.get(t.id)! } : t))
  const fler = trips.length > FORSTA_TURER
  return (
    <>
      {alla && fler
        ? perManad(visade).map(m => (
          <section key={m.namn} className="pv-manad">
            <h3>{m.namn}</h3>
            <div className="pv-kort">{m.turer.map(({ tur }) => <Rad key={tur.id} tur={tur} />)}</div>
          </section>
        ))
        : <div className="pv-kort">{visade.map(t => <Rad key={t.id} tur={t} />)}</div>}
      {/* Kartkällan krävs av licensen. På så små kartor står den en gång, under listan. */}
      {visade.some(t => !t.image && harRutt(t.route_points)) && <p className="pv-kalla">Kartor: © OpenMapTiles © OpenStreetMap</p>}
      {fler && (
        <button type="button" className="pv-bred" aria-expanded={alla} onClick={vaxla}>
          {alla ? 'Visa färre' : `Visa alla ${trips.length} turer`}
        </button>
      )}
    </>
  )
}

function Rad({ tur }: { tur: Trip }) {
  return (
    <Link href={`/tur/${tur.id}`} className="pv-post">
      <span className="pv-mini">
        {tur.image
          ? <Image src={tur.image} alt="" fill sizes="56px" style={{ objectFit: 'cover' }} />
          : harRutt(tur.route_points) ? <RouteMapSVG points={tur.route_points!} w={78} h={78} /> : <IconSailboat size={22} />}
      </span>
      <span className="pv-post-text">
        <b>{platsnamn(tur.location_name) || 'Tur utan plats'}</b>
        <span>{[turDatum(tur), ...turFakta(tur).slice(0, 1)].join(' · ')}</span>
      </span>
    </Link>
  )
}
