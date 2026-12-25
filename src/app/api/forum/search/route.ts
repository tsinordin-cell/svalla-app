import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { checkRateLimit } from '@/lib/rateLimit'
import { BORTTAGEN_TEXT } from '@/lib/forumBorttagen'
import { kastaVidDatabasfel } from '@/lib/databasfel'
import { raknaSvar } from '@/lib/forumAntal'
import { utdrag } from '@/lib/forum-utils'

// PostgREST .or() använder ',' '(' ')' som syntaxseparatorer och '*' som ILIKE-wildcard.
// Användarinput måste sanitas så att en sökterm inte kan bryta ut ur ilike-värdet
// och injicera nya filter (t.ex. q=`a),body.ilike.*x` skulle exponera dolda trådar).
function sanitizeSearchTerm(raw: string): string {
  return raw
    .replace(/[,()]/g, ' ') // separatorer → space
    .replace(/[\\*%]/g, ' ') // wildcards / escape
    .replace(/\s+/g, ' ')
    .trim()
}

/** GET /api/forum/search?q=... — sök i forum-trådar */
export async function GET(req: NextRequest) {
  try {
    const rawQ = req.nextUrl.searchParams.get('q')?.trim() ?? ''
    const q = sanitizeSearchTerm(rawQ)
    if (q.length < 2) {
      return NextResponse.json({ results: [] })
    }

    // Per-IP rate limit: 30 sökningar/minut. Skraping av forum-body via blind
    // search är annars trivialt (ingen auth krävs för läsning).
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'unknown'
    if (!(await checkRateLimit(`forum-search:${ip}`, 30, 60_000))) {
      return NextResponse.json({ error: 'För många sökningar. Vänta en stund.' }, { status: 429 })
    }

    const supabase = await createServerSupabaseClient()
    const pattern = `%${q}%`

    const { data, error } = await supabase
      .from('forum_threads')
      .select('id, category_id, title, body, created_at, user_id')
      .eq('in_spam_queue', false)
      .neq('title', BORTTAGEN_TEXT)
      .or(`title.ilike.${pattern},body.ilike.${pattern}`)
      .order('last_reply_at', { ascending: false })
      .limit(20)
    kastaVidDatabasfel(error, 'forum_threads')

    if (!data || data.length === 0) {
      return NextResponse.json({ results: [] })
    }

    // Enrich with author usernames
    const userIds = [...new Set(data.map(t => t.user_id))].filter((id): id is string => !!id)
    const [{ data: users }, svar] = await Promise.all([
      userIds.length > 0 ? supabase.from('users').select('id, username').in('id', userIds) : Promise.resolve({ data: [] }),
      raknaSvar(supabase, data.map(t => t.id)),
    ])
    const umap = new Map((users ?? []).map((u: { id: string; username: string }) => [u.id, u.username]))

    const results = data.map(t => ({
      id:          t.id,
      category_id: t.category_id,
      title:       t.title,
      // Snippat utdrag runt sökordet
      excerpt: snippet(utdrag(t.body), q),
      reply_count: svar.get(t.id) ?? 0,
      created_at:  t.created_at,
      author:      umap.get(t.user_id) ?? null,
    }))

    return NextResponse.json({ results })
  } catch (err) {
    // Ett fel är inte "inga träffar": sidan ska kunna säga att sökningen inte gick (CLAUDE.md p34).
    console.error('[forum/search] error:', err)
    return NextResponse.json({ error: 'Sökningen gick inte att göra just nu. Försök igen om en stund.' }, { status: 503 })
  }
}

/** Returnerar ett ~120-teckens utdrag runt sökordet */
function snippet(text: string, query: string, maxLen = 120): string {
  const lower = text.toLowerCase()
  const idx   = lower.indexOf(query.toLowerCase())
  if (idx === -1) return text.slice(0, maxLen) + (text.length > maxLen ? '…' : '')
  const start = Math.max(0, idx - 40)
  const end   = Math.min(text.length, idx + query.length + 80)
  return (start > 0 ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '')
}
