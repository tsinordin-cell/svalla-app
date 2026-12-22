export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { PLATS_LISTA_TAG, platsIdTag, platsSlugTag } from '@/lib/platsSidaData'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAdminClient } from '@/lib/supabase-admin'
import { adminRad } from '@/lib/adminRad'
import { AGAR_BUCKET, arUuid, giltigaSokvagar } from '@/lib/agarBidrag'

/**
 * POST /api/admin/agarbidrag
 *   { bidragId, atgard: 'publicera', path, toppbild }  lägger en bild på platssidan
 *   { bidragId, atgard: 'hanterad' }                   markerar bidraget som klart
 *
 * Bilden kopieras från den privata bucketen till den publika 'images'
 * (places/<platsens id>/agare-<bidrag>-<nr>.jpg) och får en rad i
 * place_photos med fotografen som byline. Kräver inloggad admin.
 */
export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Inte inloggad' }, { status: 401 })
  const { data: rad } = await adminRad(supabase)
  if (!rad?.is_admin) return NextResponse.json({ error: 'Bara för teamet' }, { status: 403 })

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Ogiltig förfrågan' }, { status: 400 })
  }
  const { bidragId, atgard } = body
  if (!arUuid(bidragId)) return NextResponse.json({ error: 'Ogiltigt bidrag' }, { status: 400 })

  const db = getAdminClient()
  const { data: bidrag } = await db
    .from('agar_bidrag')
    .select('id, place_id, bilder, fotograf, restaurants(name, slug)')
    .eq('id', bidragId)
    .maybeSingle()
  if (!bidrag) return NextResponse.json({ error: 'Bidraget finns inte' }, { status: 404 })
  const plats = (Array.isArray(bidrag.restaurants) ? bidrag.restaurants[0] : bidrag.restaurants) as { name?: string; slug?: string } | null

  if (atgard === 'hanterad') {
    const { error } = await db.from('agar_bidrag')
      .update({ status: 'hanterad', hanterad_at: new Date().toISOString(), hanterad_av: user.id })
      .eq('id', bidragId)
    if (error) return NextResponse.json({ error: 'Kunde inte spara' }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  if (atgard !== 'publicera') return NextResponse.json({ error: 'Okänd åtgärd' }, { status: 400 })
  const [path] = giltigaSokvagar(bidragId, [body.path])
  if (!path || !(bidrag.bilder as string[]).includes(path)) {
    return NextResponse.json({ error: 'Bilden hör inte till bidraget' }, { status: 400 })
  }
  const toppbild = body.toppbild === true

  const { data: fil, error: hamtFel } = await db.storage.from(AGAR_BUCKET).download(path)
  if (hamtFel || !fil) return NextResponse.json({ error: 'Kunde inte läsa bilden' }, { status: 500 })

  const mal = `places/${bidrag.place_id}/agare-${path.replace('/', '-')}`
  const { error: uppFel } = await db.storage.from('images').upload(mal, fil, {
    contentType: 'image/jpeg', upsert: true, cacheControl: '31536000',
  })
  if (uppFel) return NextResponse.json({ error: 'Kunde inte publicera bilden' }, { status: 500 })
  const url = db.storage.from('images').getPublicUrl(mal).data.publicUrl

  const { data: finns } = await db.from('place_photos').select('id').eq('place_id', bidrag.place_id).eq('source_ref', path).maybeSingle()
  if (!finns) {
    if (toppbild) await db.from('place_photos').update({ is_hero: false }).eq('place_id', bidrag.place_id)
    const { count } = await db.from('place_photos').select('id', { count: 'exact', head: true }).eq('place_id', bidrag.place_id)
    const { error } = await db.from('place_photos').insert({
      place_id: bidrag.place_id,
      url,
      source: 'agare',
      source_ref: path,
      credit: (bidrag.fotograf as string | null) || plats?.name || null,
      sort_order: toppbild ? -1 : (count ?? 0),
      is_hero: toppbild,
      uploaded_by: user.id,
    })
    if (error) return NextResponse.json({ error: 'Kunde inte spara bilden på platsen' }, { status: 500 })
  }

  if (bidrag.place_id) revalidateTag(platsIdTag(String(bidrag.place_id)))
  revalidateTag(PLATS_LISTA_TAG)
  if (plats?.slug) {
    revalidateTag(platsSlugTag(plats.slug))
    revalidatePath(`/upptack/${plats.slug}`)
  }
  if (bidrag.place_id) revalidatePath(`/upptack/${bidrag.place_id}`)
  return NextResponse.json({ ok: true, url })
}
