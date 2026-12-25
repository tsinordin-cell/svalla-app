/**
 * forum-utils.ts — klient-säkra hjälpfunktioner för forum.
 * Importera hit i stället för '@/lib/forum' från 'use client'-komponenter
 * för att undvika att dra in next/headers via supabase-server.
 */

export function formatForumDate(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 2)   return 'just nu'
  if (diffMin < 60)  return `${diffMin} min sedan`
  const diffH = Math.floor(diffMin / 60)
  if (diffH < 24)    return `${diffH} tim sedan`
  const diffD = Math.floor(diffH / 24)
  if (diffD < 7)     return `${diffD} dag${diffD > 1 ? 'ar' : ''} sedan`
  return d.toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' })
}

export function antalSvar(n: number): string {
  return n === 0 ? 'Inga svar än' : `${n} svar`
}

export function antalTradar(n: number): string {
  if (n === 0) return 'Inga trådar än'
  return n === 1 ? '1 tråd' : `${n} trådar`
}

/**
 * Är frågan så lång att den skulle skjuta ner det första svaret från skärmen? Bilder, bifogade turer
 * och radbrytningar tar plats även om de är få tecken. 520 motsvarar ungefär fjorton rader på en telefon.
 */
export function arLangText(body: string): boolean {
  const bilagor = body.match(/\[(?:img|trip):[^\]]+\]/g) ?? []
  const text = body.replace(/\[(?:img|trip):[^\]]+\]/g, '')
  return text.length + (text.match(/\n/g)?.length ?? 0) * 36 + bilagor.length * 300 > 520
}

/** Pilen och tankstrecket hör till ordet före, så att en rubrikrad aldrig börjar med dem. */
export function radbrytRubrik(titel: string): string {
  return titel.replace(/ (?=[→–—] )/g, '\u00A0')
}

/** Trådens text som löpande text i en lista: utan bilder, bifogade turer, citat och Markdown-tecken. */
export function utdrag(body: string): string {
  return body
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[trip:[^\]]*\]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s*>.*$/gm, ' ')
    .replace(/^\s*(?:#{1,6}|[-*•])\s+/gm, '')
    .replace(/\*\*|__|`/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}
