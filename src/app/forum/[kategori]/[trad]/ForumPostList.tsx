'use client'
import { useState } from 'react'
import ForumLikeButton from './ForumLikeButton'
import ForumQuoteButton from './ForumQuoteButton'
import ForumPostActions from './ForumPostActions'
import BestAnswerButton from './BestAnswerButton'
import ForumSortering from './ForumSortering'
import { Avatar, SvarHuvud } from './TradHav'
import { useForumViewer } from './ForumViewer'
import { renderForumBody } from '@/lib/forum-render'
import { antalSvar } from '@/lib/forum-utils'
import { arRedaktionellt } from '@/lib/redaktionellt'
import type { ForumSort } from '@/lib/forum'

/**
 * Trådens svarslista — klientkomponent med inläggen som DATA, inte som
 * färdiga server-slots.
 *
 * VARFÖR (2026-08-02): sorteringen (?sort=) lästes tidigare via searchParams
 * på servern och ändrade datats ordning i getPostsByThread. Att läsa
 * searchParams tvingar dynamisk rendering (samma fälla som ?tab= på
 * /u/[username], PR #37) — så själva sorteringsvalet gjorde att varje
 * forumtråd renderades om för varje besökare.
 *
 * Sortering är en ren omordning av data som redan är hämtad, så den hör
 * hemma här: servern skickar inläggen EN gång (sorterade äldst-först, samma
 * för alla → cachebar HTML, och klientkomponenter serverrenderas så
 * innehållet ligger i den statiska HTML:en för både besökare och Google),
 * och klienten ordnar om lokalt utan navigering. Sorteringslogiken speglar
 * getPostsByThread: hjälpsamma = likes desc sedan tid, bästa svar alltid
 * först utom vid "nyast".
 */

export type PostData = {
  id: string
  user_id: string
  body: string
  created_at: string
  like_count: number
  author: { username: string; avatar: string | null } | null
}

function sortera(posts: PostData[], sort: ForumSort, bestPostId: string | null): PostData[] {
  const ut = [...posts]
  if (sort === 'nyast') {
    ut.sort((a, b) => b.created_at.localeCompare(a.created_at))
    return ut // vid "nyast" lyfts bästa svar inte — samma som serverlogiken
  }
  if (sort === 'hjalpsamma') {
    ut.sort((a, b) => (b.like_count ?? 0) - (a.like_count ?? 0) || a.created_at.localeCompare(b.created_at))
  } else {
    ut.sort((a, b) => a.created_at.localeCompare(b.created_at))
  }
  if (bestPostId) {
    const idx = ut.findIndex(p => p.id === bestPostId)
    if (idx > 0) {
      const [best] = ut.splice(idx, 1)
      if (best) ut.unshift(best)
    }
  }
  return ut
}

export default function ForumPostList({
  posts,
  threadId,
  bestPostId,
  stangd = false,
}: {
  posts: PostData[]
  threadId: string
  bestPostId: string | null
  /** Tråden tar inte emot svar, så det finns inget att citera till. */
  stangd?: boolean
}) {
  const { isThreadOwner } = useForumViewer()
  // Utgångsläget måste matcha serverns rendering ('aldst'), annars
  // hydreringsfel — samma princip som ProfileTabs.
  const [sort, setSort] = useState<ForumSort>('aldst')
  const sorterade = sortera(posts, sort, bestPostId)
  // Numret följer svaret oavsett sortering, så att "svar #2" alltid är samma svar.
  const nummer = new Map([...posts].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((p, i) => [p.id, i + 1]))

  if (posts.length === 0) return null

  return (
    <section aria-labelledby="fo-svaren">
      <div className="fo-h fo-h--trad">
        <h2 id="fo-svaren">{antalSvar(posts.length)}</h2>
        {posts.length > 1 && <ForumSortering current={sort} onChange={setSort} />}
      </div>

      <ol className="fo-svar">
        {sorterade.map(post => {
          const isBest = bestPostId === post.id
          const namn = post.author?.username ?? null
          return (
            <li key={post.id} id={`post-${post.id}`} className={isBest ? 'fo-svar--bast' : undefined}>
              <Avatar namn={namn} bild={post.author?.avatar ?? null} svalla={arRedaktionellt(post.user_id)} />
              <div className="fo-svar-in">
                {isBest && (
                  <div className="fo-bast">
                    <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6L9 17L4 12" /></svg>
                    Bästa svar
                    {isThreadOwner && <BestAnswerButton threadId={threadId} postId={post.id} isBest />}
                  </div>
                )}
                <SvarHuvud namn={namn} datum={post.created_at} startinlagg={arRedaktionellt(post.user_id)} nummer={nummer.get(post.id) ?? 0} id={post.id} />
                <div className="fo-text">{renderForumBody(post.body)}</div>
                <div className="fo-atgarder">
                  <ForumLikeButton postId={post.id} initialCount={post.like_count ?? 0} />
                  {!stangd && <ForumQuoteButton username={namn ?? 'Okänd'} body={post.body} />}
                  {isThreadOwner && !isBest && <BestAnswerButton threadId={threadId} postId={post.id} isBest={false} />}
                  <ForumPostActions postId={post.id} authorId={post.user_id} authorName={namn} initialBody={post.body} />
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
