import Link from 'next/link'
import { STATIC_CATEGORIES } from '@/lib/forum-categories'
import TradLista from '../TradLista'
import Tomt from '../Tomt'

export interface SearchResult {
  id: string
  category_id: string
  title: string
  excerpt: string
  reply_count: number
  created_at: string
  author: string | null
}

const MAX = 20 // samma gräns som i /api/forum/search

export default function SokTraffar({ q, traffar }: { q: string; traffar: SearchResult[] }) {
  if (traffar.length === 0) {
    return (
      <Tomt ikon="compass" rubrik={`Inga träffar på ”${q}”`} text="Prova ett kortare ord eller ett annat namn, eller ställ frågan själv.">
        <Link href={`/forum/ny-trad?titel=${encodeURIComponent(q)}`} className="fo-ny">Fråga i forumet</Link>
      </Tomt>
    )
  }
  return (
    <>
      <div className="fo-h">
        <h2>{traffar.length >= MAX ? `De ${MAX} senaste träffarna` : traffar.length === 1 ? '1 träff' : `${traffar.length} träffar`}</h2>
      </div>
      <TradLista rader={traffar.map(r => {
        const kat = STATIC_CATEGORIES.find(c => c.id === r.category_id)
        return {
          id: r.id,
          kategori: r.category_id,
          titel: r.title,
          utdrag: r.excerpt,
          om: [kat?.name ?? 'Forum', r.author].filter(Boolean).join(' · '),
          svar: r.reply_count,
          ikon: kat?.iconName ?? 'compass' as const,
        }
      })} />
    </>
  )
}
