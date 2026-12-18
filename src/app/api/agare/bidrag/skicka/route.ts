import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/supabase-admin'
import { checkRateLimit } from '@/lib/rateLimit'
import { klientIp } from '@/lib/klientIp'
import { sendAdminEmail } from '@/lib/email'
import {
  AGAR_BUCKET, arUuid, byggText, giltigEpost, giltigaSokvagar, rensaText, UTKAST_GILTIGT_MS,
} from '@/lib/agarBidrag'

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

/**
 * POST /api/agare/bidrag/skicka { id, omStallet, sasong, namn, epost, fotograf, bilder }
 *
 * Gör utkastet till ett inskickat bidrag. Bara bilder som faktiskt ligger i
 * bucketen under bidragets mapp räknas. Teamet får ett mejl till info@svalla.se.
 */
export async function POST(request: Request) {
  if (!(await checkRateLimit(`agare-skicka:${klientIp(request)}`, 10, 60 * 60 * 1000))) {
    return NextResponse.json({ error: 'För många försök. Prova igen om en stund.' }, { status: 429 })
  }
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Ogiltig förfrågan' }, { status: 400 })
  }
  const { id } = body
  if (!arUuid(id)) return NextResponse.json({ error: 'Ogiltig förfrågan' }, { status: 400 })

  const db = getAdminClient()
  const { data: rad } = await db
    .from('agar_bidrag')
    .select('id, place_id, status, created_at, restaurants(name, slug)')
    .eq('id', id)
    .maybeSingle()
  if (!rad || rad.status !== 'utkast' || Date.now() - new Date(rad.created_at).getTime() > UTKAST_GILTIGT_MS) {
    return NextResponse.json({ error: 'Formuläret har gått ut. Ladda om sidan och prova igen.' }, { status: 410 })
  }

  // Lita inte på klientens lista: jämför med det som faktiskt finns i mappen.
  const begarda = giltigaSokvagar(id, body.bilder)
  const { data: filer } = await db.storage.from(AGAR_BUCKET).list(id)
  const finns = new Set((filer ?? []).map(f => `${id}/${f.name}`))
  const bilder = begarda.filter(p => finns.has(p))

  const text = byggText(body.omStallet, body.sasong)
  if (!text && bilder.length === 0) {
    return NextResponse.json({ error: 'Lägg till minst en bild eller några rader.' }, { status: 400 })
  }
  const epost = giltigEpost(body.epost)
  if (!epost) return NextResponse.json({ error: 'Skriv en e-postadress så att vi kan svara er.' }, { status: 400 })
  const namn = rensaText(body.namn, 120)
  const fotograf = rensaText(body.fotograf, 120)

  const { error } = await db.from('agar_bidrag').update({
    status: 'ny', text, bilder, namn, epost, fotograf, skickad_at: new Date().toISOString(),
  }).eq('id', id).eq('status', 'utkast')
  if (error) {
    console.error('[agare/bidrag/skicka]', error)
    return NextResponse.json({ error: 'Kunde inte skicka. Prova igen.' }, { status: 500 })
  }
  await db.from('agar_handelser').insert({ place_id: rad.place_id, handelse: 'skickad' })

  const plats = (Array.isArray(rad.restaurants) ? rad.restaurants[0] : rad.restaurants) as { name?: string; slug?: string } | null
  const platsNamn = plats?.name ?? 'okänd plats'
  const bas = process.env.NEXT_PUBLIC_SITE_URL || 'https://svalla.se'
  await sendAdminEmail({
    subject: `Nytt från ${platsNamn}: ${bilder.length} bilder${text ? ' och text' : ''}`,
    html: `<p><strong>${esc(platsNamn)}</strong> har skickat in till sin profil.</p>
<p>${bilder.length} bilder${text ? ', text' : ''}. Från ${esc(namn ?? 'namn saknas')} (${esc(epost)}).</p>
<p><a href="${bas}/admin/agarbidrag">Gå igenom i admin</a>${plats?.slug ? ` · <a href="${bas}/upptack/${encodeURIComponent(plats.slug)}">Platssidan</a>` : ''}</p>
<p style="color:#667">Inget publiceras förrän någon i teamet har lagt in det.</p>`,
  }).catch(() => undefined)

  return NextResponse.json({ ok: true })
}
