/**
 * Wikimedia Commons-miniatyr i given bredd.
 *
 * Originalfiler (upload.wikimedia.org/wikipedia/commons/a/ab/Fil.jpg, utan /thumb/) svarar
 * 429 när man länkar direkt till dem, och de är ofta flera MB. Bastu-rutan på startsidan
 * var grå av det skälet (mätt 2026-11-21). Miniatyrer (/thumb/.../960px-Fil.jpg) fungerar.
 *
 * Andra adresser lämnas orörda.
 */
export function commonsTumme(url: string, px: number): string {
  if (url.includes('/thumb/')) return url.replace(/\/\d+px-/, `/${px}px-`)
  const m = url.match(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([0-9a-f])\/([0-9a-f]{2})\/([^/]+)$/)
  return m ? `https://upload.wikimedia.org/wikipedia/commons/thumb/${m[1]}/${m[2]}/${m[3]}/${px}px-${m[3]}` : url
}

// Bredder som Next bildoptimering tar emot (standardvärdet för images.deviceSizes).
const TILLATNA_BREDDER = [640, 750, 828, 1080, 1200, 1920, 2048, 3840]

/**
 * Commons-miniatyr via Svallas egen bildoptimering (/_next/image), så att webbläsaren
 * bara kontaktar svalla.se.
 *
 * 2026-11-29 (granskningskort f53e5aa0): startsidan och menyn hämtade bilderna direkt från
 * Wikimedia. Wikimedia såg då besökarens IP-adress och satte kakorna WMF-Uniq och
 * NetworkProbeLimit, innan besökaren valt något i kakbannern. Nu hämtar Vercel bilden och
 * webbläsaren får den från svalla.se. Fotograf och licens visas som förut vid bilden.
 *
 * Värden måste finnas i images.remotePatterns i next.config.ts. Bredden avrundas uppåt till
 * en bredd som Next tar emot. Next förstorar aldrig en bild, så en miniatyr på 960 px
 * levereras i 960 px, samma storlek som förut.
 *
 * Andra adresser än Wikimedias lämnas orörda.
 */
export function commonsViaSvalla(url: string, px: number): string {
  const tumme = commonsTumme(url, px)
  if (!/^https:\/\/(upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//.test(tumme)) return tumme
  const w = TILLATNA_BREDDER.find(b => b >= px) ?? TILLATNA_BREDDER[TILLATNA_BREDDER.length - 1]
  // ' ( ) kodas också, eftersom adressen kan stå i en CSS-bakgrund: url('…').
  const kodad = encodeURIComponent(tumme).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())
  return '/_next/image?url=' + kodad + '&w=' + w + '&q=75'
}
