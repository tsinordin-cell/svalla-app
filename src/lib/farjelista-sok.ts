/** Sökningen på Färjor-sidan. Egen fil: webbläsaren ska inte ladda alla öars data. */
export type FarjeO = { slug: string; namn: string; kort: string; lank: string }
export type FarjeOmrade = { namn: string; oar: FarjeO[] }

const norm = (s: string) => s.toLocaleLowerCase('sv').normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const rangFor = (namn: string, n: string) => { const t = norm(namn); return t.startsWith(n) ? 0 : t.split(/[\s,:()-]+/).some(d => d.startsWith(n)) ? 1 : n.length > 2 && t.includes(n) ? 2 : 9 }

/** Skiljer högst ett tecken: utbytt, tillagt, borttaget eller två som bytt plats. */
function nastanLika(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  const x = a.slice(i), y = b.slice(i)
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
}

/** Öar vars namn, eller ett ord i namnet, börjar på det skrivna. Hittas ingen provas ett felstavat tecken ("alholma" ger Arholma). */
export function sokO(oar: FarjeO[], q: string): FarjeO[] {
  const n = norm(q.trim())
  if (!n) return []
  const ut = oar.map(o => ({ o, r: rangFor(o.namn, n) })).filter(x => x.r < 9).sort((a, b) => a.r - b.r || a.o.namn.localeCompare(b.o.namn, 'sv')).slice(0, 6).map(x => x.o)
  if (ut.length || n.length < 4) return ut
  return oar.filter(o => nastanLika(norm(o.namn), n)).slice(0, 3)
}

/** En krog, hamn, butik och så vidare, med egen sida på /upptack. */
export type SokPlats = { namn: string; slug: string; o: string; typ: string }

const TYP: Record<string, string> = {
  restaurant: 'Restaurang', cafe: 'Kafé', bar: 'Bar', marina: 'Gästhamn', harbor: 'Hamn', anchorage: 'Naturhamn', nature_harbor: 'Naturhamn', fuel: 'Bränsle', fuel_station: 'Bränsle',
  beach: 'Bad', sauna: 'Bastu', shop: 'Butik', hotel: 'Hotell', hostel: 'Vandrarhem', cabin: 'Stugor', camping: 'Camping', pension: 'Pensionat', nature: 'Naturplats', attraction: 'Sevärdhet', pier: 'Brygga', pumpout: 'Tömning', service: 'Service',
}
export const platsTyp = (typ: string | null) => TYP[typ ?? ''] ?? 'Plats'

/** Platser på namn, från två tecken. Öarna visas först, det sköter sökrutan. */
export function sokPlats(platser: SokPlats[], q: string, antal: number): SokPlats[] {
  const n = norm(q.trim())
  if (n.length < 2 || antal < 1) return []
  return platser.map(p => ({ p, r: rangFor(p.namn, n) })).filter(x => x.r < 9).sort((a, b) => a.r - b.r || a.p.namn.localeCompare(b.p.namn, 'sv')).slice(0, antal).map(x => x.p)
}

/** Ö-sökningens utseende, samma på Färjor och startsidan. */
export const SOK_CSS = `
.fv-rad{display:flex;align-items:center;gap:10px;background:var(--surface-1);border:1px solid var(--hairline-strong);border-radius:999px;padding:6px 6px 6px 18px;box-shadow:var(--shadow-soft);color:var(--sea)}
.fv-rad:focus-within{border-color:var(--sea)}
.fv-rad input{flex:1;min-width:0;height:44px;border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important;color:var(--txt);font:inherit;font-size:18px;padding:0}
.fv-rad button{height:44px;padding:0 22px;border:0;border-radius:999px;background:var(--sea-knapp);color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer}
.fv-antal{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0}
.fv-tom{font-size:16px;margin:16px 4px 0;color:var(--txt2)}
.fv-vanliga{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.fv-vanliga a{display:flex;align-items:center;height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--hairline-strong);background:var(--surface-1);color:var(--txt);font-size:16px;font-weight:600;text-decoration:none}
.fv-lista{list-style:none;margin:0;padding:0;background:var(--surface-1);border:1px solid var(--hairline-strong);border-radius:20px;overflow:hidden}
.fv-traffar{margin-top:12px;box-shadow:var(--shadow-soft)}
.fv-lista li+li{border-top:1px solid var(--hairline-strong)}
.fv-lista a{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:44px;padding:12px 16px;color:var(--sea);text-decoration:none}
.fv-lista a>span:first-child{display:flex;flex-direction:column;gap:2px;min-width:0}
.fv-lista b{font-size:16px;font-weight:600;color:var(--txt)}
.fv-lista a>span>span{font-size:14px;line-height:1.45;color:var(--txt2)}
.fv-tom a{color:var(--sea);font-weight:600;text-underline-offset:3px}
.fv :is(a,button):focus-visible{outline:3px solid var(--sea);outline-offset:2px}
@media (hover:hover){.fv-lista a:hover,.fv-vanliga a:hover{background:var(--sea-10)}}
`
