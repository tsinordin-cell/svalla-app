import Link from 'next/link'
import Icon from '@/components/Icon'
import type { Sprak } from './data'
import { LANDAT } from './kliverAv'

const I: Record<Sprak, 2 | 3 | 4> = { sv: 2, en: 3, de: 4 }
const T: Record<Sprak, string> = { sv: 'När du kliver av', en: 'When you step off', de: 'Wenn du aussteigst' }

export default function Landat({ slug, sprak }: { slug: string; sprak: Sprak }) {
  const rader = LANDAT[slug]
  if (!rader) return null
  return (
    <section>
      <h2>{T[sprak]}</h2>
      <ul className="ob-lista">
        {rader.map(r => {
          const [rubrik, text] = r[I[sprak]]
          return (
            <li key={r[0]}>
              <Link href={`/o/${slug}${r[1]}`} prefetch={false} className="ob-rad">
                <span className="ob-rad-ikon"><Icon name={r[0]} size={24} stroke={2} linje /></span>
                <span className="ob-rad-namn">{rubrik}<small>{text}</small></span>
                <Icon name="chevronRight" size={18} stroke={2.2} />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
