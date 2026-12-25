/**
 * Föreslår kategori medan någon skriver sin fråga, så att den som är ny slipper välja bland nio rubriker
 * först (Tom 2026-12-25). Bara ett förslag: valet syns och går alltid att ändra. Osäkert ger null.
 */
import { platt } from './forumSok'

const TECKEN: Record<string, string[]> = {
  segling: ['segl', 'segel', 'kappsegl', 'regatt', 'spinnaker', 'genua', 'mast', 'rigg', 'skot'],
  motorbat: ['motorbat', 'utombord', 'inombord', 'planing', 'propeller', 'drev', 'styrpulpet', 'daycruiser'],
  fiske: ['fisk', 'oring', 'gadd', 'abborr', 'makrill', 'torsk', 'hummer', 'krabb', 'spinnspo', 'havsor'],
  paddling: ['kajak', 'kanot', 'paddl', 'sup', 'supbrad'],
  'vader-sakerhet': ['vader', 'prognos', 'smhi', 'storm', 'aska', 'dimma', 'vhf', 'flytvast', 'raddning', 'mayday', 'nodlage', 'sakerhet', 'vindvarning'],
  'teknik-underhall': ['repar', 'laga', 'batteri', 'solcell', 'bottenfarg', 'gelcoat', 'impeller', 'elektronik', 'plotter', 'vinterforvar', 'lacka', 'service', 'rost', 'motorvarmare'],
  'hamnar-bryggor': ['hamn', 'gasthamn', 'naturhamn', 'brygg', 'boj', 'ankr', 'ankar', 'fortoj', 'batplats', 'sjomack', 'tank'],
  // Nybörjare är också "fråga allt här": resan dit, maten och boendet har ingen egen kategori
  nyborjare: ['nyborjar', 'forarintyg', 'batkort', 'farj', 'waxholmsbat', 'restaurang', 'krog', 'boend', 'hotell', 'vandrarhem', 'stug', 'camping', 'talt', 'badplats', 'barnfamilj', 'utflykt', 'dagstur', 'sevard', 'missa', 'ata', 'ater', 'jobb', 'sasongsjobb', 'sommarjobb', 'vandr', 'cykl'],
}
// Korta ord räknas bara hela: "sup" ska inte finnas i "support"
const HELA = new Set(['sup', 'boj', 'rost', 'mast', 'rigg', 'skot', 'laga', 'aska', 'ata', 'ater', 'drev', 'tank', 'jobb'])

export function foreslaKategori(rubrik: string, text: string, harO = false): string | null {
  const rakna = (s: string, vikt: number) => {
    const ord = platt(s).match(/[\p{L}\p{N}]+/gu) ?? []
    return Object.fromEntries(Object.entries(TECKEN).map(([id, tecken]) =>
      [id, ord.filter(o => tecken.some(t => (HELA.has(t) ? o === t || o === `${t}en` || o === `${t}ar` || o === `${t}a` : o.startsWith(t) || (t.length >= 5 && o.includes(t))))).length * vikt]))
  }
  const a = rakna(rubrik, 2), b = rakna(text.slice(0, 600), 1)
  let bast: string | null = null, poang = 0
  for (const id of Object.keys(TECKEN)) {
    const p = (a[id] ?? 0) + (b[id] ?? 0)
    if (p > poang) { bast = id; poang = p }
  }
  // En fråga om en ö som inte handlar om båten hör hemma där man får fråga allt
  return bast ?? (harO ? 'nyborjare' : null)
}
