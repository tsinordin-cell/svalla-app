/**
 * Öar utan linjetrafik: egen båt, beställd båt eller turbåt. Ösidans svarsruta säger det rakt ut.
 *
 * KÄLLA: som i landvag.ts, öns egna getting_there och facts. landvag.test.ts stoppar namn och tal som inte står där.
 * Skriv inga datum som går ut. Säsongen har en egen rad i rutan.
 */
export type Batvag = {
  /** egen: bara egen båt. bestall: egen eller beställd båt. tur: turbåt vissa tider. */
  satt: 'egen' | 'bestall' | 'tur'
  kort: string
  /** Sidan där turerna står eller bokas. */
  turer?: string
  /** Eget besked om hemresan när det finns något särskilt att veta. */
  hem?: { kort: string; mer: string }
}

const LULEA = 'https://www.lulea.se/uppleva--gora/lulea-skargard/turbatstrafik-i-lulea-skargard.html'
const GOTSKA = 'https://www.sverigesnationalparker.se/sv/upptack-nationalparkerna/gotska-sandon/besok-parken/tips-och-guider/turbat-och-boende-pa-gotska-sandon'

const BATVAG: Record<string, Batvag> = {
  // Bara egen båt
  balgo: { satt: 'egen', kort: 'Egen båt' },
  fagelskar: { satt: 'egen', kort: 'Egen båt, brygga i östra viken' },
  furon: { satt: 'egen', kort: 'Egen båt, till lotsbryggan i Västra hamnen' },
  langskar: { satt: 'egen', kort: 'Egen båt' },
  limon: { satt: 'egen', kort: 'Egen båt, 5,5 nautiska mil från Gävle Strand' },
  malon: { satt: 'egen', kort: 'Egen båt, lägg till vid östra sidan' },
  misterhult: { satt: 'egen', kort: 'Egen båt, närmaste bra hamn är Klintemåla' },
  onso: { satt: 'egen', kort: 'Egen båt eller kajak' },
  rodkallen: { satt: 'egen', kort: 'Egen båt från Luleå' },
  runno: { satt: 'egen', kort: 'Egen båt, närmast Påskallavik' },
  storskar: { satt: 'egen', kort: 'Egen båt, 4 km norr om Möja' },
  utklippan: { satt: 'egen', kort: 'Egen båt, det finns gästhamn' },
  'yttre-garden': { satt: 'egen', kort: 'Egen båt eller kajak från Nynäshamn' },

  // Egen eller beställd båt
  agon: { satt: 'bestall', kort: 'Egen båt, eller beställd båt från fastlandet' },
  'djuro-nationalpark': { satt: 'bestall', kort: 'Egen båt, eller taxibåt från Lidköping, Mariestad, Gullspång eller Säffle' },
  langviksskaret: { satt: 'bestall', kort: 'Egen båt eller båttaxi' },
  norrpada: { satt: 'bestall', kort: 'Egen båt eller taxibåt, ca 15 km från Kapellskär' },
  ormskar: { satt: 'bestall', kort: 'Egen båt, eller taxibåt från Stavsnäs vinterhamn' },
  otteron: { satt: 'bestall', kort: 'Taxibåt från Grebbestad, på sommaren även turer' },
  'stora-nassa': { satt: 'bestall', kort: 'Egen båt eller bokad båttaxi' },
  storjungfrun: { satt: 'bestall', kort: 'Båt som bokas tillsammans med stugan' },
  'svenska-hogarna': { satt: 'bestall', kort: 'Egen båt eller taxibåt, cirka 19 nautiska mil från Möja' },

  // Turbåt vissa tider
  asko: { satt: 'tur', kort: 'Skärgårdsbåt från Trosa på sommaren, annars egen båt eller båttaxi' },
  birka: { satt: 'tur', kort: 'Turbåt från Klara Mälarstrand, ca 2 h' },
  'bla-jungfrun': { satt: 'tur', kort: 'Turbåt från Oskarshamn eller Byxelkrok', hem: { kort: 'Du åker hem med samma båt', mer: 'Boka i förväg. Turen ställs in om för få har bokat.' } },
  bullero: { satt: 'tur', kort: 'Turbåt från Stavsnäs vinterhamn, ca 30 min', turer: 'https://battaxi.se/bullerölinjen/', hem: { kort: 'Boka hemresan i förväg', mer: 'Alla avgångar måste förbokas.' } },
  'gotska-sandon': { satt: 'tur', kort: 'Turbåt från Nynäshamn eller Fårösund', turer: GOTSKA, hem: { kort: 'Kolla vilken dag båten går hem', mer: 'Den går bara vissa veckodagar. Biljetten köper du i förväg.' } },
  'hallands-vadero': { satt: 'tur', kort: 'Turbåt från Torekov och Båstad på sommaren, annars beställd båt' },
  hogbonden: { satt: 'tur', kort: 'Turbåt från Bönhamn eller Barsta på sommaren', turer: 'https://www.hkship.se/' },
  huvudskar: { satt: 'tur', kort: 'Sommarbåt från Dalarö, annars egen båt eller taxibåt', turer: 'https://www.dalarosjotransporter.se/kontakt/', hem: { kort: 'Välj söndag för en dagstur', mer: 'Sommaren 2026 låg båten kvar ca tre timmar på söndagar. På torsdagar vände den direkt.' } },
  junkon: { satt: 'tur', kort: 'Turbåt från Södra hamnplan i Luleå på sommaren', turer: LULEA },
  kluntarna: { satt: 'tur', kort: 'Turbåt från Södra hamnplan i Luleå på sommaren', turer: LULEA },
  kopparholmarna: { satt: 'tur', kort: 'Turbåt från Arkösund på sommaren' },
  kramo: { satt: 'tur', kort: 'Sommarbåt från Trosa, annars egen båt eller båttaxi', turer: 'https://kramoskargardsby.se/general-6' },
  'lilla-karlso': { satt: 'tur', kort: 'Guidad båttur från Djupvik på sommaren', turer: 'https://naturskyddsforeningengotland.se/fastigheter/lilla_karlso', hem: { kort: 'Du åker hem med samma båt', mer: 'Förboka minst fyra dagar i förväg.' } },
  luro: { satt: 'tur', kort: 'Turbåt från Ekenäs på sommaren, ca 1 timme' },
  nidingen: { satt: 'tur', kort: 'Båttur på sommaren' },
  orskar: { satt: 'tur', kort: 'Båt från Örskärssund på norra Gräsö', turer: 'https://www.orskarsfyr.se/dagsturer/' },
  'pater-noster': { satt: 'tur', kort: 'Båt från Marstrand, ca 20 min för hotellgäster' },
  sandskar: { satt: 'tur', kort: 'Turbåt från Haparanda hamn i Nikkala på sommaren' },
  smaskar: { satt: 'tur', kort: 'Turbåt från Södra hamnplan i Luleå på sommaren', turer: LULEA },
  'stora-karlso': { satt: 'tur', kort: 'Turbåt från Klintehamn' },
  vaderoarna: { satt: 'tur', kort: 'Turbåt från Fjällbacka eller Hamburgsund' },
  vendelso: { satt: 'tur', kort: 'Turbåt från Bua, Åsa eller Gottskär' },
  vinga: { satt: 'tur', kort: 'Turbåt från Göteborg, Fotö eller Hönö Klåva' },
}

export const BATVAG_OAR = Object.keys(BATVAG)

export function getBatvag(slug: string): Batvag | null {
  return Object.hasOwn(BATVAG, slug) ? BATVAG[slug]! : null
}

/** Beskedet om hemresan när ön inte har ett eget. */
export const HEM_BAT: Record<Batvag['satt'], { kort: string; mer: string }> = {
  egen: { kort: 'Med din egen båt', mer: 'Vi hittar ingen båt i linjetrafik. Kolla vind och väder innan du åker.' },
  bestall: { kort: 'Boka hemresan samtidigt', mer: 'Vi hittar ingen båt i linjetrafik att åka hem med.' },
  tur: { kort: 'Kolla hemresan innan du åker', mer: 'Det är turbåt, inte linjetrafik. Säsong och tider bestäms av den som kör.' },
}
