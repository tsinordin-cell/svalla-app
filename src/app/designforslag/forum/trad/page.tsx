import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ForumPostActions from '@/app/forum/[kategori]/[trad]/ForumPostActions'
import ForumPostList, { type PostData } from '@/app/forum/[kategori]/[trad]/ForumPostList'
import ForumQuoteButton from '@/app/forum/[kategori]/[trad]/ForumQuoteButton'
import ForumReplyForm from '@/app/forum/[kategori]/[trad]/ForumReplyForm'
import ForumShareButton from '@/app/forum/[kategori]/[trad]/ForumShareButton'
import ForumSubscribeButton from '@/app/forum/[kategori]/[trad]/ForumSubscribeButton'
import TradFraga from '@/app/forum/[kategori]/[trad]/TradFraga'
import TradHav from '@/app/forum/[kategori]/[trad]/TradHav'
import { getPostsByThread, getThreadById, formatForumDate } from '@/lib/forum'
import LasVidare from '@/app/forum/[kategori]/[trad]/LasVidare'
import { hamtaIndex, lasVidare } from '@/lib/forumIndex'
import { oarForTrad } from '@/lib/forumO'
import { arRedaktionellt } from '@/lib/redaktionellt'
import Mork from '../Mork'
import Inloggad from './Inloggad'

/**
 * Provsida för tråden i B Havet (2026-12-24), sedd som inloggad: svåra fall, ?mork=1 mörkt läge,
 * ?trad=<id> en riktig tråd, ?vem=annan, admin eller utloggad visar knapparna som de ser dem. Bara förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = { title: 'Provsida: forumtråd', robots: { index: false, follow: false } }

const JAG = 'prov-jag'
const NAMN = 'anvandare_med_mycket_langt_namn_som_inte_far_plats'
const LANG = 'Testfall: en lång fråga med många detaljer om båten, vädret och vägen dit. '
const p = (id: string, d: Partial<PostData>): PostData => ({ id, user_id: 'x', body: 'Testfall.', created_at: '2026-04-29T10:00:00Z', like_count: 0, author: { username: 'test', avatar: null }, ...d })
const PROV = {
  titel: 'Testfall: vilken är den bästa rutten från Stockholm via Vaxholm, Grinda och Möja till Sandhamn om vinden ligger på från sydväst hela helgen?',
  namn: NAMN as string | null, bild: null as string | null, startinlagg: true, datum: '2026-04-29T10:00:00Z', lost: true, bast: 'b' as string | null,
  body: `${LANG.repeat(5)}\n\n- Första punkten\n- Andra punkten\n\n${LANG.repeat(4)}`,
  svar: [
    p('a', { author: { username: NAMN, avatar: null }, body: `Lång länk: https://exempel.se/en/mycket/lang/adress/som/inte/far/plats/pa/raden\n\n> @test skrev:\n> Ett citat\n\nEttväldigtlångtordutanmellanslagsomintefårplatspåenradialls och @test`, like_count: 12 }),
    p('b', { user_id: JAG, body: LANG.repeat(3), like_count: 3 }),
    p('c', { author: null, body: 'Kort.' }),
  ],
}

export default async function Prov({ searchParams }: { searchParams: Promise<{ mork?: string; trad?: string; vem?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { mork, trad, vem } = await searchParams
  const t = trad ? await getThreadById(trad, true) : null
  const oar = t ? oarForTrad(t) : ['stora-karlso', 'vaxholm', 'moja']
  const nara = t ? lasVidare(await hamtaIndex(), t) : [{ id: 'x', category_id: 'segling', title: PROV.titel, island_slug: null, is_solved: false, is_locked: false, reply_count: 0, last_reply_user_id: null }]
  const v = t ? {
    titel: t.title, namn: t.author?.username ?? null, bild: t.author?.avatar ?? null, startinlagg: arRedaktionellt(t.user_id),
    datum: t.created_at, lost: !!t.is_solved, bast: t.best_post_id ?? null, body: t.body,
    svar: (await getPostsByThread(t.id, null, { sort: 'aldst', bestPostId: null }, true)).map(s => p(s.id, { user_id: s.user_id, body: s.body, created_at: s.created_at, like_count: s.like_count ?? 0, author: s.author ?? null })),
  } : PROV
  return (
    <Inloggad id={vem === 'utloggad' ? null : vem ? 'prov-annan' : JAG} admin={vem === 'admin'} gillat={['b']}>
      <div className="fo-sida">
        {mork && <Mork />}
        <TradHav
          kategori={{ id: 'teknik-underhall', name: 'Teknik & underhåll' }}
          titel={v.titel}
          lost={v.lost}
          vem={{ namn: v.namn, bild: v.bild, startinlagg: v.startinlagg }}
          datum={formatForumDate(v.datum)}
          oar={oar}
          knappar={<><ForumShareButton url="https://svalla.se/forum" title="Testfall" /><ForumSubscribeButton threadId="prov" /></>}
        />
        <div className="fo-trad">
          <TradFraga body={v.body}>
            <a href="#svara" className="fo-knapp">Svara</a>
            <ForumQuoteButton username="test" body="Testfall" />
            <ForumPostActions postId="prov" threadId="prov" authorId={JAG} initialBody="Testfall" initialTitle="Testfall" isThread categoryId="segling" />
          </TradFraga>
          <ForumPostList posts={v.svar} threadId="prov" bestPostId={v.bast} />
          <div id="svara"><ForumReplyForm threadId="prov" categoryId="segling" utloggad={vem === 'utloggad'} /></div>
          <LasVidare tradar={nara} oar={oar} kategori={{ id: 'segling', name: 'Segling' }} />
        </div>
      </div>
    </Inloggad>
  )
}
