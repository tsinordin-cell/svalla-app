import type { Metadata } from 'next'
import Link from 'next/link'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { AGAR_BUCKET } from '@/lib/agarBidrag'
import AgarBidragAtgarder from './AgarBidragAtgarder'

export const metadata: Metadata = {
  title: 'Ägarnas bidrag: Admin',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

type Rad = {
  id: string
  status: 'ny' | 'hanterad'
  namn: string | null
  epost: string | null
  text: string | null
  bilder: string[]
  fotograf: string | null
  skickad_at: string
  restaurants: { name: string; slug: string | null } | null
}

const DAGAR = 60

function datum(iso: string) {
  return new Date(iso).toLocaleString('sv-SE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Stockholm' })
}

/**
 * /admin/agarbidrag (2026-12-14)
 *
 * Det ägarna skickar in från rutan på platssidan (?fran=mejl), och hur många
 * som kommer så långt. Läses med den inloggades session: tabellerna och
 * bildmappen är bara öppna för teamet (is_team_admin).
 */
export default async function AgarBidragPage() {
  const supabase = await createServerSupabaseClient()
  const sedan = new Date(Date.now() - DAGAR * 86_400_000).toISOString()

  const [{ data: raderRaw }, { data: handelser }] = await Promise.all([
    supabase
      .from('agar_bidrag')
      .select('id, status, namn, epost, text, bilder, fotograf, skickad_at, restaurants(name, slug)')
      .in('status', ['ny', 'hanterad'])
      .order('skickad_at', { ascending: false })
      .limit(100),
    supabase.from('agar_handelser').select('handelse, place_id').gte('created_at', sedan).limit(20000),
  ])
  const rader = (raderRaw ?? []) as unknown as Rad[]

  const sokvagar = rader.flatMap(r => r.bilder)
  const signerade = new Map<string, string>()
  if (sokvagar.length > 0) {
    const { data } = await supabase.storage.from(AGAR_BUCKET).createSignedUrls(sokvagar, 3600)
    for (const s of data ?? []) if (s.path && s.signedUrl) signerade.set(s.path, s.signedUrl)
  }

  const raknat = (h: string) => new Set((handelser ?? []).filter(x => x.handelse === h).map(x => x.place_id)).size
  const tratt = [
    { etikett: 'Öppnade profilen från mejlet', varde: raknat('visad') },
    { etikett: 'Öppnade formuläret', varde: raknat('oppnad') },
    { etikett: 'Skickade in', varde: raknat('skickad') },
  ]
  const nya = rader.filter(r => r.status === 'ny')
  const klara = rader.filter(r => r.status === 'hanterad')

  return (
    <main style={{ maxWidth: 900, margin: '0 auto', padding: '24px 16px 80px', color: 'var(--txt)' }}>
      <Link href="/admin" style={{ fontSize: 13, color: 'var(--sea)', textDecoration: 'none' }}>← Admin</Link>
      <h1 style={{ fontSize: 26, margin: '10px 0 4px' }}>Ägarnas bidrag</h1>
      <p style={{ margin: 0, fontSize: 14, color: 'var(--txt2)' }}>
        Bilder och text från verksamheter som kom via vårt mejl. Inget syns på sajten förrän ni publicerar det här.
      </p>

      <section aria-label={`Vägen från mejlet, senaste ${DAGAR} dagarna`} style={{ margin: '20px 0 28px' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--txt3)', marginBottom: 8 }}>
          Vägen från mejlet, antal platser, {DAGAR} dagar
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
          {tratt.map(t => (
            <div key={t.etikett} style={{ background: 'var(--white)', borderRadius: 14, padding: '14px 16px', border: '1px solid rgba(10,123,140,0.12)' }}>
              <div style={{ fontSize: 28, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{t.varde}</div>
              <div style={{ fontSize: 13, color: 'var(--txt2)' }}>{t.etikett}</div>
            </div>
          ))}
        </div>
      </section>

      <h2 style={{ fontSize: 18, margin: '0 0 10px' }}>Att gå igenom ({nya.length})</h2>
      {nya.length === 0 && <p style={{ fontSize: 14, color: 'var(--txt3)' }}>Inget nytt just nu.</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {[...nya, ...klara].map(r => (
          <article key={r.id} style={{
            background: 'var(--white)', borderRadius: 16, padding: '16px 18px',
            border: '1px solid rgba(10,123,140,0.12)', opacity: r.status === 'hanterad' ? 0.6 : 1,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'baseline' }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>
                {r.restaurants?.slug
                  ? <a href={`/upptack/${r.restaurants.slug}`} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>{r.restaurants.name}</a>
                  : r.restaurants?.name ?? 'Okänd plats'}
              </h3>
              <span style={{ fontSize: 12, color: 'var(--txt3)' }}>{datum(r.skickad_at)}{r.status === 'hanterad' ? ' · hanterad' : ''}</span>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--txt2)' }}>
              {r.namn ?? 'Namn saknas'}{r.epost && <> · <a href={`mailto:${r.epost}`} style={{ color: 'var(--sea)' }}>{r.epost}</a></>}
              {r.fotograf && <> · Fotograf: {r.fotograf}</>}
            </p>
            {r.text && <p style={{ margin: '10px 0 0', fontSize: 14, lineHeight: 1.55, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{r.text}</p>}
            <AgarBidragAtgarder
              bidragId={r.id}
              hanterad={r.status === 'hanterad'}
              bilder={r.bilder.map(p => ({ path: p, url: signerade.get(p) ?? null }))}
            />
          </article>
        ))}
      </div>
    </main>
  )
}
