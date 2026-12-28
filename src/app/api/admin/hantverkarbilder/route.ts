export const dynamic = 'force-dynamic'

import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { HANTVERKARE } from '@/app/o/hantverkare-data'
import { adminRad } from '@/lib/adminRad'
import { bildFormat } from '@/lib/bildMetadata'
import { omritad } from '@/lib/hantverkarBildfil'
import { HANTVERKARBILDER_TAG } from '@/lib/hantverkarBilderData'
import { lasUppgifter, nySokvag, tillPost, type Bildrad, type Bildtyp } from '@/lib/hantverkarBildRegler'
import { logger } from '@/lib/logger'
import { getAdminClient } from '@/lib/supabase-admin'
import { createServerSupabaseClient } from '@/lib/supabase-server'

/**
 * POST /api/admin/hantverkarbilder
 *   formulär { slug, typ, fil, alt, foto, fokus, ja }          ny bild eller logga på företagets kort
 *   JSON     { id, atgard: 'andra', alt, foto, fokus, ja }     ändrar uppgifterna
 *   JSON     { id, atgard: 'dolj' | 'visa' }                   tar bort från kortet, eller visar igen
 *
 * Inget raderas och inget skrivs över: varje fil får ett nytt namn (upsert: false), och en bild som
 * tas bort från kortet ligger kvar i Storage. Kräver inloggad admin.
 */
const KOLUMNER = 'id, slug, typ, sokvag, alt, foto, fokus, ja_datum, dold_at, skapad_at'
const MAX_BYTES = 4 * 1024 * 1024
const nej = (error: string, status: number) => NextResponse.json({ error }, { status })

function fornya(slug: string) {
  revalidateTag(HANTVERKARBILDER_TAG)
  for (const o of HANTVERKARE.find(h => h.slug === slug)?.oar ?? []) {
    revalidatePath(`/o/${o}`)
    revalidatePath(`/o/${o}/hantverkare`)
  }
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Du är inte inloggad. Logga in och försök igen.' }, { status: 401 })
  const { data: rad } = await adminRad(supabase)
  if (!rad?.is_admin) return NextResponse.json({ error: 'Bara för teamet' }, { status: 403 })
  const db = getAdminClient()

  if (request.headers.get('content-type')?.startsWith('application/json')) {
    let b: Record<string, unknown>
    try { b = (await request.json()) as Record<string, unknown> } catch { return nej('Ogiltig förfrågan', 400) }
    if (typeof b.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(b.id)) return nej('Ogiltig förfrågan', 400)
    const { data: finns, error: lasfel } = await db.from('hantverkarbilder').select('id, slug, typ').eq('id', b.id).maybeSingle()
    if (lasfel) return nej('Kunde inte läsa bilden. Försök igen.', 500)
    if (!finns) return nej('Bilden finns inte', 404)

    let andring: Record<string, unknown>
    if (b.atgard === 'dolj' || b.atgard === 'visa') {
      andring = { dold_at: b.atgard === 'dolj' ? new Date().toISOString() : null }
    } else if (b.atgard === 'andra') {
      const svar = lasUppgifter(finns.typ as Bildtyp, b)
      if ('fel' in svar) return nej(svar.fel, 400)
      andring = svar.uppgifter
    } else return nej('Okänd åtgärd', 400)

    const { data, error } = await db.from('hantverkarbilder').update(andring).eq('id', b.id).select(KOLUMNER).single()
    if (error || !data) return nej('Kunde inte spara. Försök igen.', 500)
    fornya(finns.slug as string)
    return NextResponse.json({ post: tillPost(data as Bildrad) })
  }

  let f: FormData
  try { f = await request.formData() } catch { return nej('Ogiltig förfrågan', 400) }
  const slug = f.get('slug'), typ = f.get('typ'), fil = f.get('fil')
  if (typ !== 'bild' && typ !== 'logga') return nej('Ogiltig förfrågan', 400)
  if (typeof slug !== 'string' || !HANTVERKARE.some(h => h.slug === slug)) return nej('Företaget finns inte i registret', 404)
  const svar = lasUppgifter(typ, { alt: f.get('alt'), foto: f.get('foto'), fokus: f.get('fokus') ?? 50, ja: f.get('ja') })
  if ('fel' in svar) return nej(svar.fel, 400)
  if (!(fil instanceof File) || fil.size === 0) return nej('Välj en fil först.', 400)
  if (fil.size > MAX_BYTES) return nej('Filen är för stor.', 400)
  const original = Buffer.from(await fil.arrayBuffer())
  if (!['jpeg', 'png', 'webp'].includes(bildFormat(original) ?? '')) return nej('Den filen går inte att läsa som bild. Välj JPG eller PNG.', 400)

  let klar: Buffer
  try { klar = await omritad(typ, original) } catch { return nej('Den filen går inte att läsa som bild. Välj JPG eller PNG.', 400) }

  const sokvag = nySokvag(slug, typ, randomBytes(5).toString('hex'))
  const { error: uppfel } = await db.storage.from('images').upload(sokvag, klar, {
    upsert: false, contentType: typ === 'bild' ? 'image/jpeg' : 'image/webp', cacheControl: '31536000',
  })
  if (uppfel) {
    logger.error('hantverkarbilder', 'uppladdning', { error: uppfel.message, sokvag })
    return nej('Filen gick inte att ladda upp. Försök igen.', 500)
  }
  const { data, error } = await db.from('hantverkarbilder')
    .insert({ slug, typ, sokvag, ...svar.uppgifter, skapad_av: user.id }).select(KOLUMNER).single()
  if (error || !data) {
    logger.error('hantverkarbilder', 'raden sparades inte, filen ligger kvar utan rad', { error: error?.message, sokvag })
    return nej('Filen kom fram men kunde inte kopplas till kortet. Försök igen.', 500)
  }
  fornya(slug)
  return NextResponse.json({ post: tillPost(data as Bildrad) })
}
