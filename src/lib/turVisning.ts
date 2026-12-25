import type { Tour } from '@/lib/supabase'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { turTitel } from '@/lib/turTitel'

/**
 * Vad som visas av en tur i tabellen tours (2026-12-25).
 *
 * MÄTT 2026-12-25: de 13 turernas fritext saknar källor och en del är fel. Dalarö till Ornö
 * sade "en öde ö" och att man kan "köra dit landvägen". Ön har 235 folkbokförda
 * (src/app/o/scb-oar.generated.ts) och nås med bilfärja (källraderna för orno i
 * src/app/o/island-data.ts). Sju av matstoppen finns inte i vår egen platsdatabas.
 *
 * Därför visas inte usp, insider_tip, highlights, food_stops, hamn_profil, bad_profil och
 * log_suggestions. I stället visas ösidans egen rad om målet, som är källbelagd, och en länk
 * dit. Kolumnerna står kvar i databasen: den som belägger en text kan släppa fram den här.
 */

/** Turens mål som ösida. Turer utan ö-mål (Björkviken, Nacka strand) saknas med flit. */
export const TUR_MALO: Record<string, string> = {
  'dalarö-ornö': 'orno',
  'furusund-singö-weekend': 'singo',
  'ingarö-kajak-rundtur': 'runmaro',
  'norrtälje-arholma': 'arholma',
  'nynäshamn-utö': 'uto',
  'stavsnäs-bullerö': 'bullero',
  'stavsnäs-grinda': 'grinda',
  'stavsnäs-möja-rundtur': 'moja',
  'stockholm-fjaderholmarna': 'fjaderholmarna',
  'stockholm-sandhamn': 'sandhamn',
  'stockholm-vaxholm': 'vaxholm',
}

export function turMal(slug: string): { slug: string; namn: string; rad: string } | null {
  const o = ALL_ISLANDS.find(i => i.slug === TUR_MALO[slug])
  return o ? { slug: o.slug, namn: o.name, rad: o.tagline } : null
}

export function turIngress(t: Pick<Tour, 'slug' | 'start_location' | 'destination'>): string {
  return turMal(t.slug)?.rad ?? `Tur från ${t.start_location} till ${t.destination}.`
}

/** Beskrivningen i Google och vid delning. Utan ö-mål säger ingressen redan från och till. */
export function turMeta(t: Pick<Tour, 'slug' | 'start_location' | 'destination'>): string {
  const mal = turMal(t.slug)
  return mal ? `${t.start_location} till ${t.destination}. ${mal.rad}` : turIngress(t)
}

/** Turen som besökaren ska se den. Används av både listan och tursidan. */
export function visaTur<T extends Tour>(t: T): T {
  return {
    ...t,
    title: turTitel(t.title),
    usp: turIngress(t),
    insider_tip: null,
    highlights: [],
    food_stops: [],
    hamn_profil: [],
    bad_profil: [],
    log_suggestions: [],
  }
}
