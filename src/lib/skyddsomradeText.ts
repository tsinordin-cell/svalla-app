/**
 * Texten om skyddsområden längs en rutt. Läser inte områdesfilen, så klienten
 * kan använda den. Områdena kommer i svaret från ruttens API
 * (skyddsomradenLangsRutt i skyddsomraden.ts).
 *
 * Orden följer källan. Naturvårdsverkets register kallar föreskriften
 * "Tillträdesförbud" och anger vad den skyddar ("Fågel", "Säl", "Fågel och
 * säl", "Övrigt") och mellan vilka datum den gäller. Mer än så säger texten
 * inte: vad som exakt är förbjudet står i varje områdes egna föreskrifter.
 */

export type SkyddsomradeForKlient = {
  namn: string
  /** Så som registret skriver det: "Fågel", "Säl", "Fågel och säl" eller "Övrigt". */
  skydd: string
  /** Dag/månad, till exempel "1/4". */
  fran: string
  till: string
  /** Områdets gränser, [lat, lng], en ring per yta och hål. */
  ringar: [number, number][][]
  /** Satt när vägen går in i området. Ska inte hända för en väg från ruttsökningen. */
  genom?: true
}

/**
 * Dagen då registret hämtades. Står här och inte bara i datafilen, så att
 * klienten kan visa den utan att ladda filen. skyddsomraden.test.ts fäller
 * bygget om den skiljer sig från datafilens datum.
 */
export const REGISTRET_HAMTAT = '2026-12-28'

/** "2026-12-28" blir "28 december 2026". */
export function datumText(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  const manad = m ? MANADER[Number(m[2])] : undefined
  return m && manad ? `${Number(m[3])} ${manad} ${m[1]}` : iso
}

const MANADER = ['', 'januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']

/** "1/4" blir "1 april". Okänt format lämnas som det är. */
export function dagOchManad(s: string): string {
  const m = /^(\d{1,2})\/(\d{1,2})$/.exec(s)
  const manad = m ? MANADER[Number(m[2])] : undefined
  return m && manad ? `${Number(m[1])} ${manad}` : s
}

/** Gäller förbudet hela året? */
export function helaAret(o: Pick<SkyddsomradeForKlient, 'fran' | 'till'>): boolean {
  return o.fran === '1/1' && o.till === '31/12'
}

/**
 * Gäller förbudet den dagen? Båda gränsdagarna räknas in. En tid som går över
 * årsskiftet (finns inte i registret i dag) räknas från hösten till våren.
 * Okänt format ger true: hellre ett förbud för mycket än ett för lite.
 */
export function gallerDen(o: Pick<SkyddsomradeForKlient, 'fran' | 'till'>, manad: number, dag: number): boolean {
  const tal = (s: string): number | null => {
    const m = /^(\d{1,2})\/(\d{1,2})$/.exec(s)
    return m ? Number(m[2]) * 100 + Number(m[1]) : null
  }
  const f = tal(o.fran), t = tal(o.till), nu = manad * 100 + dag
  if (f === null || t === null) return true
  return f <= t ? nu >= f && nu <= t : nu >= f || nu <= t
}

/** Dagens månad och dag i Sverige, oavsett var webbläsaren står. */
export function idagISverige(nu: Date = new Date()): { manad: number; dag: number } {
  const delar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', month: 'numeric', day: 'numeric' }).formatToParts(nu)
  const tal = (typ: string) => Number(delar.find(d => d.type === typ)?.value)
  return { manad: tal('month'), dag: tal('day') }
}

/** "fågelskydd", "sälskydd", "fågel- och sälskydd". Tomt för "Övrigt" och okända värden. */
export function skyddsord(skydd: string): string {
  if (skydd === 'Fågel') return 'fågelskydd'
  if (skydd === 'Säl') return 'sälskydd'
  if (skydd === 'Fågel och säl') return 'fågel- och sälskydd'
  return ''
}

/** När förbudet gäller: "1 april till 31 juli" eller "hela året". */
export function tidText(o: Pick<SkyddsomradeForKlient, 'fran' | 'till'>): string {
  return helaAret(o) ? 'hela året' : `${dagOchManad(o.fran)} till ${dagOchManad(o.till)}`
}

/** Raden efter områdets namn: "fågelskydd, tillträdesförbud 1 april till 31 juli". */
export function omradeText(o: Pick<SkyddsomradeForKlient, 'skydd' | 'fran' | 'till'>): string {
  const ord = skyddsord(o.skydd)
  return `${ord ? `${ord}, ` : ''}tillträdesförbud ${tidText(o)}`
}

/** Rubriken på raden i planeraren. */
export function skyddsomradeRubrik(antal: number): string {
  return antal === 1 ? '1 skyddsområde längs rutten' : `${antal} skyddsområden längs rutten`
}

/**
 * Raden under rubriken: namnen, högst tre, sedan "och N till", och om rutten
 * går utanför. Ett namn som återkommer (samma område med två tider) står en
 * gång. Går vägen in i något område står det i stället, med områdets namn.
 */
export function skyddsomradeSammanfattning(omraden: ReadonlyArray<Pick<SkyddsomradeForKlient, 'namn' | 'genom'>>): string {
  const genom = [...new Set(omraden.filter(o => o.genom).map(o => o.namn))]
  if (genom.length > 0) return `Linjen går genom ${genom.slice(0, 3).join(', ')}${genom.length > 3 ? ` och ${genom.length - 3} till` : ''}. Välj en väg utanför.`
  const namn = [...new Set(omraden.map(o => o.namn))]
  const lista = namn.length <= 3 ? namn.join(', ') : `${namn.slice(0, 3).join(', ')} och ${namn.length - 3} till`
  return `${lista}. Rutten går utanför.`
}

/** Texten i rutan som öppnas när man trycker på ett område på kartan. */
export function kartText(o: Pick<SkyddsomradeForKlient, 'namn' | 'skydd' | 'fran' | 'till'>): { rubrik: string; rad: string } {
  const t = omradeText(o)
  return { rubrik: o.namn, rad: t.charAt(0).toUpperCase() + t.slice(1) }
}
