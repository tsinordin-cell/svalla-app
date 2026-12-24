import type { Metadata } from 'next'
import { STATIC_CATEGORIES } from '@/lib/forum-categories'
import type { Starttrad } from '@/lib/forumStart'
import ForumStartsida from '@/app/forum/ForumStartsida'

export const metadata: Metadata = { title: 'Provsida: forumet med svåra fall', robots: { index: false, follow: false } }

const t = (id: string, d: Partial<Starttrad>): Starttrad => ({ id, kategori: 'segling', titel: 'Testfall', svar: 0, namn: 'test', bild: null, startinlagg: false, ...d })

/** Tillfällig provsida: långa rubriker, långa namn, raderat konto, inga svar. Tas bort före merge. */
export default function Prov() {
  return (
    <div className="fo-sida">
      <ForumStartsida
        categories={STATIC_CATEGORIES}
        fasta={[
          t('a', { titel: 'Testfall: vilken är den bästa rutten från Stockholm via Vaxholm, Grinda och Möja till Sandhamn om vinden ligger på från sydväst hela helgen och man är nybörjare?', kategori: 'teknik-underhall', namn: 'anvandare_med_mycket_langt_namn_som_inte_far_plats', startinlagg: true, svar: 128 }),
          t('b', { titel: 'Kort?', namn: null }),
        ]}
        senaste={[
          t('c', { titel: 'Testfall: vilken är den bästa rutten från Stockholm via Vaxholm, Grinda och Möja till Sandhamn om vinden ligger på från sydväst hela helgen och man är nybörjare?', kategori: 'teknik-underhall', startinlagg: true, svar: 128 }),
          t('d', { titel: 'Ettväldigtlångtordutanmellanslagsomintefårplatspåenradialls', kategori: 'loppis' }),
          t('e', { titel: 'Kort?', svar: 1 }),
        ]}
      />
    </div>
  )
}
