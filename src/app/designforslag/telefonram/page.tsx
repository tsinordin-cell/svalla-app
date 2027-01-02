import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Skroll from './Skroll'
import Tangentbord from './Tangentbord'

/**
 * Visar en förhandsvisningssida i en telefonram (t.ex. 390 x 844), eftersom
 * testwebbläsaren inte kan bli smalare än 500 px. Sidor under /designforslag/ och
 * appsidorna med bottenmenyn (2026-12-16, för att testa glaskapseln). `ned` och `upp`
 * skrollar sidan i ramen (px). `tangentbord` (px) gör ramen till en pekskärm och krymper den när man trycker
 * i ett skrivfält, så som telefonens tangentbord gör (2026-12-26). `tangentbord=0` är pekskärm utan krympning. `mork=1` visar sidan i mörkt tema. Bara förhandsversioner, aldrig på svalla.se (2026-12-15).
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning i telefonram',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ sida?: string; w?: string; h?: string; ned?: string; upp?: string; tangentbord?: string; mork?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  const sida = sp.sida ?? ''
  const appsida = ['/upptack', '/feed', '/planera', '/rutter', '/plats/', '/forum', '/topplista', '/profil', '/guide/', '/guider/'].some(p => sida === p || sida.startsWith(p.endsWith('/') ? p : p + '/') || sida.startsWith(p + '?'))
  if (sida.startsWith('//') || sida.includes('://')) notFound()
  if (!(sida.startsWith('/designforslag/') || appsida) || sida.startsWith('/designforslag/telefonram')) notFound()
  const w = Math.min(Math.max(Number(sp.w) || 390, 320), 500)
  const h = Math.min(Math.max(Number(sp.h) || 844, 500), 1000)
  const ned = Math.min(Math.max(Number(sp.ned) || 0, 0), 20000)
  const upp = Math.min(Math.max(Number(sp.upp) || 0, 0), 20000)
  const tangentbord = Math.min(Math.max(Number(sp.tangentbord) || 0, 0), 450)
  return (
    <div style={{ padding: 8, background: '#222', minHeight: '100vh', boxSizing: 'border-box' }}>
      <div style={{ width: w, height: h, background: '#000', overflow: 'hidden', borderRadius: 18 }}>
        <iframe data-ram title="Förhandsvisning" src={sida} style={{ width: w, height: h, border: 0, display: 'block' }} />
      </div>
      <Skroll ned={ned} upp={upp} mork={sp.mork === '1'} />
      {sp.tangentbord !== undefined && <Tangentbord px={tangentbord} h={h} />}
    </div>
  )
}
