import type { Metadata } from 'next'
import Link from 'next/link'
import { getAllaDiskussioner } from '@/lib/forum'
import { ogSida } from '@/lib/og-standard'
import { STATIC_CATEGORIES } from '@/lib/forum-categories'
import { vantarPaSvar } from '@/lib/forumIndex'
import type { ForumThread } from '@/lib/forum'
import Hav from '../Hav'
import { Penna } from '../Ikoner'
import { tillRad, type TradRad } from '../TradLista'
import AllaTradar from './AllaTradar'

const ADRESS = 'https://svalla.se/forum/alla'
const BESKRIVNING = 'Alla frågor i Svallas forum om båt, hamnar och öar, och de som väntar på ett svar.'

export const metadata: Metadata = {
  title: 'Alla diskussioner i forumet',
  description: BESKRIVNING,
  alternates: { canonical: ADRESS },
  openGraph: { images: ogSida(ADRESS), title: 'Alla diskussioner | Svalla Forum', description: BESKRIVNING, url: ADRESS, type: 'website' },
}

export const revalidate = 300

/** Alla diskussioner i ett flöde (Tom 2026-12-25). Startsidan visar fem, och en obesvarad fråga gick inte att hitta. */
export default async function AllaPage() {
  const { senaste, obesvarade } = await getAllaDiskussioner()
  return (
    <div className="fo-sida">
      <Hav
        till={{ href: '/forum', namn: 'Forum' }}
        knappar={<Link href="/forum/ny-trad" className="fo-ny press-feedback"><Penna />Ställ en fråga</Link>}
      >
        <h1 className="fo-hav-titel">Alla diskussioner</h1>
        <p className="fo-hav-om">De senaste först</p>
      </Hav>
      <div className="fo-sidan">
        <AllaTradar alla={senaste.map(medKategori)} vantar={obesvarade.filter(vantar).map(medKategori)} />
      </div>
    </div>
  )
}

const vantar = (t: ForumThread) => vantarPaSvar({ reply_count: t.reply_count, is_solved: !!t.is_solved, is_locked: t.is_locked })

/** Här blandas kategorierna, så ikonen säger vilken det är och namnet på den som skrev följer med. */
function medKategori(t: ForumThread): TradRad {
  const rad = tillRad(t)
  const k = STATIC_CATEGORIES.find(c => c.id === t.category_id)
  return { ...rad, ikon: k?.iconName ?? 'compass', om: [k?.name ?? 'Forum', !rad.startinlagg && rad.om].filter(Boolean).join(' · ') }
}
