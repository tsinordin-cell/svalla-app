/** Sökningen på Färjor-sidan. Egen fil: webbläsaren ska inte ladda alla öars data. */
export type FarjeO = { slug: string; namn: string; kort: string; lank: string }
export type FarjeOmrade = { namn: string; oar: FarjeO[] }

const norm = (s: string) => s.toLocaleLowerCase('sv').normalize('NFD').replace(/[\u0300-\u036f]/g, '')

/** Öar vars namn, eller ett ord i namnet, börjar på det skrivna. Först de som börjar så, sedan övriga. */
export function sokO(oar: FarjeO[], q: string): FarjeO[] {
  const n = norm(q.trim())
  if (!n) return []
  const rang = (o: FarjeO) => { const t = norm(o.namn); return t.startsWith(n) ? 0 : t.split(/[\s,()-]+/).some(d => d.startsWith(n)) ? 1 : n.length > 2 && t.includes(n) ? 2 : 9 }
  return oar.map(o => ({ o, r: rang(o) })).filter(x => x.r < 9).sort((a, b) => a.r - b.r || a.o.namn.localeCompare(b.o.namn, 'sv')).slice(0, 6).map(x => x.o)
}
