export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { logger } from '@/lib/logger'
import { svaraThorkel, ThorkelApiFel, type PlanData, type TransitData, type ThorkelMeddelande } from '@/lib/thorkel/motor'
import type { Platskort } from '@/lib/thorkel/platskort'
import { getAdminClient } from '@/lib/supabase-admin'
import { raknaKostnad, varnaKreditSlut, arKreditFel } from '@/lib/thorkel/kostnadsvakt'

/**
 * Thorkels API. Systemprompten, verktygen och samtalet med Anthropic ligger i
 * src/lib/thorkel/motor.ts sedan 2026-12-12, så att testbatteriet kör exakt samma kod.
 * Här: inloggning, hastighetsgräns, användarens turer och strömningen till klienten.
 */
export type { PlanData, TransitData, Platskort }

/**
 * Splittar text till "ord-tokens" — varje token är ett ord plus all efterföljande
 * whitespace fram till nästa ord. Detta bevarar exakt formatering (mellanslag,
 * radbryt, etc) när tokens skarvas ihop på klienten.
 *
 * Exempel: "Hej Tom!\n\nNu kör vi." →
 *   ["Hej ", "Tom!\n\n", "Nu ", "kör ", "vi."]
 */
function tokenizeForStreaming(text: string): string[] {
  const tokens: string[] = []
  // Match: optional non-whitespace + trailing whitespace (eller bara whitespace om det är ledande)
  const re = /\S+\s*|\s+/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) tokens.push(m[0])
  return tokens
}

function makeStream(text: string, followUps: string[], planData: PlanData | null, transitData: TransitData | null = null, platskort: Platskort[] = []): Response {
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      // Thorkel "tänker" innan första ordet — 380 ms startpaus (han röker på pipan).
      await new Promise(r => setTimeout(r, 380))

      // Ord-för-ord-stream: ger känslan av att Thorkel pratar, inte slänger ut text.
      // 50 ms mellan ord ger en lugn berättartakt — som en gammal skeppare som
      // tar god tid på sig. Längre pauser efter mening-slut och komma för
      // naturlig andning.
      const tokens = tokenizeForStreaming(text)
      for (const token of tokens) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ t: token })}\n\n`))
        // Pauser baserat på interpunktion — han hämtar andan.
        const isSentenceEnd = /[.!?][\s]*$/.test(token)        // 160 ms — andning
        const isClausePause  = /[,;:][\s]*$/.test(token)       // 80 ms — komma-paus
        const delay = isSentenceEnd ? 160 : isClausePause ? 80 : 50
        await new Promise(r => setTimeout(r, delay))
      }
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true, followUps, planData, transitData, platskort })}\n\n`))
      controller.close()
    },
  })
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'X-Accel-Buffering': 'no',
    },
  })
}


export async function POST(req: NextRequest) {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cs: { name: string; value: string; options?: object }[]) =>
          cs.forEach(({ name, value, options }) => cookieStore.set(name, value, options ?? {})),
      },
    }
  )
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { checkRateLimit } = await import('@/lib/rateLimit')
  if (!(await checkRateLimit(`guide:${user.id}`, 10, 60_000))) {
    return NextResponse.json({ error: 'För många förfrågningar. Vänta en stund.' }, { status: 429 })
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'ANTHROPIC_API_KEY saknas i .env.local' }, { status: 500 })
  }

  let data: unknown
  try {
    data = await req.json()
  } catch {
    return NextResponse.json({ error: 'Ogiltig JSON i request body' }, { status: 400 })
  }

  const { messages } = data as { messages?: unknown }
  if (!messages || !Array.isArray(messages)) {
    return NextResponse.json({ error: 'messages krävs och måste vara array' }, { status: 400 })
  }

  // Sanitize messages — strip any extra frontend fields before sending to Anthropic
  const cleanMessages: ThorkelMeddelande[] = (messages as Array<{ role?: unknown; content?: unknown }>)
    .filter(m => m.role === 'user' || m.role === 'assistant')
    .map(m => ({ role: m.role as 'user' | 'assistant', content: typeof m.content === 'string' ? m.content : '' }))

  // Fetch user's last 5 trips for personalized context
  const { data: recentTrips } = await supabase
    .from('trips')
    // RÄTTAT 2026-09-29: kolumnen title finns inte i trips (heter caption).
    // Frågan gav fel → recentTrips null → Thorkel har aldrig sett någons turer.
    .select('caption, location_name, distance, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5)

  let tripCtx = ''
  if (recentTrips && recentTrips.length > 0) {
    tripCtx = '=== ANVÄNDARENS SENASTE TURER (använd för personalisering) ===\n' +
      (recentTrips as Array<{ caption?: string | null; location_name?: string | null; distance?: number | null }>)
        .map(t => `- ${t.caption ?? 'Namnlös tur'}${t.location_name ? `, ${t.location_name}` : ''}${t.distance != null ? ` (${Math.round(t.distance)} NM)` : ''}`)
        .join('\n') +
      '\nOm relevant: referera till deras tidigare turer när du ger råd.'
  }

  try {
    const svar = await svaraThorkel({ messages: cleanMessages, supabase, apiKey, tripCtx })
    await raknaKostnad(getAdminClient(), svar.modell, svar.anvandning, logger)
    if (svar.struket.length > 0) {
      logger.warn('guide', 'öppettider strukna ur svaret', { antal: svar.struket.length })
    }
    return makeStream(svar.text, svar.followUps, svar.planData, svar.transitData, svar.platskort)
  } catch (error) {
    if (error instanceof ThorkelApiFel) {
      logger.error('guide', 'Anthropic API error', { status: error.status, steg: error.steg, body: error.body.substring(0, 200) })
      if (arKreditFel(error.body)) await varnaKreditSlut(getAdminClient(), logger)
      return NextResponse.json({ error: 'Anthropic API fel' }, { status: 500 })
    }
    logger.error('guide', 'unhandled exception', { error: String(error) })
    return NextResponse.json({ error: 'Nätverksfel: kunde inte nå Anthropic API' }, { status: 500 })
  }
}
