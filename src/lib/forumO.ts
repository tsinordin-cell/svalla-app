/**
 * Vilka öar en fråga i forumet handlar om (Tom 2026-12-25). Den som frågar väljer ön i formuläret, och då
 * står den i island_slug. De äldre frågorna saknar den: då läses ön ur rubriken.
 *
 * island_slug = '' betyder att skribenten har sagt nej till ön som föreslogs. Då gissar vi inte.
 */
import { O_NAMN } from './oNamn'
import { GAMLA_SLUGS } from './gamlaSlugs'
import { platt } from './forumSok'

/** "Agön och Kråkön" och "Flatön, Malön och Ängön" är flera öar på en sida. */
const NAMN: Array<{ slug: string; namn: string }> = (() => {
  const alla = Object.entries(O_NAMN).flatMap(([slug, namn]) =>
    [namn, ...(/ och |, /.test(namn) ? namn.split(/ och |, /) : [])].map(n => ({ slug, namn: n })))
  const sedda = new Set<string>()
  // Hela namn före delar, långa före korta: "Djurö nationalpark" ska inte bli Djurö.
  return alla
    .sort((a, b) => Number(O_NAMN[b.slug] === b.namn) - Number(O_NAMN[a.slug] === a.namn) || b.namn.length - a.namn.length)
    .filter(n => !sedda.has(n.namn) && !!sedda.add(n.namn))
    .sort((a, b) => b.namn.length - a.namn.length)
})()

const SLUG = new Map(NAMN.map(n => [n.namn, n.slug]))
const O_RE = new RegExp(`(?<![\\p{L}\\p{N}])(${NAMN.map(n => n.namn).join('|')})s?(?![\\p{L}\\p{N}])`, 'gu')

/** Öarna som nämns i texten, i den ordning de står. Stor första bokstav och hela ordet, gärna med s: "Sandhamns gästhamn". */
export function oarIText(text: string): string[] {
  return [...new Set([...text.normalize('NFC').matchAll(O_RE)].map(m => SLUG.get(m[1]!)!))]
}

export function oarForTrad(t: { title: string; category_id: string; island_slug?: string | null }): string[] {
  if (t.island_slug === '') return []
  if (t.island_slug) {
    const slug = GAMLA_SLUGS[t.island_slug] ?? t.island_slug
    return O_NAMN[slug] ? [slug] : []
  }
  // En annons handlar om saken, inte om ön där säljaren råkar bo
  if (t.category_id === 'loppis') return []
  return oarIText(t.title).slice(0, 3)
}

const ORTER = new Set(['sandhamn', 'vaxholm', 'furusund', 'arkosund', 'stendorren', 'misterhult', 'kosterhavet', 'marstrand', 'lysekil', 'grebbestad', 'fjallbacka', 'grundsund', 'hamburgsund', 'kungshamn'])

/** "på Möja" men "i Sandhamn" */
export function paO(slug: string): string {
  return `${ORTER.has(slug) ? 'i' : 'på'} ${O_NAMN[slug] ?? slug}`
}

const PLATTA = new Map(NAMN.map(n => [platt(n.namn), n.slug]))

/** Öarna i en sökning, där ingen skriver stor bokstav eller prickar: "ankring moja" ger Möja. */
export function oarISokning(q: string): string[] {
  const ord = platt(q).match(/[\p{L}\p{N}]+/gu) ?? []
  const ut: string[] = []
  for (let i = 0; i < ord.length; i++) {
    for (let n = Math.min(3, ord.length - i); n > 0; n--) {
      const namn = ord.slice(i, i + n).join(' ')
      const slug = PLATTA.get(namn) ?? (namn.length > 4 && namn.endsWith('s') ? PLATTA.get(namn.slice(0, -1)) : undefined)
      if (slug) { if (!ut.includes(slug)) ut.push(slug); i += n - 1; break }
    }
  }
  return ut.slice(0, 3)
}

/** Färdiga frågor om en ö, som hela rubriker: de blir en sida som andra hittar när de undrar samma sak. */
export function ofragor(slug: string): string[] {
  const plats = paO(slug)
  return [
    `Vad ska man inte missa ${plats}?`,
    `Var äter man bra ${plats}?`,
    `Hur tar man sig enklast till ${O_NAMN[slug] ?? slug}?`,
    `Var lägger man till ${plats} med egen båt?`,
    `Vad kan man göra med barn ${plats}?`,
  ]
}
