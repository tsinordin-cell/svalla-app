import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import PublikProfil from '@/app/u/[username]/PublikProfil'
import { KONTON, PROV_ID, TURER, type Konto } from './konton'
import Prov from './Prov'
import Forslag from './Forslag'

/** Den egna och den publika profilen med påhittade konton (2026-12-29). Bara förhandsversioner, aldrig på svalla.se. */
export const metadata: Metadata = {
  title: 'Förhandsvisning: Profil',
  robots: { index: false, follow: false },
}

const VYER = { kort: '1. Sjökortet', foto: '2. Fotoboken', logg: '3. Loggboken', egen: 'Som i dag', publik: 'Publik i dag' } as const
type Vy = keyof typeof VYER

export default async function Page({ searchParams }: { searchParams: Promise<{ konto?: string; vy?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const q = await searchParams
  const konto = (q.konto && Object.hasOwn(KONTON, q.konto) ? q.konto : 'fa') as Konto
  const vy: Vy = q.vy && Object.hasOwn(VYER, q.vy) ? (q.vy as Vy) : 'egen'
  return (
    <>
      {vy === 'publik' ? <Publik konto={konto} /> : vy === 'egen' ? <Prov key={konto} konto={konto} /> : <Forslag key={vy + konto} namn={vy} konto={konto} />}
      <Val namn="Vy" val={VYER} valt={vy} lank={v => `?vy=${v}&konto=${konto}`} />
      <Val namn="Provkonton" val={KONTON} valt={konto} lank={k => `?vy=${vy}&konto=${k}`} />
      <div style={{ height: 120 }} />
    </>
  )
}

function Publik({ konto }: { konto: Konto }) {
  const manga = konto === 'manga'
  const nytt = konto === 'nytt'
  return (
    <PublikProfil
      user={{
        id: PROV_ID, username: 'provkonto', avatar: null,
        ...(nytt ? {} : { bio: 'Seglar helst ut på fredag eftermiddag.', vessel_name: 'Provbåten', home_port: 'Vaxholm' }),
        ...(manga ? { website: 'https://example.com', nationality: '🇸🇪 Sverige', experience_years: 12 } : {}),
      }}
      trips={TURER[konto]} taggade={manga ? TURER.fa.slice(1, 3) : []}
      foljare={nytt ? 0 : 6} foljer={nytt ? 0 : 6}
      annonser={manga ? [
        { id: '1', title: 'Provannons: rullfock till 28 fots segelbåt', image: null, price: 4500 },
        { id: '2', title: 'Provannons: ankare 10 kg', image: null, price: null },
      ] : []}
      oar={nytt ? [] : [['sandhamn', 'Sandhamn'], ['uto', 'Utö'], ['moja', 'Möja'], ['arholma', 'Arholma'], ['namdo', 'Nämdö'], ['grinda', 'Grinda'], ['finnhamn', 'Finnhamn'], ['svartso', 'Svartsö'], ['landsort', 'Landsort'], ['vaxholm', 'Vaxholm']].slice(0, manga ? 10 : 3).map(([slug, name]) => ({ slug: slug!, name: name! }))}
      antalOar={100} ar={manga ? 2026 : null}
      tradar={manga ? [{ id: 't1', href: '/forum', rubrik: 'Provtråd: naturhamn för sydvästlig vind?', datum: '2026-08-02T10:00:00Z', svar: 4 }] : []}
      svar={manga ? [{ id: 's1', href: '/forum', rubrik: 'Provtråd: första turen för året', text: 'Ett provsvar med lite mer text, så att det syns hur två rader ser ut i listan över svar.', datum: '2026-07-12T10:00:00Z' }] : []}
      pro={false}
    />
  )
}

function Val<T extends string>({ namn, val, valt, lank }: { namn: string; val: Record<T, string>; valt: T; lank: (v: T) => string }) {
  return (
    <nav aria-label={namn} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', padding: '12px 16px 0' }}>
      {(Object.keys(val) as T[]).map(v => (
        <Link key={v} href={lank(v)} aria-current={v === valt ? 'page' : undefined}
          style={{ minHeight: 44, display: 'flex', alignItems: 'center', padding: '0 14px', borderRadius: 999, fontSize: 14, fontWeight: 600, textDecoration: 'none', color: v === valt ? '#fff' : 'var(--sea)', background: v === valt ? 'var(--sea-knapp)' : 'var(--white)' }}>
          {val[v]}
        </Link>
      ))}
    </nav>
  )
}
