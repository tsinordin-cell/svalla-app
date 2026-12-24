/**
 * Hemmahamnen i guiden: söklogik och genvägar (2026-12-24, Toms uppdrag).
 *
 * Förut hade steget tolv fasta namn, varav sex visades, och sökningen kände bara
 * till planerarens 80 avgångshamnar mellan Trosa och Grisslehamn. Den som har båten i
 * Karlskrona eller Luleå fick inga förslag alls.
 *
 * Nu kommer listan från det Svalla redan har: hamnar, öar och orter längs hela
 * kusten (hamnvalData.ts, /api/hamnval). Det går fortfarande att skriva fritt,
 * eftersom hemmahamnen ofta är en brygga som ingen lista har.
 *
 * Filen läses i webbläsaren. Importera inte ö-datan här.
 */

export type HamnTyp = 'hamn' | 'ort' | 'kommun'

export type HamnPost = {
  /** Namnet som sparas på profilen. */
  n: string
  /** hamn = namngiven hamn eller båtklubb, ort = ö eller ort, kommun = kommunnamn. */
  t: HamnTyp
  /** Raden under namnet, till exempel "Vaxholm" eller "Blekinge län". */
  u?: string
  /** Ön eller orten hamnen ligger på. Används för att matcha seglare i samma hamn. */
  o?: string
}

/** Gemener utan accenter: "Västervik" och "vastervik" blir samma sak. */
export function vik(v: string | null | undefined): string {
  return (v ?? '').trim().toLocaleLowerCase('sv-SE').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ')
}

/** "  åkersberga " → "Åkersberga". Högst 60 tecken, under två tecken räknas som tomt. */
export function normaliseraHamn(v: string): string {
  const t = v.trim().replace(/\s+/g, ' ').slice(0, 60)
  if (t.length < 2) return ''
  return t.charAt(0).toLocaleUpperCase('sv-SE') + t.slice(1)
}

/** Posten som heter exakt så, utan hänsyn till skiftläge och accenter. */
export function hittaHamn(poster: readonly HamnPost[], namn: string): HamnPost | null {
  const q = vik(namn)
  if (!q) return null
  const lika = poster.filter(p => vik(p.n) === q)
  if (lika.length < 2) return lika[0] ?? null
  // "Hanö" och "Hano" är olika ord. Skriver man med prickar gäller det som skrevs.
  const exakt = namn.trim().toLocaleLowerCase('sv-SE')
  return lika.find(p => p.n.toLocaleLowerCase('sv-SE') === exakt) ?? lika[0]!
}

const TYPORDNING: Record<HamnTyp, number> = { ort: 0, kommun: 1, hamn: 2 }

/**
 * Träffar på det som skrivits. Namn som börjar så först, sedan ett senare ord i
 * namnet, sedan hamnar på en ö eller ort som börjar så, sist träff mitt i ett ord.
 */
export function sokHamn(poster: readonly HamnPost[], skrivet: string, max = 7): HamnPost[] {
  const q = vik(skrivet)
  if (!q) return []
  const raknade: { p: HamnPost; v: number; i: number }[] = []
  poster.forEach((p, i) => {
    const n = vik(p.n)
    const o = vik(p.o)
    let v: number
    if (n === q) v = 0
    else if (n.startsWith(q)) v = 10
    else if (n.split(/[\s(-]+/).some(ord => ord.startsWith(q))) v = 20
    else if (o && o.startsWith(q)) v = 30
    else if (q.length >= 3 && n.includes(q)) v = 40
    else return
    raknade.push({ p, v: v + TYPORDNING[p.t], i })
  })
  return raknade
    .sort((a, b) => a.v - b.v || a.p.n.localeCompare(b.p.n, 'sv') || a.i - b.i)
    .slice(0, max)
    .map(r => r.p)
}

/** Ön eller orten en sparad hemmahamn hör till: "Vaxholms Gästhamn" → "vaxholm". */
export function ortForHamn(poster: readonly HamnPost[], namn: string | null | undefined): string {
  if (!namn) return ''
  const p = hittaHamn(poster, namn)
  return vik(p?.o ?? p?.n ?? namn)
}

/** Kuststräckorna med genvägar. Varje namn finns i sökningen (hamnvalData.test.ts). */
export const KUSTER = [
  { id: 'stockholm', kort: 'Stockholm', namn: 'Stockholms skärgård', genvagar: ['Stockholm', 'Vaxholm', 'Saltsjöbaden', 'Värmdö', 'Sandhamn', 'Dalarö', 'Nynäshamn', 'Norrtälje'] },
  { id: 'vast', kort: 'Väst', namn: 'Västkusten', genvagar: ['Göteborg', 'Marstrand', 'Smögen', 'Lysekil', 'Strömstad', 'Öckerö', 'Varberg', 'Halmstad'] },
  { id: 'syd', kort: 'Syd', namn: 'Skåne och Blekinge', genvagar: ['Malmö', 'Helsingborg', 'Ystad', 'Simrishamn', 'Karlshamn', 'Ronneby', 'Karlskrona', 'Båstad'] },
  { id: 'ost', kort: 'Öst', namn: 'Ostkusten, Öland och Gotland', genvagar: ['Kalmar', 'Borgholm', 'Oskarshamn', 'Västervik', 'Norrköping', 'Oxelösund', 'Trosa', 'Visby'] },
  { id: 'norr', kort: 'Norr', namn: 'Norrlandskusten', genvagar: ['Gävle', 'Hudiksvall', 'Sundsvall', 'Härnösand', 'Örnsköldsvik', 'Umeå', 'Skellefteå', 'Luleå'] },
  { id: 'sjoar', kort: 'Sjöar', namn: 'De stora sjöarna', genvagar: ['Västerås', 'Strängnäs', 'Karlstad', 'Vänersborg', 'Lidköping', 'Mariestad', 'Jönköping', 'Motala'] },
] as const

export type KustId = (typeof KUSTER)[number]['id']

/** Sträckan som öppnas först: den där hemmahamnen är en genväg, annars Stockholm. */
export function kustForHamn(namn: string): KustId {
  const q = vik(namn)
  return KUSTER.find(k => k.genvagar.some(g => vik(g) === q))?.id ?? 'stockholm'
}
