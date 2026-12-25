import Link from 'next/link'
import Icon from '@/components/Icon'
import { STATIC_CATEGORIES } from '@/lib/forum-categories'
import type { IndexTrad } from '@/lib/forumIndex'
import { O_NAMN } from '@/lib/oNamn'
import { Pil } from '../../Ikoner'
import '../../forum-sidor.css'

/** Vägen vidare när man har läst klart (Tom 2026-12-25). Förut tog sidan slut efter svaret. */
export default function LasVidare({ tradar, oar, kategori }: { tradar: IndexTrad[]; oar: string[]; kategori: { id: string; name: string } }) {
  return (
    <section aria-labelledby="fo-vidare" className="fo-las-vidare">
      <div className="fo-h"><h2 id="fo-vidare">Läs vidare</h2></div>
      <ul className="fo-lista">
        {tradar.map(t => {
          const k = STATIC_CATEGORIES.find(c => c.id === t.category_id)
          return (
            <li key={t.id}>
              <Link href={`/forum/${t.category_id}/${t.id}`} className="fo-lank-rad">
                <Icon name="messageCircle" size={19} stroke={1.9} />
                <span>{t.title}<small>{k?.name ?? 'Forum'}</small></span>
                <Pil />
              </Link>
            </li>
          )
        })}
        {oar.slice(0, 2).map(o => (
          <li key={o}>
            <Link href={`/o/${o}`} className="fo-lank-rad">
              <Icon name="pin" size={19} stroke={1.9} />
              <span>Allt om {O_NAMN[o]}<small>Boende, mat, hamnar och resan dit</small></span>
              <Pil />
            </Link>
          </li>
        ))}
        <li>
          <Link href={`/forum/${kategori.id}`} className="fo-lank-rad">
            <Icon name="messagesSquare" size={19} stroke={1.9} />
            <span>Alla diskussioner i {kategori.name}</span>
            <Pil />
          </Link>
        </li>
      </ul>
    </section>
  )
}
