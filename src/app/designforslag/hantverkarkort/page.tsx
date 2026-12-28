import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import HantverkarKort from '@/components/HantverkarKort'
import Icon from '@/components/Icon'
import { getHantverkareForIsland, synligaYrken, type Hantverkare, type Yrke } from '@/app/o/hantverkare-data'
import Mork from '../forum/Mork'
import HantverkarKortFore from './HantverkarKortFore'

/**
 * Förhandsvisning (2026-12-28): hantverkarkorten med plats för bild och logga.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 *   standard      fyra påhittade företag: bild och logga, bara logga, bara bild, ingetdera
 *   ?visa=moja    Möjas riktiga lista, som den ser ut innan någon har skickat bild
 *   ?fore=1       korten som de såg ut före ändringen, ?mork=1 mörkt läge
 * Fotona är exempel från Wikimedia Commons och finns inte i registret.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: hantverkarkort',
  robots: { index: false, follow: false },
}

const HUS: Yrke[] = ['snickare', 'elektriker', 'rormokare', 'malare', 'murare', 'taklaggare', 'totalentreprenad', 'betong']
const svg = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`
const LOGGA_BYGG = svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#17443b"/><path d="M22 72 60 34l38 38" fill="none" stroke="#f2e6cf" stroke-width="9"/><path d="M22 88h76M34 88v14M60 88v14M86 88v14" stroke="#e0a043" stroke-width="7" fill="none"/></svg>')
const LOGGA_FRAKT = svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -60 212 212"><path d="M14 46h52l-9 18H25z" fill="#b3261e"/><path d="M26 42V28h18l8 14z" fill="#1b2b4b"/><path d="M8 74c8 0 8-5 16-5s8 5 16 5 8-5 16-5 8 5 16 5" fill="none" stroke="#1b2b4b" stroke-width="5"/><g fill="#1b2b4b"><path d="M88 24h24v8H97v8h13v8H97v8h15v8H88z"/><path d="M120 24h11l9 13 9-13h11l-14 20 15 20h-11l-10-14-10 14h-11l15-20z"/><path d="M170 24h9v32h16v8h-25z"/></g></svg>')
const commons = (v: string) => `https://thumb.wikimedia.org/wikipedia/commons/thumb/${v}`

const exempel = (h: Partial<Hantverkare> & Pick<Hantverkare, 'slug' | 'namn' | 'yrken'>): Hantverkare => ({
  ort: 'Ljusterö', oar: ['ljustero'], verifierad: false,
  kalla: { niva: 'egen-sajt', url: `https://${h.slug}.example`, last: '2026-12-28' },
  ...h,
})
const EXEMPEL: Hantverkare[] = [
  exempel({ slug: 'exempelbygg', namn: 'Exempel Brygga & Bygg AB', yrken: ['snickare', 'totalentreprenad'], telefon: '070-174 06 05', webb: 'https://exempelbygg.example',
    logga: { url: LOGGA_BYGG, ja: '2026-12-28' },
    bild: { url: commons('d/d3/Svartl%C3%B6ga%2C_sj%C3%B6bodar.jpg/1280px-Svartl%C3%B6ga%2C_sj%C3%B6bodar.jpg'), alt: 'Exempelbild: röda sjöbodar', foto: 'Esquilo, CC BY-SA 3.0', ja: '2026-12-28' } }),
  exempel({ slug: 'exempelfrakt', namn: 'Exempel Sjötransport', yrken: ['sjotransport'], bas: 'Stavsnäs', telefon: '070-174 06 12', epost: 'info@exempelfrakt.example', webb: 'https://exempelfrakt.example',
    logga: { url: LOGGA_FRAKT, ja: '2026-12-28' } }),
  exempel({ slug: 'exempelsnickaren', namn: 'Exempelsnickaren', yrken: ['snickare'], telefon: '070-174 06 27', webb: 'https://exempelsnickaren.example',
    bild: { url: commons('a/ae/108_Duvn%C3%A4s_brygga_Yxlan.jpg/1280px-108_Duvn%C3%A4s_brygga_Yxlan.jpg'), alt: 'Exempelbild: en brygga', foto: 'LittleGun, CC BY-SA 3.0', ja: '2026-12-28' } }),
  exempel({ slug: 'exempelel', namn: 'Exempel El AB', yrken: ['elektriker'], telefon: '070-174 06 41', behorighet: 'bekraftad', behorighetKalla: 'https://exempelel.example',
    kalla: { niva: 'elregister', url: 'https://exempelel.example', last: '2026-12-28' } }),
]

export default async function Page({ searchParams }: { searchParams: Promise<{ visa?: string; fore?: string; mork?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { visa, fore, mork } = await searchParams
  const moja = visa === 'moja'
  const poster = moja
    ? getHantverkareForIsland('moja').filter(h => synligaYrken(h).some(y => HUS.includes(y)))
    : EXEMPEL
  const o = moja ? 'moja' : 'ljustero'
  return (
    <main style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {mork === '1' && <Mork />}
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '16px 16px 60px' }}>
        <p style={{ fontSize: 12, color: 'var(--txt3)', margin: '0 0 16px' }}>
          Förhandsvisning, {fore ? 'före' : 'efter'}. {moja ? 'Riktiga uppgifter från Möja.' : 'Påhittade företag, loggor och nummer. Fotona är exempel.'}
        </p>
        <h2 style={{ fontSize: 19, fontWeight: 700, color: 'var(--txt)', margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 9 }}>
          <span style={{ color: 'var(--acc)' }} aria-hidden><Icon name="home" size={19} stroke={2} /></span>
          Behöver du hjälp med huset?
        </h2>
        <p style={{ margin: '0 0 12px', fontSize: 13.5, color: 'var(--txt3)' }}>{poster.length} företag</p>
        <ul style={{ display: 'grid', gap: 10, margin: 0, padding: 0 }}>
          {poster.map(h => fore
            ? <HantverkarKortFore key={h.slug} h={h} oSlug={o} />
            : <HantverkarKort key={h.slug} h={h} oSlug={o} behov={HUS} />)}
        </ul>
      </div>
    </main>
  )
}
