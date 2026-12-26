import { NextRequest, NextResponse } from 'next/server'
import { createPublicSupabaseClient } from '@/lib/supabase-server'
import { checkRateLimit } from '@/lib/rateLimit'
import { hittaIForumet } from '@/lib/forumHitta'

/**
 * GET /api/forum/search?q=... — sök bland forumets frågor och svar.
 * &liknande=1 ger högst tre frågor som redan finns, medan någon skriver en ny.
 * Orden görs om till egna mönster i forumSok.ts (monster), så att en sökning aldrig kan ändra databasfrågan.
 */
export async function GET(req: NextRequest) {
  try {
    const q = (req.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 200)
    if (q.length < 2) return NextResponse.json({ results: [], narmast: false, oar: [] })

    // Per IP: ingen inloggning krävs för att läsa, så utan gräns går hela forumet att tömma via sökningen.
    const liknande = req.nextUrl.searchParams.get('liknande') === '1'
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown'
    if (!(await checkRateLimit(`forum-search:${ip}`, 40, 60_000))) {
      return NextResponse.json({ error: 'För många sökningar. Vänta en stund.' }, { status: 429 })
    }
    return NextResponse.json(await hittaIForumet(createPublicSupabaseClient(), q, liknande))
  } catch (err) {
    // Ett fel är inte "inga träffar": sidan ska kunna säga att sökningen inte gick (CLAUDE.md p34).
    console.error('[forum/search] error:', err)
    return NextResponse.json({ error: 'Sökningen gick inte att göra just nu. Försök igen om en stund.' }, { status: 503 })
  }
}
