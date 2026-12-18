/**
 * Behörighet för cron-rutterna (2026-09-29).
 *
 * FYND: /api/email/cron och /api/notifications/social-visits godkände alla
 * anrop vars User-Agent innehöll "vercel-cron". User-Agent sätts av klienten,
 * så vem som helst kunde starta utskicken med
 *   curl -A vercel-cron https://svalla.se/api/email/cron
 * (RESONERAT, inte provat — ett prov hade skickat riktiga mejl.)
 *
 * Vercel skickar automatiskt "Authorization: Bearer <CRON_SECRET>" till
 * cron-rutter när miljövariabeln CRON_SECRET finns. Därför:
 *  - Finns CRON_SECRET: bara rätt Bearer släpps in. User-Agent räcker inte.
 *  - Saknas CRON_SECRET: det gamla beteendet ligger kvar (annars slutar
 *    cronen gå), men varje anrop loggar en varning. Att sätta CRON_SECRET i
 *    Vercel är en bestående inställning och kräver Toms ja (regel 6).
 *
 * Jämförelsen är tidsäker (timingSafeEqual). `!==` läcker var strängarna
 * skiljer sig. Samma hjälp används av admin- och backfill-rutterna.
 */
import { timingSafeEqual } from 'node:crypto'

/**
 * Jämför två strängar utan att tiden visar var de skiljer sig.
 * timingSafeEqual kastar om längden skiljer sig, därför kontrolleras den först
 * (samma mönster som src/lib/avregistrering.ts).
 */
export function hemlighetStammer(given: string, expected: string): boolean {
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

/** Sant bara när headern är exakt "Bearer <secret>". Utan secret: falskt. */
export function bearerArHemlighet(
  authorization: string | null | undefined,
  secret: string | null | undefined,
): boolean {
  if (!secret) return false
  return hemlighetStammer(authorization ?? '', `Bearer ${secret}`)
}

export function cronBehorig(req: Request, secret: string | undefined = process.env.CRON_SECRET): boolean {
  const auth = req.headers.get('authorization') || ''
  if (secret) return bearerArHemlighet(auth, secret)
  const ua = (req.headers.get('user-agent') || '').toLowerCase()
  const ok = ua.includes('vercel-cron')
  if (ok) console.warn('[cron] CRON_SECRET saknas: anropet släpptes in på User-Agent, som går att förfalska')
  return ok
}
