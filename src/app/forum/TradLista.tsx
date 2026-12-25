import Link from 'next/link'
import Icon, { type IconName } from '@/components/Icon'
import Startinlagg from '@/components/Startinlagg'
import type { ForumThread } from '@/lib/forum'
import { antalSvar, utdrag } from '@/lib/forum-utils'
import { arRedaktionellt } from '@/lib/redaktionellt'
import { Las, Nal } from './Ikoner'
import './forum.css'
import './forum-sidor.css'

export interface TradRad {
  id: string
  kategori: string
  titel: string
  utdrag?: string
  /** Den lilla raden före antalet svar: vem som skrev, eller vilken kategori */
  om: string
  svar: number
  senastAv?: string | null
  startinlagg?: boolean
  fast?: boolean
  last?: boolean
  lost?: boolean
  /** Kategorins ikon, eller den som skrev */
  ikon?: IconName
  bild?: string | null
}

export function tillRad(t: ForumThread): TradRad {
  return {
    id: t.id,
    kategori: t.category_id,
    titel: t.title,
    utdrag: utdrag(t.body),
    om: t.author?.username ?? 'Borttagen användare',
    bild: t.author?.avatar ?? null,
    svar: t.reply_count,
    senastAv: t.reply_count > 0 ? t.last_reply_author?.username : null,
    startinlagg: arRedaktionellt(t.user_id),
    fast: t.is_pinned,
    last: t.is_locked,
    lost: t.is_solved,
  }
}

/** Trådar som en lista i ett kort, samma rad som på forumets startsida. Inga datum: de står i tråden. */
export default function TradLista({ rader }: { rader: TradRad[] }) {
  return (
    <ul className="fo-lista">
      {rader.map(r => (
        <li key={r.id}>
          <Link href={`/forum/${r.kategori}/${r.id}`} className="fo-rad">
            {r.ikon
              ? <span className="fo-rad-ikon" aria-hidden><Icon name={r.ikon} size={25} malad /></span>
              : <span className="fo-rad-vem" aria-hidden>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.bild ? <img src={r.bild} alt="" width={42} height={42} loading="lazy" /> : r.om.charAt(0).toUpperCase()}
                </span>}
            <span className="fo-rad-text">
              {(r.fast || r.lost || r.last) && (
                <span className="fo-rad-marken">
                  {r.fast && <span><Nal />Fäst</span>}
                  {r.lost && <span className="fo-rad-lost"><Icon name="check" size={14} stroke={2.6} />Löst</span>}
                  {r.last && <span><Las />Låst</span>}
                </span>
              )}
              <span className="fo-rad-titel">{r.titel}</span>
              {r.utdrag && <span className="fo-rad-utdrag">{r.utdrag}</span>}
              <span className="fo-rad-under fo-rad-rad">
                {r.om} · <b>{antalSvar(r.svar)}</b>{r.senastAv && <>, senast av {r.senastAv}</>}
              </span>
              {r.startinlagg && <Startinlagg />}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
