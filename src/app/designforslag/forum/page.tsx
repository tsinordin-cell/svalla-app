import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import AppTopBar from '@/components/AppTopBar'
import FlodeFlikar from '@/components/FlodeFlikar'
import ForumStartsida from '@/app/forum/ForumStartsida'
import { getForumCategories } from '@/lib/forum'
import { STATIC_CATEGORIES } from '@/lib/forum-categories'
import { hamtaIndex, oversikt } from '@/lib/forumIndex'
import { getForumStart, type Starttrad } from '@/lib/forumStart'
import Mork from './Mork'

/**
 * Provsida för forumets nya utseende (2026-12-24): ?mork=1 visar mörkt läge, ?riktig=1 forumets riktiga trådar.
 * Annars svåra fall: långa rubriker och namn, raderat konto, inga svar. Bara förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = { title: 'Provsida: forumet', robots: { index: false, follow: false } }

const t = (id: string, d: Partial<Starttrad>): Starttrad => ({ id, kategori: 'segling', titel: 'Testfall', svar: 0, namn: 'test', bild: null, startinlagg: false, svarFranOss: false, ...d })
const LANG = 'Testfall: vilken är den bästa rutten från Stockholm via Vaxholm, Grinda och Möja till Sandhamn om vinden ligger på från sydväst hela helgen och man är nybörjare?'
const SVARA = {
  fasta: [
    t('a', { titel: LANG, kategori: 'teknik-underhall', namn: 'anvandare_med_mycket_langt_namn_som_inte_far_plats', startinlagg: true, svar: 128 }),
    t('b', { titel: 'Kort?', namn: null }),
    t('f', { titel: 'Testfall: fråga och svar från oss', startinlagg: true, svarFranOss: true, svar: 1 }),
  ],
  senaste: [
    t('c', { titel: LANG, kategori: 'teknik-underhall', startinlagg: true, svar: 128 }),
    t('d', { titel: 'Ettväldigtlångtordutanmellanslagsomintefårplatspåenradialls' }),
    t('e', { titel: 'Kort?', svar: 1 }),
    t('g', { titel: 'Testfall: fråga och svar från oss', kategori: 'teknik-underhall', startinlagg: true, svarFranOss: true, svar: 1 }),
  ],
}

export default async function Prov({ searchParams }: { searchParams: Promise<{ mork?: string; riktig?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { mork, riktig } = await searchParams
  const [kategorier, tradar, runt] = riktig
    ? await Promise.all([getForumCategories(true), getForumStart(), hamtaIndex().then(oversikt)])
    : [STATIC_CATEGORIES, SVARA, { oar: ['uto', 'stora-karlso'], vantar: true }]
  return (
    <div className="fo-sida">
      {mork && <Mork />}
      <AppTopBar doljPaDesktop />
      <FlodeFlikar aktiv="forum" bakgrund="var(--white)" />
      <ForumStartsida categories={kategorier} fasta={tradar.fasta} senaste={tradar.senaste} oar={runt.oar} vantar={runt.vantar} />
    </div>
  )
}
