/**
 * Bygger en enkel flerstegsrutt bara från verifierade platser med koordinater.
 * Ordningen är närmast först från besökarens punkt, sedan närmaste nästa stopp.
 */

import { kmMellan } from './ranka'
import type { GastKategori, GastPlats, GastRutt, RuttStopp } from './typer'

export function byggRutt(
  kandidater: GastPlats[],
  start: { lat: number; lng: number },
  onskade: GastKategori[],
  maxStopp = 4,
): GastRutt | null {
  const pool = kandidater.filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng))
  if (pool.length === 0) return null

  const kategorier = onskade.length > 0 ? onskade : uniqueKategorier(pool).slice(0, maxStopp)
  const valda: GastPlats[] = []
  const anvanda = new Set<string>()

  for (const kat of kategorier) {
    const basta = pool
      .filter(p => p.kategori === kat && !anvanda.has(p.id))
      .sort((a, b) => kmMellan(start.lat, start.lng, a.lat, a.lng) - kmMellan(start.lat, start.lng, b.lat, b.lng))[0]
    if (basta) {
      valda.push(basta)
      anvanda.add(basta.id)
    }
    if (valda.length >= maxStopp) break
  }

  if (valda.length === 0) {
    const narmast = [...pool].sort((a, b) =>
      kmMellan(start.lat, start.lng, a.lat, a.lng) - kmMellan(start.lat, start.lng, b.lat, b.lng),
    )
    valda.push(...narmast.slice(0, Math.min(maxStopp, narmast.length)))
  }

  const ordnade = ordnaNarmast(valda, start)
  const stopp: RuttStopp[] = []
  let prev = start
  let totalKm = 0
  ordnade.forEach((plats, i) => {
    const km = Math.round(kmMellan(prev.lat, prev.lng, plats.lat, plats.lng) * 10) / 10
    totalKm += km
    stopp.push({ ordning: i + 1, plats, kmFranForra: km })
    prev = { lat: plats.lat, lng: plats.lng }
  })

  return { stopp, totalKm: Math.round(totalKm * 10) / 10 }
}

function uniqueKategorier(platser: GastPlats[]): GastKategori[] {
  const set = new Set<GastKategori>()
  for (const p of platser) set.add(p.kategori)
  return [...set]
}

function ordnaNarmast(platser: GastPlats[], start: { lat: number; lng: number }): GastPlats[] {
  const kvar = [...platser]
  const ut: GastPlats[] = []
  let nu = start
  while (kvar.length > 0) {
    kvar.sort((a, b) => kmMellan(nu.lat, nu.lng, a.lat, a.lng) - kmMellan(nu.lat, nu.lng, b.lat, b.lng))
    const nasta = kvar.shift()!
    ut.push(nasta)
    nu = { lat: nasta.lat, lng: nasta.lng }
  }
  return ut
}
