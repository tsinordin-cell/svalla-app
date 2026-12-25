import Link from 'next/link'
import Icon from '@/components/Icon'
import { STATIC_CATEGORIES } from '@/lib/forum-categories'
import type { Forumsvar } from '@/lib/forumHitta'
import { O_NAMN } from '@/lib/oNamn'
import TradLista from '../TradLista'
import Tomt from '../Tomt'
import { Pil } from '../Ikoner'

const MAX = 20 // samma gräns som i forumHitta.ts

export default function SokTraffar({ q, svar }: { q: string; svar: Forumsvar }) {
  const { results: traffar, narmast, oar } = svar
  const fraga = `/forum/ny-trad?titel=${encodeURIComponent(q)}${oar[0] ? `&island=${oar[0]}` : ''}`
  const olankar = oar.length > 0 && (
    <ul className="fo-lista fo-vidare">
      {oar.map(o => (
        <li key={o}>
          <Link href={`/forum/o/${o}`} className="fo-lank-rad"><Icon name="pin" size={19} stroke={1.9} /><span>Forum om {O_NAMN[o]}</span><Pil /></Link>
        </li>
      ))}
    </ul>
  )
  if (traffar.length === 0) {
    return (
      <>
        <Tomt ikon="compass" rubrik={`Inga träffar på ”${q}”`} text="Ingen har frågat om det än. Ställ frågan själv, eller prova ett kortare ord.">
          <Link href={fraga} className="fo-ny">Ställ frågan</Link>
        </Tomt>
        {olankar}
      </>
    )
  }
  return (
    <>
      <div className="fo-h">
        <h2>{narmast ? 'Det här ligger närmast' : traffar.length >= MAX ? `De ${MAX} bästa träffarna` : traffar.length === 1 ? '1 träff' : `${traffar.length} träffar`}</h2>
      </div>
      {narmast && <p className="fo-hjalp fo-hjalp--sok">Ingen diskussion har alla orden i ”{q}”.</p>}
      <TradLista rader={traffar.map(r => {
        const kat = STATIC_CATEGORIES.find(c => c.id === r.category_id)
        return {
          id: r.id,
          kategori: r.category_id,
          titel: r.title,
          utdrag: r.excerpt,
          om: [kat?.name ?? 'Forum', !r.startinlagg && r.author].filter(Boolean).join(' · '),
          svar: r.reply_count,
          startinlagg: r.startinlagg,
          svarFranOss: r.svarFranOss,
          lost: r.lost,
          ikon: kat?.iconName ?? 'compass' as const,
        }
      })} />
      {olankar}
      <div className="fo-fraga-sjalv">
        <p>Hittade du inte svaret?</p>
        <Link href={fraga} className="fo-ny fo-ny--ljus">Ställ frågan</Link>
      </div>
    </>
  )
}
