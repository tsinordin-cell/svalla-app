/**
 * Typer för den publika besökarboten på /gast.
 * Bara läsning av verifierade Svalla-rader. Inga interna teamtabeller.
 */

export type GastKategori =
  | 'krog'
  | 'kafé'
  | 'hamn'
  | 'naturhamn'
  | 'bad'
  | 'bastu'
  | 'bensin'
  | 'butik'
  | 'boende'
  | 'brygga'
  | 'sevardhet'
  | 'annat'

export type Tidsfonster = 'morgon' | 'lunch' | 'eftermiddag' | 'kvall' | 'natt'

export type PlatsRad = {
  id: string
  name: string | null
  latitude: number | null
  longitude: number | null
  opening_hours: string | null
  description: string | null
  island: string | null
  image_url: string | null
  type: string | null
  slug: string | null
  archipelago_region: string | null
  categories: string[] | null
  facilities: string[] | null
  seasonality: string | null
  website: string | null
  endast_medlemmar: boolean | null
}

export type GastPlats = {
  id: string
  slug: string
  namn: string
  kategori: GastKategori
  typEtikett: string
  o: string | null
  region: string | null
  lat: number
  lng: number
  avstandKm: number | null
  beskrivning: string | null
  oppettider: string | null
  sasong: string | null
  faciliteter: string[]
  skyddstext: string | null
  endastMedlemmar: boolean
  webbplats: string | null
  bild: string | null
  lank: string
  saknadeFalt: string[]
}

export type VaderLage = {
  kalla: 'smhi' | 'manuell' | 'saknas'
  tempC: number | null
  vindMs: number | null
  vindFranGrader: number | null
  vindFranText: string | null
  symbolText: string | null
}

export type GastKontext = {
  lat: number
  lng: number
  platsEtikett: string
  gpsKalla: 'gps' | 'forval' | 'valjare'
  tidIso: string
  tidText: string
  tidsfonster: Tidsfonster
  vader: VaderLage
}

export type RuttStopp = {
  ordning: number
  plats: GastPlats
  kmFranForra: number
}

export type GastRutt = {
  stopp: RuttStopp[]
  totalKm: number
}

export type TidtabellSvar = {
  oSlug: string
  oNamn: string | null
  destination: string | null
  ursprung: string | null
  fel: string | null
  turer: { avgang: string; ankomst: string | null; linje: string | null }[]
  saknas: boolean
  skal: string | null
}

export type FragaLage = 'sok' | 'rutt' | 'tidtabell' | 'plats'

export type TolkaFraga = {
  lage: FragaLage
  kategorier: GastKategori[]
  namnSok: string | null
  oNamn: string | null
  villHaSkydd: boolean
  text: string
}

export type FragaSvar = {
  svar: string
  lage: FragaLage
  platser: GastPlats[]
  oppenPlats: GastPlats | null
  rutt: GastRutt | null
  tidtabell: TidtabellSvar | null
  kontext: GastKontext
  saknadeUppgifter: string[]
}
