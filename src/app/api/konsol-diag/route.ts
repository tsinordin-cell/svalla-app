/**
 * TILLFÄLLIG DIAGNOS (2026-12-10, tas bort innan något går live).
 *
 * Med ?konsol=1 skickar sidan (skriptet i app/layout.tsx) webbläsarens
 * varningar och fel hit, och de skrivs i Vercel-loggarna med prefix [konsol].
 * Granskningens webbläsare visar inte konsolen, så det här är vägen att läsa den.
 *
 * - Svarar bara i förhandsvisningar; i produktion gör den ingenting.
 * - Sparar ingenting, kroppen kapas vid 8 kB, delningsnycklar tas bort.
 */
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const MAX = 8 * 1024

function tomt() {
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  if (process.env.VERCEL_ENV === 'production') return tomt()
  let text = ''
  try {
    text = (await req.text()).slice(0, MAX)
  } catch {
    return tomt()
  }
  text = text.replace(/(_vercel_share|token|code)=[^&\s'"]+/gi, '$1=…')
  for (let i = 0; i < text.length; i += 3500) console.warn('[konsol] ' + text.slice(i, i + 3500))
  return tomt()
}
