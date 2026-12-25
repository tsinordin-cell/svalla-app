/**
 * /api/forum/mejl: stäng av mejlen om svar i forumet, utan inloggning (2026-12-25).
 *
 * GET  visar valet och ändrar ingenting. Säkerhetsfilter i mejlprogram öppnar länkar i förväg och
 *      skulle annars stänga av åt folk (samma skäl som i /api/email/unsubscribe).
 * POST stänger av: knapparna på sidan, eller mejlprogrammets egen avregistreringsknapp
 *      (RFC 8058, ett tryck), som stänger av alla mejl om svar.
 * Svallas andra mejl och notiserna på Svalla påverkas inte.
 */
import { NextRequest } from 'next/server'
import { getAdminClient } from '@/lib/supabase-admin'
import { kodStammer } from '@/lib/forumMejlText'
import { avstangt, felLank, valsida } from '@/lib/forumMejlSidor'
import { sida } from '@/lib/mejlsida'

export const dynamic = 'force-dynamic'

function tolka(req: NextRequest): { user: string; trad: string } | null {
  const q = req.nextUrl.searchParams
  const user = q.get('u'), trad = q.get('d')
  return kodStammer('stang', user, trad, q.get('k')) ? { user: user!, trad: trad! } : null
}

export async function GET(req: NextRequest) {
  return tolka(req) ? sida(200, valsida()) : sida(400, felLank())
}

export async function POST(req: NextRequest) {
  const vem = tolka(req)
  if (!vem) return sida(400, felLank())
  const val = await req.formData().then(f => f.get('val'), () => null)
  // Utan val är det mejlprogrammets egen knapp: alla mejl om svar stängs av.
  const bara = val === 'diskussion' || val === 'pa-diskussion'
  const pa = val === 'pa-diskussion' || val === 'pa-alla'
  const { error } = await getAdminClient().rpc('forummejl_val', { p_user: vem.user, p_thread: bara ? vem.trad : null, p_pa: pa })
  if (error) {
    console.error('[forum/mejl]', error)
    return sida(500, { title: 'Något gick fel', heading: 'Det gick inte att spara', body: '<p>Försök igen om en stund, eller skriv till info@svalla.se så ordnar vi det.</p>' })
  }
  return sida(200, avstangt(bara, pa))
}
