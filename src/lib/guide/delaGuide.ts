/**
 * Delar en guides HTML i avsnitt och block, så att samma text kan visas som kort,
 * veckorutor och listor utan att skrivas om (2027-01-02).
 *
 * Texten ändras aldrig. Går ett avsnitt inte att dela säkert (tabeller, egna rutor)
 * blir det blocket 'ra' och visas precis som i dag, med sin egen formgivning.
 */
export type Punkt = { titel: string | null; ren: string; lank: string | null; text: string }
export type Block =
  | { typ: 'p'; html: string }
  | { typ: 'h3'; html: string; ren: string; lank: string | null }
  | { typ: 'lista'; punkter: Punkt[] }
  | { typ: 'ra'; html: string }
export type Avsnitt = { id: string; rubrik: string; block: Block[] }

const utanStil = (h: string) => h.replace(/<(p|h2|h3|ul|ol|li|a|strong|em|b|i|span)\b([^>]*?)\sstyle="[^"]*"/g, '<$1$2')
export const renText = (h: string) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
const forstaLank = (h: string) => /<a\b[^>]*href="([^"]+)"/.exec(h)?.[1] ?? null
export const ankare = (t: string) =>
  t.toLowerCase().replace(/[åä]/g, 'a').replace(/ö/g, 'o').replace(/é/g, 'e').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function delaLista(inre: string): Punkt[] {
  return [...inre.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(m => {
    const h = utanStil(m[1] ?? '').trim()
    const t = /^<strong>([\s\S]*?)<\/strong>\s*(:?)\s*([\s\S]*)$/.exec(h)
    if (!t) return { titel: null, ren: '', lank: null, text: h }
    const titel = (t[1] ?? '').replace(/:\s*$/, '').trim()
    // Utan kolon hör det fetstilta ihop med meningen ("<strong>Ven</strong> ligger ...").
    if (!t[2] && !/:\s*$/.test(t[1] ?? '')) return { titel: null, ren: '', lank: null, text: h }
    return { titel, ren: renText(titel), lank: forstaLank(titel), text: t[3] ?? '' }
  })
}

function delaBlock(html: string): Block[] {
  const ut: Block[] = []
  const re = /<(p|h3|ul)\b[^>]*>([\s\S]*?)<\/\1>/g
  const lagg = (mellan: string) => { if (mellan.trim()) ut.push({ typ: 'ra', html: mellan }) }
  // Rutor, tabeller och nästlade listor lämnas orörda.
  if (/<(div|table|ol|section|details|figure|blockquote|h4)\b/.test(html) || /<li\b[^>]*>(?:(?!<\/li>)[\s\S])*<ul\b/.test(html)) return [{ typ: 'ra', html }]
  let slut = 0
  for (const m of html.matchAll(re)) {
    lagg(html.slice(slut, m.index))
    slut = (m.index ?? 0) + m[0].length
    const inre = m[2] ?? ''
    if (m[1] === 'p') ut.push({ typ: 'p', html: utanStil(inre) })
    else if (m[1] === 'h3') ut.push({ typ: 'h3', html: utanStil(inre), ren: renText(inre), lank: forstaLank(inre) })
    else ut.push({ typ: 'lista', punkter: delaLista(inre) })
  }
  lagg(html.slice(slut))
  return ut
}

export function delaGuide(html: string): { ingress: Block[]; avsnitt: Avsnitt[] } {
  const delar = html.split(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)
  const avsnitt: Avsnitt[] = []
  for (let i = 1; i < delar.length; i += 2) {
    const rubrik = renText(delar[i] ?? '')
    const bas = ankare(rubrik) || 'avsnitt'
    const lika = avsnitt.filter(a => a.id === bas || a.id.startsWith(`${bas}-nr-`)).length
    avsnitt.push({ id: lika ? `${bas}-nr-${lika + 1}` : bas, rubrik, block: delaBlock(delar[i + 1] ?? '') })
  }
  return { ingress: delaBlock(delar[0] ?? ''), avsnitt }
}

/** All synlig text i ordning, för kontrollen att inget har fallit bort. */
export function allText(g: { ingress: Block[]; avsnitt: Avsnitt[] }): string {
  const b = (x: Block) => x.typ === 'lista'
    ? x.punkter.map(p => (p.titel ? renText(p.titel) + ': ' : '') + renText(p.text)).join(' ')
    : renText(x.html)
  return [...g.ingress.map(b), ...g.avsnitt.flatMap(a => [a.rubrik, ...a.block.map(b)])].join(' ')
}
