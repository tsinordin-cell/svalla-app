import { GUIDES } from '@/app/guider/guides-data'
import { getGuideContent } from '@/app/guider/[slug]/guide-content'
import { GUIDE_ISLAND_MAP } from '@/app/guider/guide-island-map'
import { utanHtmlKommentarer } from '@/lib/htmlKommentarer'
import { losDatumbyten } from '@/lib/datumbyte'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { OBILDER } from '@/app/o/obilder.generated'
import { toppbild, platsbild } from '@/lib/platsbilder'
import { delaGuide, type Avsnitt, type Block } from './delaGuide'

/** Underlaget är guidens egen text och sajtens egna, redan licensierade foton. Inget skrivs om. */
export type Foto = { url: string; fotograf: string; licens: string; kalla?: string; licensUrl?: string }
export type Bildrad = { kort: string; bild: Foto }

/** Samlar alla foton som visas, så att "Bilder och fotografer" blir rätt av sig självt. */
export class Bildbok {
  rader: Bildrad[] = []
  /** Ställen som redan har fått sitt foto på sidan. Samma bild ska inte komma två gånger. */
  stallen = new Set<string>()
  ta(kort: string, bild: Foto | null | undefined): Foto | null {
    if (!bild) return null
    this.rader.push({ kort, bild })
    return bild
  }
}

const franObild = (slug: string): Foto | null => {
  const b = OBILDER[slug]
  return b ? { url: b.url, fotograf: b.fotograf, licens: b.licens, kalla: b.kalla, licensUrl: b.licensUrl ?? undefined } : null
}

/** Säsongsguider får ett foto från rätt årstid när sajten har ett. Vaxholm är fotat i februari 2013. */
const TOPPFOTO: Record<string, Foto | null> = { 'sportlov-skargarden': franObild('vaxholm'), 'vinter-i-skargarden': franObild('vaxholm') }

export function guideFoto(slug: string): Foto | null {
  if (TOPPFOTO[slug]) return TOPPFOTO[slug] ?? null
  for (const o of GUIDE_ISLAND_MAP[slug] ?? []) {
    const f = toppbild(o) ?? franObild(o)
    if (f) return f
  }
  // Utan egen koppling: ön eller landskapet som står i guidens titel, annars den första ö som guiden länkar till.
  const g = GUIDES.find(x => x.slug === slug)
  const titel = (g?.title ?? '').toLowerCase()
  const ord = ALL_ISLANDS.filter(o => o.name.length > 3 && titel.includes(o.name.toLowerCase())).map(o => o.slug)
  const lankad = [...getGuideContent(slug).matchAll(/href="\/o\/([a-z0-9-]+)"/g)].map(m => m[1] ?? '')
  for (const o of [...(titel.includes('gotland') ? ['gotland', 'visby'] : []), ...ord, ...lankad]) {
    const f = o ? oFoto(o) : null
    if (f) return f
  }
  return null
}

export const oFoto = (slug: string): Foto | null => toppbild(slug) ?? franObild(slug)

/** Foto på ett namngivet ställe. Bara exakta bilder: ett foto "från ön" räknas inte som en bild på stället. */
export function stalleFoto(rentNamn: string): Foto | null {
  const namn = (rentNamn.split(',')[0] ?? '').trim()
  if (namn.length < 4) return null
  for (const o of ALL_ISLANDS) {
    const f = platsbild(o.slug, namn)
    if (f && !f.ovrig) return f
  }
  return null
}

/**
 * Hur länge man hinner vara på ön, i timmar: [kortaste, längsta].
 * Samma tider som guiden skriver i ord ("knappt tre timmar", "drygt sex"), här som siffror till stapeln.
 * KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf, https://kund.printhuset-sthlm.se/wa/w21.pdf och
 * https://kund.printhuset-sthlm.se/wa/w11.pdf, "GÄLLER 13 DECEMBER 2026 – 11 APRIL 2027" (lästa 2026-12-31 av
 * den som skrev guiden). Räknat: båten hem minus ankomst ut.
 */
export const TID_PA_ON: Record<string, Record<string, [number, number]>> = {
  sandhamn: { 'Måndag till fredag': [2.75, 6.25], 'Lördag': [1.17, 6.75], 'Söndag': [1.58, 5.08] },
  uto: { 'Måndag till fredag': [2.67, 7.17], 'Lördag och söndag': [3.33, 6.33] },
  grinda: { 'Söndag': [2.5, 6.92], 'Fredag och lördag': [6.33, 6.33], 'Onsdag': [6.58, 6.58] },
}

/** Rubrikens veckor: "Göteborg och Bohuslän, vecka 7 och 8" ger [7, 8]. */
export function rubrikVeckor(rubrik: string): number[] {
  const m = /vecka (\d+)(?: och (\d+))?/i.exec(rubrik)
  if (!m) return []
  return [m[1], m[2]].filter((x): x is string => !!x).map(Number)
}

export type Vecka = { nr: string; datum: string; kommuner: string }
export function veckorUr(b: Block): Vecka[] | null {
  if (b.typ !== 'lista' || b.punkter.length < 2) return null
  const v = b.punkter.map(p => {
    const m = /^Vecka (\d+), (.+)$/.exec(p.ren)
    return m ? { nr: m[1] ?? '', datum: m[2] ?? '', kommuner: p.text } : null
  })
  return v.every(x => x !== null) ? (v as Vecka[]) : null
}

export const lanknamn = (h: string) => /<a\b[^>]*>([\s\S]*?)<\/a>/.exec(h)?.[1]?.replace(/<[^>]+>/g, '').trim() ?? ''

/** Foto till ett avsnitt: första ö eller ställe som nämns i det. */
const ORTFOTO: [RegExp, string][] = [[/gotland/i, 'gotland'], [/luleå/i, 'sandon-lulea'], [/stockholms skärgård/i, 'sandhamn'], [/göteborg/i, 'vrango']]
export function avsnittsfoto(a: Avsnitt): Foto | null {
  for (const [re, slug] of ORTFOTO) if (re.test(a.rubrik) && !/biljett/i.test(a.rubrik)) return oFoto(slug)
  for (const b of a.block) {
    const slug = b.typ === 'h3' ? b.lank : null
    if (slug?.startsWith('/o/')) return oFoto(slug.slice(3))
    if (slug?.startsWith('/upptack/') && b.typ === 'h3') { const f = stalleFoto(lanknamn(b.html)); if (f) return f }
    if (b.typ === 'lista') for (const p of b.punkter) {
      if (/stängt/i.test(a.rubrik)) return null
      if (p.lank?.startsWith('/o/')) return oFoto(p.lank.slice(3))
    }
  }
  return null
}

export type Huvud = { slug: string; title: string; excerpt: string; category: string; readTime: string }
export type Fler = { href: string; titel: string; readTime: string; emoji: string; foto: Foto | null }

export function hamtaUnderlag(slug: string) {
  const guide = GUIDES.find(g => g.slug === slug)
  if (!guide) return null
  const { ingress, avsnitt } = delaGuide(utanHtmlKommentarer(getGuideContent(slug)))
  const [huvud, ...rest] = guide.title.split(': ')
  const topic = (guide.topics ?? [])
  const lika = [
    ...GUIDES.filter(g => g.slug !== slug && g.topics?.some(t => topic.includes(t))).slice(0, 3),
    ...GUIDES.filter(g => g.slug !== slug && g.category === guide.category && !g.topics?.some(t => topic.includes(t))),
  ].slice(0, 4)
  const relaterade: Fler[] = lika.map(g => ({ href: `/guider/${g.slug}`, titel: g.title.split(':')[0] ?? g.title, readTime: g.readTime, emoji: g.emoji, foto: guideFoto(g.slug) }))
  return {
    guide: { slug: guide.slug, title: guide.title, excerpt: guide.excerpt, category: guide.category, readTime: guide.readTime } as Huvud,
    hem: { href: '/guider', text: 'Guider', fler: 'Fler guider', hitta: 'Hitta i guiden' },
    topp: guideFoto(slug),
    ingress, avsnitt, relaterade,
    rubrik: huvud ?? guide.title,
    underrubrik: rest.join(': '),
    oar: (GUIDE_ISLAND_MAP[slug] ?? []).map(s => ALL_ISLANDS.find(o => o.slug === s)).filter((o): o is NonNullable<typeof o> => !!o),
    faq: (guide.faqs ?? []).map(f => ({ q: losDatumbyten(f.q), a: losDatumbyten(f.a) })),
  }
}
export type Underlag = NonNullable<ReturnType<typeof hamtaUnderlag>>
