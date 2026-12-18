import type { PlanData, TransitData } from '@/lib/thorkel/motor'
import type { Platskort } from '@/lib/thorkel/platskort'

export type StromSvar = { text: string; followUps: string[]; planData: PlanData | null; transitData: TransitData | null; platskort: Platskort[] }

/**
 * Splittar text till "ord-tokens" — varje token är ett ord plus all efterföljande
 * whitespace fram till nästa ord. Detta bevarar exakt formatering (mellanslag,
 * radbryt, etc) när tokens skarvas ihop på klienten.
 *
 * Exempel: "Hej Tom!\n\nNu kör vi." →
 *   ["Hej ", "Tom!\n\n", "Nu ", "kör ", "vi."]
 */
export function tokenizeForStreaming(text: string): string[] {
  const tokens: string[] = []
  // Match: optional non-whitespace + trailing whitespace (eller bara whitespace om det är ledande)
  const re = /\S+\s*|\s+/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) tokens.push(m[0])
  return tokens
}

/** Hur ofta en tom kommentarsrad skickas medan Thorkel tänker. */
export const HJARTSLAG_MS = 4000

/**
 * Öppnar svaret direkt och håller anslutningen vid liv medan Thorkel tänker (2026-12-13).
 *
 * Förut skickades ingenting förrän hela svaret var klart. Med Sonnet tar det 15–30 sekunder,
 * och på Toms iPhone 22:37 tappades anslutningen under tiden: servern räknade två färdiga svar
 * i thorkel_kostnad, men telefonen visade "Kunde inte nå Thorkel just nu.". Nu går rubrikerna
 * ut på en gång och en SSE-kommentar (": tänker") var fjärde sekund, så att ingen länk på vägen
 * stänger en tyst anslutning. Fel skickas som en händelse { fel } i stället för en HTTP-status.
 */
export function strommaSvar(arbete: () => Promise<StromSvar>, opts: { hjartslagMs?: number; ordPausMs?: number } = {}): Response {
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      let stangd = false
      const skicka = (rad: string) => { if (!stangd) { try { controller.enqueue(encoder.encode(rad)) } catch { stangd = true } } }
      skicka(': tänker\n\n')
      const hjartslag = setInterval(() => skicka(': tänker\n\n'), opts.hjartslagMs ?? HJARTSLAG_MS)
      try {
        const { text, followUps, planData, transitData, platskort } = await arbete()
        clearInterval(hjartslag)
        // Ord-för-ord-stream: ger känslan av att Thorkel pratar, inte slänger ut text.
        // 50 ms mellan ord, längre pauser efter mening och komma för naturlig andning.
        for (const token of tokenizeForStreaming(text)) {
          skicka(`data: ${JSON.stringify({ t: token })}\n\n`)
          const isSentenceEnd = /[.!?][\s]*$/.test(token)
          const isClausePause = /[,;:][\s]*$/.test(token)
          await new Promise(r => setTimeout(r, opts.ordPausMs ?? (isSentenceEnd ? 160 : isClausePause ? 80 : 50)))
        }
        skicka(`data: ${JSON.stringify({ done: true, followUps, planData, transitData, platskort })}\n\n`)
      } catch (e) {
        clearInterval(hjartslag)
        skicka(`data: ${JSON.stringify({ fel: e instanceof Error ? e.message : 'okänt fel' })}\n\n`)
      } finally {
        if (!stangd) { stangd = true; controller.close() }
      }
    },
  })
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}
