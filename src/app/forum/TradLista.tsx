import Link from 'next/link'
import Icon, { type IconName } from '@/components/Icon'
import Startinlagg from '@/components/Startinlagg'
import { SvallaSegel } from '@/components/SvallaLogo'
import type { ForumThread } from '@/lib/forum'
import type { Utdrag } from '@/lib/forumSok'
import { antalSvar, listtext } from '@/lib/forum-utils'
import { arRedaktionellt, FRAGA_OCH_SVAR, svarFranOss } from '@/lib/redaktionellt'
import { Las, Nal } from './Ikoner'
import './forum.css'
import './forum-sidor.css'

export interface TradRad {
  id: string
  kategori: string
  titel: string
  utdrag?: string | Utdrag
  /** Den lilla raden före antalet svar: vem som skrev, eller vilken kategori */
  om: string
  svar: number
  senastAv?: string | null
  startinlagg?: boolean
  /** Både frågan och det enda svaret är våra: då räcker en rad som säger det */
  svarFranOss?: boolean
  fast?: boolean
  last?: boolean
  lost?: boolean
  /** Kategorins ikon, eller den som skrev */
  ikon?: IconName
  bild?: string | null
}

export function tillRad(t: ForumThread): TradRad {
  const startinlagg = arRedaktionellt(t.user_id)
  return {
    id: t.id,
    kategori: t.category_id,
    titel: t.title,
    utdrag: listtext(t.body),
    om: t.author?.username ?? 'Borttagen användare',
    bild: t.author?.avatar ?? null,
    svar: t.reply_count,
    senastAv: t.reply_count > 0 ? t.last_reply_author?.username : null,
    startinlagg,
    svarFranOss: svarFranOss({ user_id: t.user_id, last_reply_user_id: t.last_reply_user_id, svar: t.reply_count }),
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
              : r.startinlagg
                ? <span className="fo-rad-vem fo-rad-vem--svalla" aria-hidden><SvallaSegel size={24} color="white" /></span>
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
              {r.utdrag && <span className="fo-rad-utdrag"><Markt utdrag={r.utdrag} /></span>}
              <RadUnder rad={r} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** Vem som skrev och om det finns svar. Våra egna frågor säger det på en rad i stället för tre. */
export function RadUnder({ rad: r }: { rad: Pick<TradRad, 'om' | 'svar' | 'senastAv' | 'startinlagg' | 'svarFranOss' | 'ikon'> }) {
  // Med en ikon framför är raden kategorin. Annars står namnet redan i märkningen.
  const kategori = r.ikon ? <>{r.om} · </> : null
  if (r.svarFranOss) return <span className="fo-rad-under fo-rad-rad">{kategori}<Startinlagg text={FRAGA_OCH_SVAR} /></span>
  return (
    <span className="fo-rad-under fo-rad-rad">
      {r.startinlagg ? <>{kategori}<Startinlagg text="Fråga från Svalla" /> · </> : <>{r.om} · </>}
      <b>{antalSvar(r.svar)}</b>{r.senastAv && <>, senast av {r.senastAv}</>}
    </span>
  )
}

/** Texten med de sökta orden utmärkta. */
export function Markt({ utdrag }: { utdrag: string | Utdrag }) {
  if (typeof utdrag === 'string') return utdrag
  const bitar = []
  let plats = 0
  for (const [fran, till] of utdrag.mark) {
    bitar.push(utdrag.text.slice(plats, fran), <mark key={fran}>{utdrag.text.slice(fran, till)}</mark>)
    plats = till
  }
  return <>{bitar}{utdrag.text.slice(plats)}</>
}
