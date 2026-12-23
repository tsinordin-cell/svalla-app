/**
 * Öar och orter dit man kör eller åker buss: väg, bro eller vägfärja. Ösidans svarsruta visar då bilvägen, inte en båt.
 *
 * KÄLLA: varje besked bygger på öns egna getting_there och facts.travel_time, där källan står vid uppgiften.
 * landvag.test.ts stoppar namn och tal som inte står där. Saknas källa ska ön inte vara med (Torsö, Oaxen och Gränsö 2026-12-23).
 */
export type Landvag = {
  /** vag: man kör eller går hela vägen. farja: en färja ingår, så sista turen hem spelar roll. */
  satt: 'vag' | 'farja'
  kort: string
  /** Trafikverkets sida om leden. */
  led?: string
  /** Eget besked om hemresan när det finns något särskilt att veta. */
  hem?: { kort: string; mer: string }
}

const tv = (led: string) => `https://www.trafikverket.se/resa-och-trafik/farjetrafik/${led}/`

const LANDVAG: Record<string, Landvag> = {
  // Väg eller bro hela vägen
  arkosund: { satt: 'vag', kort: 'Buss från Norrköping till Arkösunds hamn' },
  asunden: { satt: 'vag', kort: 'Skyltad grusväg från Vägume' },
  fjallbacka: { satt: 'vag', kort: 'Bil via E6 och väg 163, eller buss 875 från Tanumshede' },
  furilden: { satt: 'vag', kort: 'Landvägen, strax söder om Lergrav' },
  galo: { satt: 'vag', kort: 'Bil via väg 73, eller buss 845 från Västerhaninge' },
  grebbestad: { satt: 'vag', kort: 'Bil via E6, eller buss från Tanumshede' },
  grundsund: { satt: 'vag', kort: 'Bil över Skaftöbron, eller buss 845 från Uddevalla' },
  hamburgsund: { satt: 'vag', kort: 'Buss 875 från Tanumshede, 37 till 55 min' },
  kallandso: { satt: 'vag', kort: 'Bil eller buss 132 från Lidköping' },
  kladesholmen: { satt: 'vag', kort: 'Bil över bron från Tjörn, eller buss från Stenungsund' },
  kuggorarna: { satt: 'vag', kort: 'Bil över vägbanken från Hornslandet' },
  kungshamn: { satt: 'vag', kort: 'Bil via E6, eller buss 860 från Uddevalla' },
  lysekil: { satt: 'vag', kort: 'Bil från Göteborg ca 1,5 h, eller buss 841 ca 2 h' },
  morko: { satt: 'vag', kort: 'Bil över bron vid Kasholmsundet, eller vägfärja från Hörningsnäs' },
  oland: { satt: 'vag', kort: 'Bil eller buss över Ölandsbron från Kalmar' },
  orust: { satt: 'vag', kort: 'Bil över bro, eller vägfärja från Kolhättan' },
  resaro: { satt: 'vag', kort: 'Bil via Vaxholm, eller buss från Tekniska högskolan' },
  selaon: { satt: 'vag', kort: 'Bil över bron i Stallarholmen' },
  seskaro: { satt: 'vag', kort: 'Bil över bron från fastlandet' },
  smogen: { satt: 'vag', kort: 'Bil över Smögenbron från Kungshamn, eller buss 860' },
  stendorren: { satt: 'vag', kort: 'Bil, skyltat från E4 och väg 219' },
  sturko: { satt: 'vag', kort: 'Bil över broarna från Karlskrona, ca 25 min' },
  tjorn: { satt: 'vag', kort: 'Bil över Tjörnbron, 1 h från Göteborg' },

  // En färja ingår
  arno: {
    satt: 'farja', kort: 'Vägfärja från Oknö, 7 min', led: tv('arnoleden'),
    hem: { kort: 'Färjan från Arnö måste beställas', mer: 'Senast 5 minuter före avgång, vid färjeläget eller på 0771-65 65 65.' },
  },
  'bjorko-ockero': { satt: 'farja', kort: 'Vägfärja från Lilla Varholmen, 6 min', led: tv('bjorkoleden') },
  blido: { satt: 'farja', kort: 'Två vägfärjor från Furusund, via Yxlan', led: tv('blidoleden') },
  brommo: { satt: 'farja', kort: 'Färja från Torsö, bara för gående och cyklister' },
  faro: {
    satt: 'farja', kort: 'Vägfärja från Fårösund, 6 min', led: tv('farosundsleden'),
    hem: { kort: 'Färja till sen kväll', mer: 'Ungefär varje halvtimme. På natten går bara turer som du beställer.' },
  },
  flaton: { satt: 'farja', kort: 'Vägfärja från Fröjdendal, 3 min', led: tv('maloleden') },
  foto: { satt: 'farja', kort: 'Vägfärja från Lilla Varholmen till Hönö, sedan väg', led: tv('honoleden') },
  graso: { satt: 'farja', kort: 'Vägfärja från Öregrund, 5 min', led: tv('grasoleden') },
  'hastholmen-ytteron': { satt: 'farja', kort: 'Kabelfärja från Yttre Park' },
  hemson: { satt: 'farja', kort: 'Vägfärja från Strinningen, 4 min', led: tv('hemsoleden') },
  hono: { satt: 'farja', kort: 'Vägfärja från Lilla Varholmen', led: tv('honoleden') },
  hyppeln: { satt: 'farja', kort: 'Vägfärja från Burö färjeläge, 12 min', led: tv('nordoleden') },
  'kallo-knippla': { satt: 'farja', kort: 'Vägfärja från Burö färjeläge, 10 min', led: tv('nordoleden') },
  lyr: { satt: 'farja', kort: 'Vägfärja från Lyresten, 3 min', led: tv('lyrleden') },
  malmon: { satt: 'farja', kort: 'Vägfärja från Roparöbacken, 6 min', led: tv('bohus-malmonleden') },
  ockero: { satt: 'farja', kort: 'Vägfärja från Lilla Varholmen till Hönö, sedan bro', led: tv('honoleden') },
  vinon: { satt: 'farja', kort: 'Vägfärja från Hampetorp, 30 min', led: tv('vinoleden') },
  yxlan: { satt: 'farja', kort: 'Vägfärja från Furusund, 4 min', led: tv('furusundsleden') },
}

export const LANDVAG_OAR = Object.keys(LANDVAG)

export function getLandvag(slug: string): Landvag | null {
  return Object.hasOwn(LANDVAG, slug) ? LANDVAG[slug]! : null
}
