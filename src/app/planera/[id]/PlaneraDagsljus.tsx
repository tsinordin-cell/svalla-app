'use client'

/**
 * Dagsljus vid målet: när solen går ner och senaste avgång per båttyp för att
 * vara framme i dagsljus. Lagt till 2026-12-10 (Tom valde punkt 9).
 *
 * Sedan 2026-12-10 (lugnare ruttsida) är det ingen egen ruta längre. Siffrorna
 * räknas här och visas i samma kort som restiderna, så de tre båttyperna står
 * en gång på sidan i stället för två.
 *
 * Senaste avgång räknas på gångtiden med 15 % marginal (restidMedMarginal i
 * routeTime.ts). Restidskortet visar gångtiden utan marginal, och marginalen
 * står som egen rad under. Soltiderna är uträknade (solTider.ts), inte hämtade.
 */

import { useEffect, useState } from 'react'
import { restidMedMarginal, type BoatProfile } from '@/lib/routeTime'
import { solTider, svensktDatum, klockslag } from '@/lib/solTider'

export type Dagsljus = {
  /** Solnedgång vid målet, "HH:MM" i svensk tid */
  ner: string
  /** true när dagens sol redan gått ner och tiderna gäller i morgon */
  imorgon: boolean
  /** Senaste avgång per båttyp, "HH:MM" eller en kort text när det inte går */
  senast: Record<BoatProfile, { text: string; ok: boolean }>
}

export function useDagsljus(routeKm: number, endLat: number, endLng: number, fart?: Partial<Record<BoatProfile, number>>): Dagsljus | null {
  // Klockan sätts först i webbläsaren, så server och klient aldrig visar olika tider.
  const [nu, setNu] = useState<Date | null>(null)
  useEffect(() => { setNu(new Date()) }, [])
  if (!nu || !(routeKm > 0)) return null

  const idag = svensktDatum(nu)
  let sol = solTider(idag.y, idag.m, idag.d, endLat, endLng)
  let imorgon = false
  if (sol && nu > sol.ner) {
    const dag = svensktDatum(new Date(nu.getTime() + 24 * 3600 * 1000))
    sol = solTider(dag.y, dag.m, dag.d, endLat, endLng)
    imorgon = true
  }
  if (!sol) return null
  const { upp, ner } = sol

  const profiler: BoatProfile[] = ['segel', 'motor', 'kajak']
  const senast = {} as Dagsljus['senast']
  for (const profil of profiler) {
    // Med marginalen på: senaste avgång ska hålla också en dag med motvind.
    const t = restidMedMarginal(routeKm, profil, fart?.[profil])
    const tid = new Date(ner.getTime() - (t.hours * 60 + t.minutes) * 60000)
    const text = tid < upp
      ? 'inte i dagsljus'
      : !imorgon && tid < nu
        ? 'hinns inte idag'
        : klockslag(tid)
    senast[profil] = { text, ok: text.includes(':') }
  }

  return { ner: klockslag(ner), imorgon, senast }
}
