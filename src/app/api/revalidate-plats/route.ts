import { revalidatePath, revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { checkRateLimit } from '@/lib/rateLimit'
import { adminRad } from '@/lib/adminRad'
import {
  PLATS_LISTA_TAG,
  platsIdTag,
  platsSlugTag,
} from '@/lib/platsSidaData'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * POST /api/revalidate-plats
 * Body: { placeId: string }
 *
 * Tömmer den publika cachen för en platssida efter omdöme eller admin-ändring.
 * Kräver inloggning. En vanlig användare får bara tömma en plats hen nyss
 * lämnat omdöme på. Admin får tömma vilken plats som helst.
 */
export async function POST(req: Request) {
  let userId: string
  let supabase
  try {
    supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    userId = user.id
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!(await checkRateLimit(`revalidate-plats:${userId}`, 60, 60_000))) {
    return NextResponse.json({ error: 'För många förfrågningar' }, { status: 429 })
  }

  let placeId: string | undefined
  try {
    const body = await req.json() as { placeId?: unknown }
    if (typeof body?.placeId === 'string' && UUID.test(body.placeId)) placeId = body.placeId
  } catch {
    /* ogiltig body */
  }
  if (!placeId) return NextResponse.json({ error: 'Ogiltig plats' }, { status: 400 })

  const { data: admin } = await adminRad(supabase)
  if (!admin?.is_admin) {
    const { data: eget } = await supabase
      .from('reviews')
      .select('id')
      .eq('place_id', placeId)
      .eq('user_id', userId)
      .maybeSingle()
    if (!eget) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { data: plats } = await supabase
    .from('restaurants')
    .select('id, slug')
    .eq('id', placeId)
    .maybeSingle()

  revalidateTag(platsIdTag(placeId))
  revalidateTag(PLATS_LISTA_TAG)
  revalidatePath(`/upptack/${placeId}`)
  if (plats?.slug) {
    revalidateTag(platsSlugTag(plats.slug))
    revalidatePath(`/upptack/${plats.slug}`)
  }

  return NextResponse.json({ revalidated: true })
}
