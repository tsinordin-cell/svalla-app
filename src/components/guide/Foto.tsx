import type { Foto as FotoTyp } from '@/lib/guide/underlag'

type Storlek = 'topp' | 'kort' | 'liten'
/** Bredder i px som hämtas. Den första är reserv när webbläsaren inte väljer själv. */
const BREDD: Record<Storlek, number[]> = { topp: [1080, 1920], kort: [828], liten: [256] }

/**
 * Commons-foton går via Svallas egen bildoptimering, som på startsidan: mindre filer, och
 * Wikimedia ser inte besökaren före kakvalet (kort f53e5aa0). Andra adresser visas som de är.
 */
function adress(url: string, w: number): string {
  if (url.startsWith('/_next/image')) return url.replace(/&w=\d+/, `&w=${w}`)
  if (!/^https:\/\/(upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//.test(url)) return url
  return `/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=75`
}

/** Ett foto som fyller sin ruta. Texten bredvid namnger motivet, så bilden är tom för skärmläsare. */
export default function Foto({ bild, storlek = 'kort' }: { bild: FotoTyp | null | undefined; storlek?: Storlek }) {
  if (!bild) return null
  const topp = storlek === 'topp'
  const bredder = BREDD[storlek]
  return (
    // eslint-disable-next-line @next/next/no-img-element -- srcset och bildoptimering sätts här, rutan har fast storlek i CSS
    <img
      className="gd-foto"
      alt=""
      style={bild.lage ? { objectPosition: bild.lage } : undefined}
      src={adress(bild.url, bredder[0] ?? 828)}
      srcSet={topp ? bredder.map(w => `${adress(bild.url, w)} ${w}w`).join(', ') : undefined}
      sizes={topp ? '(max-width: 759px) 90vw, 100vw' : undefined}
      loading={topp ? 'eager' : 'lazy'}
      fetchPriority={topp ? 'high' : undefined}
      decoding="async"
    />
  )
}
