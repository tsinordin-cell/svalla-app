import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import SidHuvud from '@/components/SidHuvud'
import { getRelatedPosts } from '@/lib/postRelated'
import { utanHtmlKommentarer } from '@/lib/htmlKommentarer'
import { delaGuide } from '../guider/delaGuide'
import { oFoto, type Underlag } from '../guider/underlag'
import VyA from '../guider/VyA'
import '../guider/guider.css'

/**
 * Bloggen i samma stil som guidernas förslag A (2026-12-31, Toms uppdrag om det grafiska).
 * Texten läses ur bloggens egen fil när sidan byggs, så den är alltid densamma som på /blogg.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 */
export const dynamic = 'force-static'
export const metadata: Metadata = {
  title: 'Förhandsvisning: bloggen',
  robots: { index: false, follow: false },
}

const SLUG = 'basta-restaurangerna-sandhamn'

/** Bloggens enkla markdown till samma HTML som guiderna är skrivna i. */
function tillHtml(md: string): string {
  const inne = (t: string) => t
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  const ut: string[] = []
  let lista: string[] = []
  const stang = () => { if (lista.length) ut.push(`<ul>${lista.join('')}</ul>`); lista = [] }
  for (const rad of md.split('\n').map(r => r.trim()).filter(Boolean)) {
    if (rad.startsWith('- ')) { lista.push(`<li>${inne(rad.slice(2))}</li>`); continue }
    stang()
    if (rad.startsWith('### ')) ut.push(`<h3>${inne(rad.slice(4))}</h3>`)
    else if (rad.startsWith('## ')) ut.push(`<h2>${inne(rad.slice(3))}</h2>`)
    else ut.push(`<p>${inne(rad)}</p>`)
  }
  stang()
  return ut.join('')
}

function hamtaInlagg(): Underlag | null {
  const kalla = readFileSync(join(process.cwd(), 'src/app/blogg/[slug]/page.tsx'), 'utf8')
  const start = kalla.indexOf(`'${SLUG}': {`)
  if (start < 0) return null
  const c = kalla.indexOf('content: `', start)
  const huvud = kalla.slice(start, c)
  const falt = (n: string) => new RegExp(`\\b${n}: '((?:[^'\\\\]|\\\\.)*)'`).exec(huvud)?.[1] ?? ''
  const titel = falt('title')
  const [rubrik, ...rest] = titel.split(': ')
  const { ingress, avsnitt } = delaGuide(tillHtml(utanHtmlKommentarer(kalla.slice(c + 10, kalla.indexOf('`', c + 10)))))
  return {
    guide: { slug: SLUG, title: titel, excerpt: falt('excerpt'), category: falt('category'), readTime: falt('readTime'), datum: new Date(falt('date')).toLocaleDateString('sv-SE', { year: 'numeric', month: 'long', day: 'numeric' }) },
    hem: { href: '/blogg', text: 'Bloggen', fler: 'Läs mer i bloggen', hitta: 'Hitta i inlägget' },
    topp: oFoto('sandhamn'),
    ingress, avsnitt,
    relaterade: getRelatedPosts(SLUG, 4).map(p => ({
      href: `/blogg/${p.slug}`, titel: p.title.split(':')[0] ?? p.title, readTime: p.readTime, emoji: '',
      foto: p.slug.includes('vaxholm') ? oFoto('vaxholm') : p.slug.includes('sandhamn') ? oFoto('gronskar') : p.slug.includes('uto') ? oFoto('uto') : p.slug.includes('bad') ? oFoto('grinda') : null,
    })),
    rubrik: rubrik ?? titel, underrubrik: rest.join(': '), oar: [], grannar: [],
    vidare: { rubrik: 'Utforska mer', lankar: [
      { href: '/o/sandhamn', text: 'Sandhamn: ön', foto: oFoto('sandhamn') },
      { href: '/o/sandhamn/komma-dit', text: 'Båt till Sandhamn', foto: null },
      { href: '/stockholms-skargard', text: 'Stockholms skärgård', foto: null },
    ] },
    faq: [...huvud.matchAll(/\{ q: '((?:[^'\\]|\\.)*)', a: '((?:[^'\\]|\\.)*)' \}/g)].map(m => ({ q: m[1] ?? '', a: m[2] ?? '' })),
  }
}

export default function Page() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const u = hamtaInlagg()
  if (!u) notFound()
  return <><SidHuvud /><VyA u={u} /></>
}
