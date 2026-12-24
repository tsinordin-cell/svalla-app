import { NextRequest, NextResponse, after } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAdminClient } from '@/lib/supabase-admin'
import { checkRateLimit } from '@/lib/rateLimit'
import { getUserForumPostCount } from '@/lib/forum'
import { arAllvarligtInnehall } from '@/lib/moderation'
import { fornyaForumsidor } from '@/lib/forumSidor'
import { notifieraOmSvar } from '@/lib/forumNotiser'
// TODO: wrap handlers with withSentrySimple(handler, 'forum/posts') — se src/lib/api-handler.ts


/** POST /api/forum/posts — skapa svar på tråd */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Du måste vara inloggad.' }, { status: 401 })
    }

    // Rate limit: 5 forum-actions per 10 minuter per användare
    const rlKey = `forum:${user.id}`
    if (!(await checkRateLimit(rlKey, 5, 10 * 60 * 1000))) {
      return NextResponse.json({ error: 'Du skriver för snabbt. Vänta en stund.' }, { status: 429 })
    }

    const reqBody = await req.json()
    const { threadId, body } = reqBody

    if (!threadId || typeof threadId !== 'string') {
      return NextResponse.json({ error: 'Ogiltig tråd.' }, { status: 400 })
    }

    const trimBody = (body ?? '').trim()
    if (trimBody.length < 1 || trimBody.length > 10000) {
      return NextResponse.json({ error: 'Ogiltigt svar (1 till 10 000 tecken).' }, { status: 400 })
    }

    // Verifiera att tråden finns och inte är låst
    const { data: thread, error: threadError } = await supabase
      .from('forum_threads')
      .select('id, is_locked, user_id, title, category_id')
      .eq('id', threadId)
      .eq('in_spam_queue', false)
      .single()

    if (threadError || !thread) {
      return NextResponse.json({ error: 'Tråden hittades inte.' }, { status: 404 })
    }
    if (thread.is_locked) {
      return NextResponse.json({ error: 'Tråden är låst.' }, { status: 403 })
    }

    // Spam-kö: om användaren har färre än 3 godkända inlägg totalt
    const approvedCount = await getUserForumPostCount(user.id)
    // Allvarligt innehåll (hatord, uppmaning till självskada eller våld) granskas alltid först
    const inSpamQueue   = approvedCount < 3 || arAllvarligtInnehall(trimBody)

    // Allt som avgör vad som får skrivas är kontrollerat ovan, så servern skriver raden (CLAUDE.md p46).
    const { data: post, error: insertError } = await getAdminClient()
      .from('forum_posts')
      .insert({
        thread_id:     threadId,
        user_id:       user.id,
        body:          trimBody,
        in_spam_queue: inSpamQueue,
      })
      .select('id')
      .single()

    if (insertError || !post) {
      console.error('[forum/posts] insert error:', insertError)
      return NextResponse.json({ error: 'Kunde inte spara svaret.' }, { status: 500 })
    }

    // Tråden och forumets startsida är cachade: svaret ska synas direkt.
    if (!inSpamQueue) fornyaForumsidor({ id: threadId, category_id: thread.category_id })

    // Auto-prenumerera den som svarar
    await supabase.from('forum_subscriptions')
      .upsert({ user_id: user.id, thread_id: threadId }, { onConflict: 'user_id,thread_id', ignoreDuplicates: true })

    // Köade svar notiseras när de godkänns (api/admin/forum).
    // after(): körs klart efter svaret. Ett löst löfte (void) kan avbrytas när funktionen fryses.
    if (!inSpamQueue) {
      after(() => notifieraOmSvar({ skribent: user.id, text: trimBody, trad: thread }))
    }

    return NextResponse.json({
      id:            post.id,
      in_spam_queue: inSpamQueue,
    })
  } catch (err) {
    console.error('[forum/posts] unexpected error:', err)
    return NextResponse.json({ error: 'Serverfel.' }, { status: 500 })
  }
}
