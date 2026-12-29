// GENERERAD AV scripts/hamta-obilder.mjs — REDIGERA INTE FÖR HAND.
//
// Ett representativt foto per ö från Wikimedia Commons, valt via Wikidatas
// P18 ("bild") där den finns och Commons-kategorin annars. Fritextsökning
// används inte: den ger fel motiv, och ett foto av fel sak är sämre än inget.
//
// Alla bilder har fri licens och namngiven fotograf. Bägge MÅSTE stå på sidan
// där bilden visas, med länk till licens och original. En samlad lista som
// säger vilken bild det gäller räcker (BilderOchFotografer, Bildkallor).

export type Obild = {
  url: string
  bredd: number
  hojd: number
  /** Fotoår enligt Commons, när det finns. Arkivbilder undviks. */
  ar: number | null
  /** Fotografens namn. Ska visas. Licensvillkor, inte artighet. */
  fotograf: string
  /** T.ex. "CC BY-SA 4.0". Ska visas. */
  licens: string
  licensUrl: string | null
  /** Bildens sida på Wikimedia Commons */
  kalla: string
}

export const OBILDER: Record<string, Obild> = {
  "sandhamn": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/81/Sandhamn_Island_-_typical_street_view_with_a_midsommarst%C3%A5ng_or_Midsummer_Pole..jpg/1280px-Sandhamn_Island_-_typical_street_view_with_a_midsommarst%C3%A5ng_or_Midsummer_Pole..jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2011,
    "fotograf": "Rosser1954",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Sandhamn_Island_-_typical_street_view_with_a_midsommarst%C3%A5ng_or_Midsummer_Pole..jpg"
  },
  "uto": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Ut%C3%B6_R%C3%A4vstaviken_September_2012_02.jpg/1280px-Ut%C3%B6_R%C3%A4vstaviken_September_2012_02.jpg",
    "bredd": 1200,
    "hojd": 795,
    "ar": 2012,
    "fotograf": "Arild Vågen",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ut%C3%B6_R%C3%A4vstaviken_September_2012_02.jpg"
  },
  "vaxholm": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cb/Vaxholm_february_2013.jpg/1280px-Vaxholm_february_2013.jpg",
    "bredd": 1200,
    "hojd": 684,
    "ar": 2013,
    "fotograf": "Arild Vågen",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Vaxholm_february_2013.jpg"
  },
  "grinda": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Grinda_V%C3%A4rdshuset.jpg/1280px-Grinda_V%C3%A4rdshuset.jpg",
    "bredd": 1200,
    "hojd": 753,
    "ar": 2006,
    "fotograf": "Brion VIBBER",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Grinda_V%C3%A4rdshuset.jpg"
  },
  "finnhamn": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/Finnhamn_July_2015_02.jpg/1280px-Finnhamn_July_2015_02.jpg",
    "bredd": 1200,
    "hojd": 801,
    "ar": 2015,
    "fotograf": "Arild Vågen",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Finnhamn_July_2015_02.jpg"
  },
  "moja": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Hamnen_vid_L%C3%B6ka_p%C3%A5_M%C3%B6ja.jpg/1280px-Hamnen_vid_L%C3%B6ka_p%C3%A5_M%C3%B6ja.jpg",
    "bredd": 1200,
    "hojd": 804,
    "ar": 2009,
    "fotograf": "Dick Rochester",
    "licens": "CC BY-SA 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Hamnen_vid_L%C3%B6ka_p%C3%A5_M%C3%B6ja.jpg"
  },
  "fjaderholmarna": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Fjaderholmen_2007.jpg/1280px-Fjaderholmen_2007.jpg",
    "bredd": 1200,
    "hojd": 712,
    "ar": 2007,
    "fotograf": "Holger Ellgaard",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Fjaderholmen_2007.jpg"
  },
  "ljustero": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/0218_Vaxholm-M%C3%B6ja-G%C3%A4lln%C3%B6_round_trip_August_2014_-_panoramio.jpg/1280px-0218_Vaxholm-M%C3%B6ja-G%C3%A4lln%C3%B6_round_trip_August_2014_-_panoramio.jpg",
    "bredd": 1200,
    "hojd": 600,
    "ar": 2014,
    "fotograf": "Bengt Nyman",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:0218_Vaxholm-M%C3%B6ja-G%C3%A4lln%C3%B6_round_trip_August_2014_-_panoramio.jpg"
  },
  "dalaro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Dalar%C3%B6.jpg/1280px-Dalar%C3%B6.jpg",
    "bredd": 1200,
    "hojd": 703,
    "ar": 2008,
    "fotograf": "Markus Bernet",
    "licens": "CC BY-SA 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Dalar%C3%B6.jpg"
  },
  "arholma": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/69/1076_Arholma_August_2014_-_panoramio.jpg/1280px-1076_Arholma_August_2014_-_panoramio.jpg",
    "bredd": 1200,
    "hojd": 600,
    "ar": 2014,
    "fotograf": "Bengt Nyman",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:1076_Arholma_August_2014_-_panoramio.jpg"
  },
  "orno": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e8/Orn%C3%B6_kyrka.jpg/1280px-Orn%C3%B6_kyrka.jpg",
    "bredd": 1200,
    "hojd": 803,
    "ar": 2008,
    "fotograf": "Dick Rochester",
    "licens": "CC BY-SA 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Orn%C3%B6_kyrka.jpg"
  },
  "landsort": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Landsort_2012d.jpg/1280px-Landsort_2012d.jpg",
    "bredd": 1200,
    "hojd": 1028,
    "ar": 2012,
    "fotograf": "Arild Vågen",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Landsort_2012d.jpg"
  },
  "furusund": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3f/Furusunds_v%C3%A4rdshus.jpg/1280px-Furusunds_v%C3%A4rdshus.jpg",
    "bredd": 1200,
    "hojd": 863,
    "ar": 2010,
    "fotograf": "Udo Schröter",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Furusunds_v%C3%A4rdshus.jpg"
  },
  "blido": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/03/106_Bruket_Blid%C3%B6.jpg/1280px-106_Bruket_Blid%C3%B6.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2011,
    "fotograf": "LittleGun",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:106_Bruket_Blid%C3%B6.jpg"
  },
  "gallno": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/be/G%C3%A4lln%C3%B6_July_2017_05.jpg/1280px-G%C3%A4lln%C3%B6_July_2017_05.jpg",
    "bredd": 1200,
    "hojd": 801,
    "ar": 2017,
    "fotograf": "Arild Vågen",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:G%C3%A4lln%C3%B6_July_2017_05.jpg"
  },
  "norrora": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Snickarg%C3%A5rden%2C_Norr%C3%B6ra.JPG/1280px-Snickarg%C3%A5rden%2C_Norr%C3%B6ra.JPG",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2011,
    "fotograf": "Sune Hamrin",
    "licens": "CC0",
    "licensUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    "kalla": "https://commons.wikimedia.org/wiki/File:Snickarg%C3%A5rden,_Norr%C3%B6ra.JPG"
  },
  "nattaro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/%C3%96stra_N%C3%A5ttar%C3%B6_juli_2009.png/1280px-%C3%96stra_N%C3%A5ttar%C3%B6_juli_2009.png",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2009,
    "fotograf": "M0aslu1001",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:%C3%96stra_N%C3%A5ttar%C3%B6_juli_2009.png"
  },
  "ingmarso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/Ingsmars%C3%B62.jpg/1280px-Ingsmars%C3%B62.jpg",
    "bredd": 1200,
    "hojd": 803,
    "ar": 2011,
    "fotograf": "Ankara",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ingsmars%C3%B62.jpg"
  },
  "namdo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Wikipedia_namdobote.jpg/1280px-Wikipedia_namdobote.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2006,
    "fotograf": "Unsound at Swedish Wikipedia",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "kalla": "https://commons.wikimedia.org/wiki/File:Wikipedia_namdobote.jpg"
  },
  "svartso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Svarts%C3%B6_Alsvik.jpg/1280px-Svarts%C3%B6_Alsvik.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2009,
    "fotograf": "Lidingo",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Svarts%C3%B6_Alsvik.jpg"
  },
  "runmaro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Runmar%C3%B6_-_KMB_-_16001000453864.jpg/1280px-Runmar%C3%B6_-_KMB_-_16001000453864.jpg",
    "bredd": 1200,
    "hojd": 801,
    "ar": 2010,
    "fotograf": "Jan Augustsson",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Runmar%C3%B6_-_KMB_-_16001000453864.jpg"
  },
  "resaro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Resaro_waterfront_%287410383928%29.jpg/1280px-Resaro_waterfront_%287410383928%29.jpg",
    "bredd": 1200,
    "hojd": 418,
    "ar": 2012,
    "fotograf": "Bengt Nyman from Vaxholm, Sweden",
    "licens": "CC BY 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Resaro_waterfront_(7410383928).jpg"
  },
  "husaro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Husar%C3%B6_harbour_01.jpg/1280px-Husar%C3%B6_harbour_01.jpg",
    "bredd": 1200,
    "hojd": 435,
    "ar": 2024,
    "fotograf": "Sinikka Halme",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Husar%C3%B6_harbour_01.jpg"
  },
  "fejan": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Kongohuset.JPG/1280px-Kongohuset.JPG",
    "bredd": 1200,
    "hojd": 1600,
    "ar": 2008,
    "fotograf": "Niklas Jakobsen",
    "licens": "Public domain",
    "licensUrl": null,
    "kalla": "https://commons.wikimedia.org/wiki/File:Kongohuset.JPG"
  },
  "rodloga": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/D810_0351_%2814725125812%29.jpg/1280px-D810_0351_%2814725125812%29.jpg",
    "bredd": 1200,
    "hojd": 801,
    "ar": 2014,
    "fotograf": "Bengt Nyman from Vaxholm, Sweden",
    "licens": "CC BY 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:D810_0351_(14725125812).jpg"
  },
  "singo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/NZ7_0575_%2852270337265%29.jpg/1280px-NZ7_0575_%2852270337265%29.jpg",
    "bredd": 1200,
    "hojd": 622,
    "ar": 2022,
    "fotograf": "Bengt Nyman from Vaxholm, Sweden",
    "licens": "CC BY-SA 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:NZ7_0575_(52270337265).jpg"
  },
  "lido": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Lid%C3%B6_kvarn.JPG/1280px-Lid%C3%B6_kvarn.JPG",
    "bredd": 1200,
    "hojd": 1361,
    "ar": 2012,
    "fotograf": "Einarspetz",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Lid%C3%B6_kvarn.JPG"
  },
  "asko": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/84/Ask%C3%B6_Laboratory.jpg/1280px-Ask%C3%B6_Laboratory.jpg",
    "bredd": 1200,
    "hojd": 899,
    "ar": 2009,
    "fotograf": "Hans Hillewaert",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ask%C3%B6_Laboratory.jpg"
  },
  "toro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/Tor%C3%B6_kyrka_2015b.jpg/1280px-Tor%C3%B6_kyrka_2015b.jpg",
    "bredd": 1200,
    "hojd": 886,
    "ar": 2015,
    "fotograf": "Holger.Ellgaard",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Tor%C3%B6_kyrka_2015b.jpg"
  },
  "fjardlang": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Fjardlang_P9230090_%2852103910%29.jpg/1280px-Fjardlang_P9230090_%2852103910%29.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2000,
    "fotograf": "oskar karlin",
    "licens": "CC BY-SA 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Fjardlang_P9230090_(52103910).jpg"
  },
  "rindo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7a/Oskar_Fredrikson_-_panoramio.jpg/1280px-Oskar_Fredrikson_-_panoramio.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2008,
    "fotograf": "Carlo Pelagalli",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Oskar_Fredrikson_-_panoramio.jpg"
  },
  "yxlan": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/108_Duvn%C3%A4s_brygga_Yxlan.jpg/1280px-108_Duvn%C3%A4s_brygga_Yxlan.jpg",
    "bredd": 1200,
    "hojd": 745,
    "ar": 2011,
    "fotograf": "LittleGun",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:108_Duvn%C3%A4s_brygga_Yxlan.jpg"
  },
  "kymmendo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0f/Kymmend%C3%B62010b.jpg/1280px-Kymmend%C3%B62010b.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2010,
    "fotograf": "Ankara",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Kymmend%C3%B62010b.jpg"
  },
  "bullero": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/Bulleron_house.jpg/1280px-Bulleron_house.jpg",
    "bredd": 1200,
    "hojd": 750,
    "ar": 2016,
    "fotograf": "Esquilo",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Bulleron_house.jpg"
  },
  "vindo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/Vind%C3%B6_hamn_01.jpg/1280px-Vind%C3%B6_hamn_01.jpg",
    "bredd": 1200,
    "hojd": 718,
    "ar": 2021,
    "fotograf": "Bengt Oberger",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Vind%C3%B6_hamn_01.jpg"
  },
  "smadalaro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/Sm%C3%A5dalar%C3%B6%2C_2016z.jpg/1280px-Sm%C3%A5dalar%C3%B6%2C_2016z.jpg",
    "bredd": 1200,
    "hojd": 872,
    "ar": 2016,
    "fotograf": "Holger.Ellgaard",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Sm%C3%A5dalar%C3%B6,_2016z.jpg"
  },
  "musko": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/83/Arbottna%2C_Bruksholmen%2C_2017.jpg/1280px-Arbottna%2C_Bruksholmen%2C_2017.jpg",
    "bredd": 1200,
    "hojd": 853,
    "ar": 2017,
    "fotograf": "Holger.Ellgaard",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Arbottna,_Bruksholmen,_2017.jpg"
  },
  "adelso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bd/Kungsh%C3%B6garna_Adels%C3%B6_48_4_September_2013_04.jpg/1280px-Kungsh%C3%B6garna_Adels%C3%B6_48_4_September_2013_04.jpg",
    "bredd": 1200,
    "hojd": 801,
    "ar": 2013,
    "fotograf": "Arild Vågen",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Kungsh%C3%B6garna_Adels%C3%B6_48_4_September_2013_04.jpg"
  },
  "ingaro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Ingar%C3%B6_varv.jpg/1280px-Ingar%C3%B6_varv.jpg",
    "bredd": 1200,
    "hojd": 750,
    "ar": 2012,
    "fotograf": "Esquilo",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ingar%C3%B6_varv.jpg"
  },
  "svenska-hogarna": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Svenska_H%C3%B6garna_June_2014_03.jpg/1280px-Svenska_H%C3%B6garna_June_2014_03.jpg",
    "bredd": 1200,
    "hojd": 801,
    "ar": 2014,
    "fotograf": "Arild Vågen",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Svenska_H%C3%B6garna_June_2014_03.jpg"
  },
  "huvudskar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Huvudskar_fyr.JPG/1280px-Huvudskar_fyr.JPG",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2003,
    "fotograf": "E94flu",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Huvudskar_fyr.JPG"
  },
  "hasselo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a9/DIMG_9996_%285891696241%29.jpg/1280px-DIMG_9996_%285891696241%29.jpg",
    "bredd": 1200,
    "hojd": 795,
    "ar": 2010,
    "fotograf": "Bengt Nyman from Vaxholm, Sweden",
    "licens": "CC BY 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:DIMG_9996_(5891696241).jpg"
  },
  "ormskar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4e/Ormsk%C3%A4rs_kummel.jpg/1280px-Ormsk%C3%A4rs_kummel.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2016,
    "fotograf": "Gotogo",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ormsk%C3%A4rs_kummel.jpg"
  },
  "norrpada": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e3/Norrpada_pelarorden_4.jpg/1280px-Norrpada_pelarorden_4.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2018,
    "fotograf": "LittleGun",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Norrpada_pelarorden_4.jpg"
  },
  "grasko": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Gr%C3%A4sk%C3%B6huset.jpg/1280px-Gr%C3%A4sk%C3%B6huset.jpg",
    "bredd": 1200,
    "hojd": 798,
    "ar": 2009,
    "fotograf": "Christopher Björk",
    "licens": "CC0",
    "licensUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    "kalla": "https://commons.wikimedia.org/wiki/File:Gr%C3%A4sk%C3%B6huset.jpg"
  },
  "storholmen": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/Linje_80%2C_Storholmen_from_the_south.jpg/1280px-Linje_80%2C_Storholmen_from_the_south.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2023,
    "fotograf": "Gerda Arendt",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Linje_80,_Storholmen_from_the_south.jpg"
  },
  "ulvon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/09A_Sandvikens_forna_fiskel%C3%A4ge_p%C3%A5_norra_Ulv%C3%B6n.jpg/1280px-09A_Sandvikens_forna_fiskel%C3%A4ge_p%C3%A5_norra_Ulv%C3%B6n.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2010,
    "fotograf": "Geological Survey of Sweden SGU from Sweden",
    "licens": "CC BY 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:09A_Sandvikens_forna_fiskel%C3%A4ge_p%C3%A5_norra_Ulv%C3%B6n.jpg"
  },
  "gotland": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/Helgumannen_%282%29_hq.JPG/1280px-Helgumannen_%282%29_hq.JPG",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2010,
    "fotograf": "Schorle",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Helgumannen_(2)_hq.JPG"
  },
  "oland": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/Resmo%2CKvarnar_vid_Gynge_h%C3%B6g_01.jpg/1280px-Resmo%2CKvarnar_vid_Gynge_h%C3%B6g_01.jpg",
    "bredd": 1200,
    "hojd": 801,
    "ar": 2017,
    "fotograf": "Bernt Fransson,Lindås",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Resmo,Kvarnar_vid_Gynge_h%C3%B6g_01.jpg"
  },
  "branno": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Br%C3%A4nn%C3%B6_%2C_husIMG_7236_%2B.JPG/1280px-Br%C3%A4nn%C3%B6_%2C_husIMG_7236_%2B.JPG",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2015,
    "fotograf": "Semin",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Br%C3%A4nn%C3%B6_,_husIMG_7236_%2B.JPG"
  },
  "styrso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0a/The_Island_Styrs%C3%B6.jpg/1280px-The_Island_Styrs%C3%B6.jpg",
    "bredd": 1200,
    "hojd": 803,
    "ar": 2011,
    "fotograf": "Nathan Meijer",
    "licens": "CC BY 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:The_Island_Styrs%C3%B6.jpg"
  },
  "vrango": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Vrango.JPG/1280px-Vrango.JPG",
    "bredd": 1200,
    "hojd": 797,
    "ar": 2005,
    "fotograf": "Gamborg",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "kalla": "https://commons.wikimedia.org/wiki/File:Vrango.JPG"
  },
  "donso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c4/Dons%C3%B6_July_2024_02.jpg/1280px-Dons%C3%B6_July_2024_02.jpg",
    "bredd": 1200,
    "hojd": 801,
    "ar": 2024,
    "fotograf": "ArildV",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Dons%C3%B6_July_2024_02.jpg"
  },
  "tynningo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Cable_ferry_Linea_on_Tynning%C3%B6leden_by_Tynning%C3%B6_ferry_slip_01.jpg/1280px-Cable_ferry_Linea_on_Tynning%C3%B6leden_by_Tynning%C3%B6_ferry_slip_01.jpg",
    "bredd": 1200,
    "hojd": 854,
    "ar": 2022,
    "fotograf": "Sinikka Halme",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Cable_ferry_Linea_on_Tynning%C3%B6leden_by_Tynning%C3%B6_ferry_slip_01.jpg"
  },
  "birka": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ac/BirkaExcavation1.png/1280px-BirkaExcavation1.png",
    "bredd": 1200,
    "hojd": 788,
    "ar": 2004,
    "fotograf": "Alex Peterson",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "kalla": "https://commons.wikimedia.org/wiki/File:BirkaExcavation1.png"
  },
  "lilla-karlso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Lilla_Karls%C3%B6-1.jpg/1280px-Lilla_Karls%C3%B6-1.jpg",
    "bredd": 1200,
    "hojd": 463,
    "ar": 2009,
    "fotograf": "David Castor",
    "licens": "Public domain",
    "licensUrl": null,
    "kalla": "https://commons.wikimedia.org/wiki/File:Lilla_Karls%C3%B6-1.jpg"
  },
  "hemson": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/Hems%C3%B6_f%C3%A4stning_01.jpg/1280px-Hems%C3%B6_f%C3%A4stning_01.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2003,
    "fotograf": "Hans Lindqvist",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Hems%C3%B6_f%C3%A4stning_01.jpg"
  },
  "faro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Rauks_%283881539849%29.jpg/1280px-Rauks_%283881539849%29.jpg",
    "bredd": 1200,
    "hojd": 803,
    "ar": 2009,
    "fotograf": "allen watkin from London, UK",
    "licens": "CC BY-SA 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Rauks_(3881539849).jpg"
  },
  "trysunda": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Trysunda1.jpg/1280px-Trysunda1.jpg",
    "bredd": 1200,
    "hojd": 875,
    "ar": 2006,
    "fotograf": "Skogsfrun",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Trysunda1.jpg"
  },
  "hano": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f9/HanoFyr20150724-10.JPG/1280px-HanoFyr20150724-10.JPG",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2015,
    "fotograf": "Patrik Nylin",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:HanoFyr20150724-10.JPG"
  },
  "svartloga": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Svartl%C3%B6ga%2C_sj%C3%B6bodar.jpg/1280px-Svartl%C3%B6ga%2C_sj%C3%B6bodar.jpg",
    "bredd": 1200,
    "hojd": 750,
    "ar": 2013,
    "fotograf": "Esquilo",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Svartl%C3%B6ga,_sj%C3%B6bodar.jpg"
  },
  "visingso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3f/Brahekyrkan_view01.jpg/1280px-Brahekyrkan_view01.jpg",
    "bredd": 1200,
    "hojd": 1037,
    "ar": 2006,
    "fotograf": "Håkan Svensson (Xauxa)",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Brahekyrkan_view01.jpg"
  },
  "ven": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2b/Ven-from-east.jpg/1280px-Ven-from-east.jpg",
    "bredd": 1200,
    "hojd": 659,
    "ar": 2018,
    "fotograf": "Bjørn Christian Tørrissen",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ven-from-east.jpg"
  },
  "tjaro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Tjaro20110725-34.JPG/1280px-Tjaro20110725-34.JPG",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2011,
    "fotograf": "Patrik Nylin",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Tjaro20110725-34.JPG"
  },
  "ockero": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/Northern_Archipelago%2C_Gothenburg_-_panoramio.jpg/1280px-Northern_Archipelago%2C_Gothenburg_-_panoramio.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2016,
    "fotograf": "Alexey Komarov",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Northern_Archipelago,_Gothenburg_-_panoramio.jpg"
  },
  "roro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7d/Klappersten.jpg/1280px-Klappersten.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2008,
    "fotograf": "Björn J.",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Klappersten.jpg"
  },
  "holmon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Holm%C3%B6n_01.JPG/1280px-Holm%C3%B6n_01.JPG",
    "bredd": 1200,
    "hojd": 803,
    "ar": 2011,
    "fotograf": "Jopparn",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Holm%C3%B6n_01.JPG"
  },
  "marstrand": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Marstrand_32-1_RA_10157700320001_IMG_9631.jpg/1280px-Marstrand_32-1_RA_10157700320001_IMG_9631.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2016,
    "fotograf": "Bjoertvedt",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Marstrand_32-1_RA_10157700320001_IMG_9631.jpg"
  },
  "smogen": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3e/Sm%C3%B6genbryggan_2016.jpg/1280px-Sm%C3%B6genbryggan_2016.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2017,
    "fotograf": "Kuriosatempel",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Sm%C3%B6genbryggan_2016.jpg"
  },
  "lysekil": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d9/S%C3%B6dra_hamnen_och_Landsv%C3%A4gsgatan_i_Lysekil.jpg/1280px-S%C3%B6dra_hamnen_och_Landsv%C3%A4gsgatan_i_Lysekil.jpg",
    "bredd": 1200,
    "hojd": 881,
    "ar": 2016,
    "fotograf": "W.carter",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:S%C3%B6dra_hamnen_och_Landsv%C3%A4gsgatan_i_Lysekil.jpg"
  },
  "kosterhavet": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Gangar.jpg/1280px-Gangar.jpg",
    "bredd": 1200,
    "hojd": 1197,
    "ar": 2009,
    "fotograf": "Svante Hultengren",
    "licens": "CC BY 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Gangar.jpg"
  },
  "grebbestad": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/Grebbestad_2007_feb_24.jpg/1280px-Grebbestad_2007_feb_24.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2007,
    "fotograf": "Ingth",
    "licens": "Public domain",
    "licensUrl": null,
    "kalla": "https://commons.wikimedia.org/wiki/File:Grebbestad_2007_feb_24.jpg"
  },
  "fjallbacka": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Fj%C3%A4llbacka_von_oben.jpg/1280px-Fj%C3%A4llbacka_von_oben.jpg",
    "bredd": 1200,
    "hojd": 442,
    "ar": 2008,
    "fotograf": "F.A.E.",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Fj%C3%A4llbacka_von_oben.jpg"
  },
  "grundsund": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e7/Grundsund_2015%2C_4.JPG/1280px-Grundsund_2015%2C_4.JPG",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2015,
    "fotograf": "I99pema",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Grundsund_2015,_4.JPG"
  },
  "hamburgsund": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Hamburgsund_sundet.jpg/1280px-Hamburgsund_sundet.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2007,
    "fotograf": "Ingmar Thoresson",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "kalla": "https://commons.wikimedia.org/wiki/File:Hamburgsund_sundet.jpg"
  },
  "karingon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/K%C3%A4ring%C3%B6n_01.jpg/1280px-K%C3%A4ring%C3%B6n_01.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2006,
    "fotograf": "Greverod (sv.wikipedia)",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "kalla": "https://commons.wikimedia.org/wiki/File:K%C3%A4ring%C3%B6n_01.jpg"
  },
  "orust": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Hen%C3%A5n%2C_den_18_aug_2006%2C_bild_1.JPG/1280px-Hen%C3%A5n%2C_den_18_aug_2006%2C_bild_1.JPG",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2006,
    "fotograf": "Västgöten (Harri Blomberg)",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "kalla": "https://commons.wikimedia.org/wiki/File:Hen%C3%A5n,_den_18_aug_2006,_bild_1.JPG"
  },
  "tjorn": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/Berga_Strand_marina_on_Tj%C3%B6rn.jpg/1280px-Berga_Strand_marina_on_Tj%C3%B6rn.jpg",
    "bredd": 1200,
    "hojd": 677,
    "ar": 2016,
    "fotograf": "Ingwik",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Berga_Strand_marina_on_Tj%C3%B6rn.jpg"
  },
  "kungshamn": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Kungshamn_sm%C3%B6gen.jpg/1280px-Kungshamn_sm%C3%B6gen.jpg",
    "bredd": 1200,
    "hojd": 808,
    "ar": 2005,
    "fotograf": "Matthias Prinke",
    "licens": "CC BY-SA 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Kungshamn_sm%C3%B6gen.jpg"
  },
  "pater-noster": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/150810-1_Pater_Noster_Marstrand.JPG/1280px-150810-1_Pater_Noster_Marstrand.JPG",
    "bredd": 1200,
    "hojd": 675,
    "ar": 2015,
    "fotograf": "HasBS",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:150810-1_Pater_Noster_Marstrand.JPG"
  },
  "vinga": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/Vinga.jpg/1280px-Vinga.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2007,
    "fotograf": "9or Svensson",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "kalla": "https://commons.wikimedia.org/wiki/File:Vinga.jpg"
  },
  "hono": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/35/H%C3%B6n%C3%B6_kyrka.jpg/1280px-H%C3%B6n%C3%B6_kyrka.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2006,
    "fotograf": "Tor Svensson",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "kalla": "https://commons.wikimedia.org/wiki/File:H%C3%B6n%C3%B6_kyrka.jpg"
  },
  "gullholmen": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/29/Gullholmen.JPG/1280px-Gullholmen.JPG",
    "bredd": 1200,
    "hojd": 904,
    "ar": 2007,
    "fotograf": "Tommy Karlsson",
    "licens": "Public domain",
    "licensUrl": null,
    "kalla": "https://commons.wikimedia.org/wiki/File:Gullholmen.JPG"
  },
  "kladesholmen": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/96/Kl%C3%A4desholmen1.jpg/1280px-Kl%C3%A4desholmen1.jpg",
    "bredd": 1200,
    "hojd": 678,
    "ar": 2011,
    "fotograf": "Jonipoon",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Kl%C3%A4desholmen1.jpg"
  },
  "astol": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/60/%C3%85stol_-_KMB_-_16001000041804.jpg/1280px-%C3%85stol_-_KMB_-_16001000041804.jpg",
    "bredd": 1200,
    "hojd": 794,
    "ar": null,
    "fotograf": "Pål-Nils Nilsson",
    "licens": "Public domain",
    "licensUrl": null,
    "kalla": "https://commons.wikimedia.org/wiki/File:%C3%85stol_-_KMB_-_16001000041804.jpg"
  },
  "graddo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Gr%C3%A4dd%C3%B6_Marina_%2814568186667%29.jpg/1280px-Gr%C3%A4dd%C3%B6_Marina_%2814568186667%29.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2014,
    "fotograf": "Jukka from HELSINKI, Finland",
    "licens": "CC BY 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Gr%C3%A4dd%C3%B6_Marina_(14568186667).jpg"
  },
  "vaddo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/R%C3%B6nnsk%C3%A4rs_udde_5.jpg/1280px-R%C3%B6nnsk%C3%A4rs_udde_5.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2020,
    "fotograf": "Krr005",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:R%C3%B6nnsk%C3%A4rs_udde_5.jpg"
  },
  "galo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/G%C3%A5l%C3%B6.jpg/1280px-G%C3%A5l%C3%B6.jpg",
    "bredd": 1200,
    "hojd": 675,
    "ar": 2018,
    "fotograf": "Peter Bures",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:G%C3%A5l%C3%B6.jpg"
  },
  "morko": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/M%C3%B6rk%C3%B6_kyrka_2021.jpg/1280px-M%C3%B6rk%C3%B6_kyrka_2021.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2021,
    "fotograf": "TS Eriksson",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:M%C3%B6rk%C3%B6_kyrka_2021.jpg"
  },
  "ekno": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/Ekn%C3%B6_brygga.jpg/1280px-Ekn%C3%B6_brygga.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2012,
    "fotograf": "Esquilo",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ekn%C3%B6_brygga.jpg"
  },
  "asperon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/Asper%C3%B6_July_2025_01.jpg/1280px-Asper%C3%B6_July_2025_01.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2025,
    "fotograf": "ArildV",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Asper%C3%B6_July_2025_01.jpg"
  },
  "djuro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e0/DIMG_1020_%286001707836%29.jpg/1280px-DIMG_1020_%286001707836%29.jpg",
    "bredd": 1200,
    "hojd": 565,
    "ar": 2011,
    "fotograf": "Bengt Nyman from Vaxholm, Sweden",
    "licens": "CC BY 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:DIMG_1020_(6001707836).jpg"
  },
  "gotska-sandon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Bredsandsudde_Gotska_Sand%C3%B6n.jpg/1280px-Bredsandsudde_Gotska_Sand%C3%B6n.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2016,
    "fotograf": "Catasa",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Bredsandsudde_Gotska_Sand%C3%B6n.jpg"
  },
  "aspo-blekinge": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ec/G%C3%A4raviken%2C_Asp%C3%B6%2C_Karlskrona.jpg/1280px-G%C3%A4raviken%2C_Asp%C3%B6%2C_Karlskrona.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2008,
    "fotograf": "Magnus Bäck",
    "licens": "Public domain",
    "licensUrl": null,
    "kalla": "https://commons.wikimedia.org/wiki/File:G%C3%A4raviken,_Asp%C3%B6,_Karlskrona.jpg"
  },
  "bla-jungfrun": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/0047Bl%C3%A5_Jungfruns_nationalpark.jpg/1280px-0047Bl%C3%A5_Jungfruns_nationalpark.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2018,
    "fotograf": "L.G.foto",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:0047Bl%C3%A5_Jungfruns_nationalpark.jpg"
  },
  "dyron": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Stora_Dyr%C3%B6n_July_2023_04.jpg/1280px-Stora_Dyr%C3%B6n_July_2023_04.jpg",
    "bredd": 1200,
    "hojd": 801,
    "ar": 2023,
    "fotograf": "Arild Vågen",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Stora_Dyr%C3%B6n_July_2023_04.jpg"
  },
  "graso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Gr%C3%A4s%C3%B61801.jpg/1280px-Gr%C3%A4s%C3%B61801.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2018,
    "fotograf": "Ulkl",
    "licens": "Public domain",
    "licensUrl": null,
    "kalla": "https://commons.wikimedia.org/wiki/File:Gr%C3%A4s%C3%B61801.jpg"
  },
  "orskar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/60/Uppland_%C3%96rsk%C3%A4r_Lighthouse_%2814164387552%29.jpg/1280px-Uppland_%C3%96rsk%C3%A4r_Lighthouse_%2814164387552%29.jpg",
    "bredd": 1200,
    "hojd": 1600,
    "ar": 2014,
    "fotograf": "Peyman Zehtab Fard",
    "licens": "CC BY 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Uppland_%C3%96rsk%C3%A4r_Lighthouse_(14164387552).jpg"
  },
  "harstena": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Harstena_-_KMB_-_16000300022260.jpg/1280px-Harstena_-_KMB_-_16000300022260.jpg",
    "bredd": 1200,
    "hojd": 805,
    "ar": 1991,
    "fotograf": "Jan Norrman",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Harstena_-_KMB_-_16000300022260.jpg"
  },
  "ringso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2c/Rings%C3%B6_-_KMB_-_16000700011323.jpg/1280px-Rings%C3%B6_-_KMB_-_16000700011323.jpg",
    "bredd": 1200,
    "hojd": 780,
    "ar": 1997,
    "fotograf": "Jan Norrman",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Rings%C3%B6_-_KMB_-_16000700011323.jpg"
  },
  "stendorren": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Stend%C3%B6rrens_naturreservat_utsikt_%C3%B6ver_sk%C3%A4rg%C3%A5rden.jpg/1280px-Stend%C3%B6rrens_naturreservat_utsikt_%C3%B6ver_sk%C3%A4rg%C3%A5rden.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2021,
    "fotograf": "Tulipasylvestris",
    "licens": "CC0",
    "licensUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    "kalla": "https://commons.wikimedia.org/wiki/File:Stend%C3%B6rrens_naturreservat_utsikt_%C3%B6ver_sk%C3%A4rg%C3%A5rden.jpg"
  },
  "granso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Gr%C3%A4ns%C3%B6_-_panoramio.jpg/1280px-Gr%C3%A4ns%C3%B6_-_panoramio.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2007,
    "fotograf": "Jan Walldén",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Gr%C3%A4ns%C3%B6_-_panoramio.jpg"
  },
  "smaskar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Sm%C3%A5sk%C3%A4ren_-_KMB_-_16000300023835.jpg/1280px-Sm%C3%A5sk%C3%A4ren_-_KMB_-_16000300023835.jpg",
    "bredd": 1200,
    "hojd": 765,
    "ar": 1994,
    "fotograf": "Jan Norrman",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Sm%C3%A5sk%C3%A4ren_-_KMB_-_16000300023835.jpg"
  },
  "sandskar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/11/Sandsk%C3%A4r_-_KMB_-_16000300023797.jpg/1280px-Sandsk%C3%A4r_-_KMB_-_16000300023797.jpg",
    "bredd": 1200,
    "hojd": 767,
    "ar": 1994,
    "fotograf": "Jan Norrman",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Sandsk%C3%A4r_-_KMB_-_16000300023797.jpg"
  },
  "maloren": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bd/Mal%C3%B6ren_-_KMB_-_16000300023810.jpg/1280px-Mal%C3%B6ren_-_KMB_-_16000300023810.jpg",
    "bredd": 1200,
    "hojd": 759,
    "ar": 1994,
    "fotograf": "Jan Norrman",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Mal%C3%B6ren_-_KMB_-_16000300023810.jpg"
  },
  "arkosund": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e8/Ark%C3%B6sund.jpg/1280px-Ark%C3%B6sund.jpg",
    "bredd": 1200,
    "hojd": 850,
    "ar": 2006,
    "fotograf": "Gustavb",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ark%C3%B6sund.jpg"
  },
  "furon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Furo_lotsstuga.jpg/1280px-Furo_lotsstuga.jpg",
    "bredd": 1200,
    "hojd": 758,
    "ar": 2010,
    "fotograf": "Anchor2009",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Furo_lotsstuga.jpg"
  },
  "misterhult": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Furon.JPG/1280px-Furon.JPG",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2010,
    "fotograf": "Anchor2009",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Furon.JPG"
  },
  "runno": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Runn%C3%B6_1.jpg/1280px-Runn%C3%B6_1.jpg",
    "bredd": 1200,
    "hojd": 750,
    "ar": 2013,
    "fotograf": "Anchor2009",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Runn%C3%B6_1.jpg"
  },
  "limon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/81/Lim%C3%B6n23.JPG/1280px-Lim%C3%B6n23.JPG",
    "bredd": 1200,
    "hojd": 763,
    "ar": 2012,
    "fotograf": "Einarspetz",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Lim%C3%B6n23.JPG"
  },
  "agon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2f/Ag%C3%B6hamn21500001410679.jpg/1280px-Ag%C3%B6hamn21500001410679.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2005,
    "fotograf": "Daniel Olsson, Länsmuseet Gävleborg",
    "licens": "CC BY-SA 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ag%C3%B6hamn21500001410679.jpg"
  },
  "kuggorarna": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5e/Kugg%C3%B6rarna.jpg/1280px-Kugg%C3%B6rarna.jpg",
    "bredd": 1200,
    "hojd": 575,
    "ar": 2009,
    "fotograf": "Iin208",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Kugg%C3%B6rarna.jpg"
  },
  "rodkallen": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/R%C3%B6dkallen.jpg/1280px-R%C3%B6dkallen.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2004,
    "fotograf": "Marcusroos",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:R%C3%B6dkallen.jpg"
  },
  "hallands-vadero": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/0133Hallands_V%C3%A4der%C3%B6_naturreservat.jpg/1280px-0133Hallands_V%C3%A4der%C3%B6_naturreservat.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2019,
    "fotograf": "L.G.foto",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:0133Hallands_V%C3%A4der%C3%B6_naturreservat.jpg"
  },
  "nidingen": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Nidingen.jpg/1280px-Nidingen.jpg",
    "bredd": 1200,
    "hojd": 806,
    "ar": 2013,
    "fotograf": "L.G.foto",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Nidingen.jpg"
  },
  "vendelso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/11/Vendels%C3%B6_2011_-_Fr%C3%A5n_havet.jpg/1280px-Vendels%C3%B6_2011_-_Fr%C3%A5n_havet.jpg",
    "bredd": 1200,
    "hojd": 614,
    "ar": 2011,
    "fotograf": "Green Yoshi",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Vendels%C3%B6_2011_-_Fr%C3%A5n_havet.jpg"
  },
  "djuro-nationalpark": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Utsikt_mot_Timmerholmarna_Djur%C3%B6.jpg/1280px-Utsikt_mot_Timmerholmarna_Djur%C3%B6.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2014,
    "fotograf": "Torbjörn Einarsson from Stockholm, Sweden",
    "licens": "CC BY 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Utsikt_mot_Timmerholmarna_Djur%C3%B6.jpg"
  },
  "brommo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Bromm%C3%B6_fr%C3%A5n_Tors%C3%B6.JPG/1280px-Bromm%C3%B6_fr%C3%A5n_Tors%C3%B6.JPG",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2012,
    "fotograf": "ChrisPsi",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Bromm%C3%B6_fr%C3%A5n_Tors%C3%B6.JPG"
  },
  "luro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b4/Skulptur_lur%C3%B6.jpg/1280px-Skulptur_lur%C3%B6.jpg",
    "bredd": 1200,
    "hojd": 750,
    "ar": 2009,
    "fotograf": "Enricokamasa",
    "licens": "Public domain",
    "licensUrl": null,
    "kalla": "https://commons.wikimedia.org/wiki/File:Skulptur_lur%C3%B6.jpg"
  },
  "kallandso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/L%C3%A4ck%C3%B6_slott%2C_den_13_juli_2006%2C_bild_1.JPG/1280px-L%C3%A4ck%C3%B6_slott%2C_den_13_juli_2006%2C_bild_1.JPG",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2006,
    "fotograf": "Harri Blomberg",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "kalla": "https://commons.wikimedia.org/wiki/File:L%C3%A4ck%C3%B6_slott,_den_13_juli_2006,_bild_1.JPG"
  },
  "utklippan": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Kustbilder_f%C3%B6r_LST_Utklippan345.jpg/1280px-Kustbilder_f%C3%B6r_LST_Utklippan345.jpg",
    "bredd": 1200,
    "hojd": 798,
    "ar": 2008,
    "fotograf": "L.G.foto",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Kustbilder_f%C3%B6r_LST_Utklippan345.jpg"
  },
  "tarno": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/Tarno2.JPG/1280px-Tarno2.JPG",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2004,
    "fotograf": "Patrik Nylin",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Tarno2.JPG"
  },
  "hastholmen-ytteron": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/71/Senoren_-_G%C3%A5sefj%C3%A4rden_-_Ytter%C3%B6n.JPG/1280px-Senoren_-_G%C3%A5sefj%C3%A4rden_-_Ytter%C3%B6n.JPG",
    "bredd": 1200,
    "hojd": 797,
    "ar": 2010,
    "fotograf": "Boatbuilder",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Senoren_-_G%C3%A5sefj%C3%A4rden_-_Ytter%C3%B6n.JPG"
  },
  "stora-karlso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Excursion_to_Stora_Karls%C3%B6.jpg/1280px-Excursion_to_Stora_Karls%C3%B6.jpg",
    "bredd": 1200,
    "hojd": 834,
    "ar": 1996,
    "fotograf": "N Stjerna",
    "licens": "CC BY 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Excursion_to_Stora_Karls%C3%B6.jpg"
  },
  "furilden": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f6/Abandoned_limestone_quarry_on_Furilden_Gotland_1.jpg/1280px-Abandoned_limestone_quarry_on_Furilden_Gotland_1.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2006,
    "fotograf": "W.carter / Ann-Sophie Qvarnström",
    "licens": "CC BY-SA 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Abandoned_limestone_quarry_on_Furilden_Gotland_1.jpg"
  },
  "asunden": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Asunden_02.jpg/1280px-Asunden_02.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2011,
    "fotograf": "Jonaldos",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Asunden_02.jpg"
  },
  "langviksskaret": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/Hummelsk%C3%A4r-S%C3%B6der%C3%B6.jpg/1280px-Hummelsk%C3%A4r-S%C3%B6der%C3%B6.jpg",
    "bredd": 1200,
    "hojd": 750,
    "ar": 2012,
    "fotograf": "Esquilo",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Hummelsk%C3%A4r-S%C3%B6der%C3%B6.jpg"
  },
  "rago": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/0012R%C3%A5g%C3%B6.jpg/1280px-0012R%C3%A5g%C3%B6.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2020,
    "fotograf": "L.G.foto",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:0012R%C3%A5g%C3%B6.jpg"
  },
  "sturko": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Sturk%C3%B6_kyrka_Exteri%C3%B6r_005.jpg/1280px-Sturk%C3%B6_kyrka_Exteri%C3%B6r_005.jpg",
    "bredd": 1200,
    "hojd": 998,
    "ar": 2017,
    "fotograf": "Bernt Fransson,Lindås",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Sturk%C3%B6_kyrka_Exteri%C3%B6r_005.jpg"
  },
  "bjorko-ockero": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Bj%C3%B6rk%C3%B6_hamn_ca_2021.jpg/1280px-Bj%C3%B6rk%C3%B6_hamn_ca_2021.jpg",
    "bredd": 1200,
    "hojd": 431,
    "ar": 2021,
    "fotograf": "Andersreilund",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Bj%C3%B6rk%C3%B6_hamn_ca_2021.jpg"
  },
  "foto": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/Fot%C3%B6_sedd_fr%C3%A5n_H%C3%B6n%C3%B6_Kl%C3%A5va.jpg/1280px-Fot%C3%B6_sedd_fr%C3%A5n_H%C3%B6n%C3%B6_Kl%C3%A5va.jpg",
    "bredd": 1200,
    "hojd": 801,
    "ar": 2017,
    "fotograf": "Mattias Blomgren",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Fot%C3%B6_sedd_fr%C3%A5n_H%C3%B6n%C3%B6_Kl%C3%A5va.jpg"
  },
  "kallo-knippla": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/View%2C_K%C3%A4ll%C3%B6-Knipplan%2C_Sweden_-_panoramio.jpg/1280px-View%2C_K%C3%A4ll%C3%B6-Knipplan%2C_Sweden_-_panoramio.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2007,
    "fotograf": "Helle Krog",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:View,_K%C3%A4ll%C3%B6-Knipplan,_Sweden_-_panoramio.jpg"
  },
  "hyppeln": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/15/Hyppeln_med_belyst_holme_%28PICT9719k%29.jpg/1280px-Hyppeln_med_belyst_holme_%28PICT9719k%29.jpg",
    "bredd": 1200,
    "hojd": 858,
    "ar": 2017,
    "fotograf": "Per A.J. Andersson",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Hyppeln_med_belyst_holme_(PICT9719k).jpg"
  },
  "kalvsund": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Bj%C3%B6rk%C3%B6-widok_na_Kalvsund.jpg/1280px-Bj%C3%B6rk%C3%B6-widok_na_Kalvsund.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2006,
    "fotograf": "Marrian Mariusz Daraż",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Bj%C3%B6rk%C3%B6-widok_na_Kalvsund.jpg"
  },
  "malmon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Malm%C3%B6n_H%C3%A4user_Hafen.JPG/1280px-Malm%C3%B6n_H%C3%A4user_Hafen.JPG",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2016,
    "fotograf": "Benreis",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Malm%C3%B6n_H%C3%A4user_Hafen.JPG"
  },
  "vaderoarna": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/Hamnen%2C_V%C3%A4der%C3%B6arna%2C_Bohusl%C3%A4n.jpg/1280px-Hamnen%2C_V%C3%A4der%C3%B6arna%2C_Bohusl%C3%A4n.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2015,
    "fotograf": "Peterkz",
    "licens": "CC BY 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Hamnen,_V%C3%A4der%C3%B6arna,_Bohusl%C3%A4n.jpg"
  },
  "lyr": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Bryggvingen_Lyr_%C3%84ng_Orust_Sweden_01.jpg/1280px-Bryggvingen_Lyr_%C3%84ng_Orust_Sweden_01.jpg",
    "bredd": 1200,
    "hojd": 837,
    "ar": 2021,
    "fotograf": "Sinikka Halme",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Bryggvingen_Lyr_%C3%84ng_Orust_Sweden_01.jpg"
  },
  "stora-nassa": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Sommar_p%C3%A5_Stora_Nassa.jpg/1280px-Sommar_p%C3%A5_Stora_Nassa.jpg",
    "bredd": 1200,
    "hojd": 610,
    "ar": 2012,
    "fotograf": "Mikael Karlsmyr",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Sommar_p%C3%A5_Stora_Nassa.jpg"
  },
  "vinon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/MS_Sedna_02.JPG/1280px-MS_Sedna_02.JPG",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2015,
    "fotograf": "Bengt Oberger",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:MS_Sedna_02.JPG"
  },
  "arno": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/36/Ut%C3%B6_hus%2C_juli_2018b.jpg/1280px-Ut%C3%B6_hus%2C_juli_2018b.jpg",
    "bredd": 1200,
    "hojd": 851,
    "ar": 2018,
    "fotograf": "Holger.Ellgaard",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ut%C3%B6_hus,_juli_2018b.jpg"
  },
  "flaton": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/14/Uddevalla_%C3%84ng%C3%B6leden_%C3%84ng%C3%B6n_and_ferry_Malin_seen_from_Fruvik_01.jpg/1280px-Uddevalla_%C3%84ng%C3%B6leden_%C3%84ng%C3%B6n_and_ferry_Malin_seen_from_Fruvik_01.jpg",
    "bredd": 1200,
    "hojd": 638,
    "ar": 2021,
    "fotograf": "Sinikka Halme",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Uddevalla_%C3%84ng%C3%B6leden_%C3%84ng%C3%B6n_and_ferry_Malin_seen_from_Fruvik_01.jpg"
  },
  "otteron": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/Ottero.JPG/1280px-Ottero.JPG",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2011,
    "fotograf": "Franke 1",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ottero.JPG"
  },
  "algon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f6/%C3%84lg%C3%B6n_fr%C3%A5n_%C3%B6st.JPG/1280px-%C3%84lg%C3%B6n_fr%C3%A5n_%C3%B6st.JPG",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2008,
    "fotograf": "ChrisPsi",
    "licens": "CC0",
    "licensUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    "kalla": "https://commons.wikimedia.org/wiki/File:%C3%84lg%C3%B6n_fr%C3%A5n_%C3%B6st.JPG"
  },
  "hogbonden": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/H%C3%B6gbonden.jpg/1280px-H%C3%B6gbonden.jpg",
    "bredd": 1200,
    "hojd": 650,
    "ar": 2006,
    "fotograf": "Henrik Sendelbach",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:H%C3%B6gbonden.jpg"
  },
  "seskaro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/97/Seskaro_Aludden.jpg/1280px-Seskaro_Aludden.jpg",
    "bredd": 1200,
    "hojd": 891,
    "ar": 2012,
    "fotograf": "Xauxa Håkan Svensson",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Seskaro_Aludden.jpg"
  },
  "torso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Tors%C3%B6bron.JPG/1280px-Tors%C3%B6bron.JPG",
    "bredd": 1200,
    "hojd": 264,
    "ar": 2012,
    "fotograf": "ChrisPsi",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Tors%C3%B6bron.JPG"
  },
  "fango": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/F%C3%A5ng%C3%B6_-_KMB_-_16000300022257.jpg/1280px-F%C3%A5ng%C3%B6_-_KMB_-_16000300022257.jpg",
    "bredd": 720,
    "hojd": 484,
    "ar": 1991,
    "fotograf": "Jan Norrman",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:F%C3%A5ng%C3%B6_-_KMB_-_16000300022257.jpg"
  },
  "norrbyskar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9c/K%C3%A4gelbanan_Norrbysk%C3%A4r_01.JPG/1280px-K%C3%A4gelbanan_Norrbysk%C3%A4r_01.JPG",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2015,
    "fotograf": "Hans Lindqvist",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:K%C3%A4gelbanan_Norrbysk%C3%A4r_01.JPG"
  },
  "hallo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b7/H%C3%A5ll%C3%B6_fyr_1.jpg/1280px-H%C3%A5ll%C3%B6_fyr_1.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2014,
    "fotograf": "Peter Krantz",
    "licens": "CC BY 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:H%C3%A5ll%C3%B6_fyr_1.jpg"
  },
  "hasslo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Hassl%C3%B6_fiske.jpg/1280px-Hassl%C3%B6_fiske.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2007,
    "fotograf": "Bjoertvedt",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Hassl%C3%B6_fiske.jpg"
  },
  "hasselo-vastervik": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Hassel%C3%B6_-_eiland_%287418854244%29.jpg/1280px-Hassel%C3%B6_-_eiland_%287418854244%29.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2012,
    "fotograf": "Kennisland",
    "licens": "CC BY-SA 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Hassel%C3%B6_-_eiland_(7418854244).jpg"
  },
  "sydkoster": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/Sillsalteriet_Sibirien_at_the_harbour_of_L%C3%A5ngeg%C3%A4rde%2C_17.08.2016.jpg/1280px-Sillsalteriet_Sibirien_at_the_harbour_of_L%C3%A5ngeg%C3%A4rde%2C_17.08.2016.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2016,
    "fotograf": "Liberaler Humanist",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Sillsalteriet_Sibirien_at_the_harbour_of_L%C3%A5ngeg%C3%A4rde,_17.08.2016.jpg"
  },
  "skafto": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cb/Fiskeb%C3%A4ckskil_03.jpg/1280px-Fiskeb%C3%A4ckskil_03.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2023,
    "fotograf": "Rémih",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Fiskeb%C3%A4ckskil_03.jpg"
  },
  "sandon-lulea": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Klubbviken_Lulea2.JPG/1280px-Klubbviken_Lulea2.JPG",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2012,
    "fotograf": "Patrik Nylin",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Klubbviken_Lulea2.JPG"
  },
  "hinderson": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/Hinders%C3%B6n_-_KMB_-_16000300022549.jpg/500px-Hinders%C3%B6n_-_KMB_-_16000300022549.jpg",
    "bredd": 1200,
    "hojd": 772,
    "ar": 1994,
    "fotograf": "Jan Norrman",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Hinders%C3%B6n_-_KMB_-_16000300022549.jpg"
  },
  "brandoskar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Old_fishing_huts_at_Br%C3%A4nd%C3%B6sk%C3%A4r.JPG/1280px-Old_fishing_huts_at_Br%C3%A4nd%C3%B6sk%C3%A4r.JPG",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2013,
    "fotograf": "Olaaaa77",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Old_fishing_huts_at_Br%C3%A4nd%C3%B6sk%C3%A4r.JPG"
  },
  "pite-ronnskar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/58/Pite_Ronnskar.jpg/1280px-Pite_Ronnskar.jpg",
    "bredd": 1200,
    "hojd": 782,
    "ar": 2015,
    "fotograf": "Stina Eriksson",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Pite_Ronnskar.jpg"
  },
  "stora-fjaderagg": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/80/Stora_Fj%C3%A4der%C3%A4gg_July_2023_03.jpg/1280px-Stora_Fj%C3%A4der%C3%A4gg_July_2023_03.jpg",
    "bredd": 1200,
    "hojd": 675,
    "ar": 2023,
    "fotograf": "ArildV",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Stora_Fj%C3%A4der%C3%A4gg_July_2023_03.jpg"
  },
  "bramon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/Br%C3%A4m%C3%B6n_-_KMB_-_16000300022994.jpg/500px-Br%C3%A4m%C3%B6n_-_KMB_-_16000300022994.jpg",
    "bredd": 1200,
    "hojd": 799,
    "ar": 1988,
    "fotograf": "Jan Norrman",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Br%C3%A4m%C3%B6n_-_KMB_-_16000300022994.jpg"
  },
  "alnon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Spikarna_Aln%C3%B6.JPG/1280px-Spikarna_Aln%C3%B6.JPG",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2011,
    "fotograf": "Vorsonnenaufgang",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Spikarna_Aln%C3%B6.JPG"
  },
  "rano": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/R%C3%A5n%C3%B6_20250802_10.jpg/1280px-R%C3%A5n%C3%B6_20250802_10.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2025,
    "fotograf": "Salgo60",
    "licens": "CC0",
    "licensUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    "kalla": "https://commons.wikimedia.org/wiki/File:R%C3%A5n%C3%B6_20250802_10.jpg"
  },
  "alo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/%C3%85l%C3%B6_Stora_Sand_och_SAT_20250805_01.jpg/1280px-%C3%85l%C3%B6_Stora_Sand_och_SAT_20250805_01.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2025,
    "fotograf": "Salgo60",
    "licens": "CC0",
    "licensUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    "kalla": "https://commons.wikimedia.org/wiki/File:%C3%85l%C3%B6_Stora_Sand_och_SAT_20250805_01.jpg"
  },
  "ladna": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/DIMG_6196_%285935011362%29.jpg/1280px-DIMG_6196_%285935011362%29.jpg",
    "bredd": 1200,
    "hojd": 643,
    "ar": 2011,
    "fotograf": "Bengt Nyman from Vaxholm, Sweden",
    "licens": "CC BY 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:DIMG_6196_(5935011362).jpg"
  },
  "siarofortet": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Siarofortet20040717-2.JPG/1280px-Siarofortet20040717-2.JPG",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2004,
    "fotograf": "Patrik Nylin",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Siarofortet20040717-2.JPG"
  },
  "tjocko": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0a/Tjock%C3%B6_fyr.jpg/1280px-Tjock%C3%B6_fyr.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2017,
    "fotograf": "Esquilo",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Tjock%C3%B6_fyr.jpg"
  },
  "ridon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Rid%C3%B6_g%C3%A5rd_M%C3%A4laren_02.jpg/1280px-Rid%C3%B6_g%C3%A5rd_M%C3%A4laren_02.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2023,
    "fotograf": "Salgo60",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Rid%C3%B6_g%C3%A5rd_M%C3%A4laren_02.jpg"
  },
  "haradskar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/H%C3%A4radsk%C3%A4r_hamn.jpg/1280px-H%C3%A4radsk%C3%A4r_hamn.jpg",
    "bredd": 1200,
    "hojd": 433,
    "ar": 2016,
    "fotograf": "Erik Wannee",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:H%C3%A4radsk%C3%A4r_hamn.jpg"
  },
  "utlangan": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Utsikt_fr%C3%A5n_Url%C3%A4ngans_fyr.jpg/1280px-Utsikt_fr%C3%A5n_Url%C3%A4ngans_fyr.jpg",
    "bredd": 1200,
    "hojd": 797,
    "ar": 2003,
    "fotograf": "Helen Simonsson",
    "licens": "CC BY-SA 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Utsikt_fr%C3%A5n_Url%C3%A4ngans_fyr.jpg"
  },
  "karon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Ronnebyfj%C3%A4rden.jpg/1280px-Ronnebyfj%C3%A4rden.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2014,
    "fotograf": "Dokos",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ronnebyfj%C3%A4rden.jpg"
  },
  "tjurko": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Tjurk%C3%B6_Herrg%C3%A5rdsviken_4208.jpg/1280px-Tjurk%C3%B6_Herrg%C3%A5rdsviken_4208.jpg",
    "bredd": 1200,
    "hojd": 806,
    "ar": 2019,
    "fotograf": "Bernt Fransson,Lindås",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Tjurk%C3%B6_Herrg%C3%A5rdsviken_4208.jpg"
  },
  "nordkoster": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Huts_at_the_V%C3%A4stra_Bryggan%2C_Nordkoster%2C_17.08.2016.jpg/1280px-Huts_at_the_V%C3%A4stra_Bryggan%2C_Nordkoster%2C_17.08.2016.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2016,
    "fotograf": "Liberaler Humanist",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Huts_at_the_V%C3%A4stra_Bryggan,_Nordkoster,_17.08.2016.jpg"
  },
  "haron": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/H%C3%A4r%C3%B6n_June_2026_03.jpg/1280px-H%C3%A4r%C3%B6n_June_2026_03.jpg",
    "bredd": 1200,
    "hojd": 675,
    "ar": 2026,
    "fotograf": "ArildV",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:H%C3%A4r%C3%B6n_June_2026_03.jpg"
  },
  "stor-rabben": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Stor_Rabben.jpg/1280px-Stor_Rabben.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2016,
    "fotograf": "Stina Eriksson",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Stor_Rabben.jpg"
  },
  "rataskar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f9/Ratask%C3%A4r_fyr_b%C3%A5k_lots.jpg/1280px-Ratask%C3%A4r_fyr_b%C3%A5k_lots.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2018,
    "fotograf": "Leif.elsby",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ratask%C3%A4r_fyr_b%C3%A5k_lots.jpg"
  },
  "eggegrund": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Eggegrund48EsbjHillberg.jpg/1280px-Eggegrund48EsbjHillberg.jpg",
    "bredd": 1200,
    "hojd": 1761,
    "ar": 2007,
    "fotograf": "Esbjörn Hillberg",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Eggegrund48EsbjHillberg.jpg"
  },
  "vato": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f8/Cloudberry_fotosafari_2011-HM-DSC_6062.jpg/1280px-Cloudberry_fotosafari_2011-HM-DSC_6062.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2011,
    "fotograf": "Holger Motzkau",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Cloudberry_fotosafari_2011-HM-DSC_6062.jpg"
  },
  "stavsudda": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/81/Stavsudda1.JPG/1280px-Stavsudda1.JPG",
    "bredd": 1200,
    "hojd": 797,
    "ar": 2010,
    "fotograf": "Stavsudda",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Stavsudda1.JPG"
  },
  "stora-kalholmen": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Stora_Kalholmen_2003-07-16_09.JPG/1280px-Stora_Kalholmen_2003-07-16_09.JPG",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2003,
    "fotograf": "Patrik Nylin",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Stora_Kalholmen_2003-07-16_09.JPG"
  },
  "varmdo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9f/Fredriksborgs_f%C3%A4stning.jpg/1280px-Fredriksborgs_f%C3%A4stning.jpg",
    "bredd": 1200,
    "hojd": 749,
    "ar": 2016,
    "fotograf": "Kateryna Baiduzha",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Fredriksborgs_f%C3%A4stning.jpg"
  },
  "lovon": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Drottningholm_Palace_%28by_Pudelek%29_1.jpg/1280px-Drottningholm_Palace_%28by_Pudelek%29_1.jpg",
    "bredd": 1200,
    "hojd": 717,
    "ar": 2015,
    "fotograf": "Pudelek",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Drottningholm_Palace_%28by_Pudelek%29_1.jpg"
  },
  "elba": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/Elba_restaurangen.JPG/1280px-Elba_restaurangen.JPG",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2013,
    "fotograf": "Dependability",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Elba_restaurangen.JPG"
  },
  "femore": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Fem%C3%B6re_naturreservat_panorama_vid_Fem%C3%B6refortet.jpg/1280px-Fem%C3%B6re_naturreservat_panorama_vid_Fem%C3%B6refortet.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2021,
    "fotograf": "Tulipasylvestris",
    "licens": "CC0",
    "licensUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    "kalla": "https://commons.wikimedia.org/wiki/File:Fem%C3%B6re_naturreservat_panorama_vid_Fem%C3%B6refortet.jpg"
  },
  "ungskar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/96/Ungsk%C3%A4r_-_KMB_-_16000700000299.jpg/500px-Ungsk%C3%A4r_-_KMB_-_16000700000299.jpg",
    "bredd": 1200,
    "hojd": 783,
    "ar": 1996,
    "fotograf": "Jan Norrman",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ungsk%C3%A4r_-_KMB_-_16000700000299.jpg"
  },
  "langoren": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/L%C3%A5ng%C3%B6ren_-_KMB_-_16000700000310.jpg/500px-L%C3%A5ng%C3%B6ren_-_KMB_-_16000700000310.jpg",
    "bredd": 1200,
    "hojd": 786,
    "ar": 1996,
    "fotograf": "Jan Norrman",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:L%C3%A5ng%C3%B6ren_-_KMB_-_16000700000310.jpg"
  },
  "kungsholmen-karlskrona": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Kungsholms_fort_-_donjon.JPG/1280px-Kungsholms_fort_-_donjon.JPG",
    "bredd": 1200,
    "hojd": 797,
    "ar": 2010,
    "fotograf": "Boatbuilder",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Kungsholms_fort_-_donjon.JPG"
  },
  "handelop": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/28/H%C3%A4ndel%C3%B6p_-_panoramio_-_Jan_Walld%C3%A9n_%282%29.jpg/1280px-H%C3%A4ndel%C3%B6p_-_panoramio_-_Jan_Walld%C3%A9n_%282%29.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2007,
    "fotograf": "Jan Walldén",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:H%C3%A4ndel%C3%B6p_-_panoramio_-_Jan_Walld%C3%A9n_%282%29.jpg"
  },
  "tjarno": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/Tj%C3%A4rn%C3%B6_marinbiologiska_laboratorium_01.JPG/1280px-Tj%C3%A4rn%C3%B6_marinbiologiska_laboratorium_01.JPG",
    "bredd": 1200,
    "hojd": 795,
    "ar": 2012,
    "fotograf": "Bengt Oberger",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Tj%C3%A4rn%C3%B6_marinbiologiska_laboratorium_01.JPG"
  },
  "salto": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d7/Salt%C3%B6_Sweden_01.png/1280px-Salt%C3%B6_Sweden_01.png",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2011,
    "fotograf": "Jonathan Haars",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Salt%C3%B6_Sweden_01.png"
  },
  "rosso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Ross%C3%B6_Hamn.jpg/960px-Ross%C3%B6_Hamn.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2012,
    "fotograf": "Kjetil Lier Svendsen",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ross%C3%B6_Hamn.jpg"
  },
  "reso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/Lex%C3%B6_p%C3%A5_Res%C3%B6_%28front%29.jpg/1280px-Lex%C3%B6_p%C3%A5_Res%C3%B6_%28front%29.jpg",
    "bredd": 1200,
    "hojd": 803,
    "ar": 2012,
    "fotograf": "Albin Olsson",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Lex%C3%B6_p%C3%A5_Res%C3%B6_%28front%29.jpg"
  },
  "hamburgo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4c/Tanum_Hamburgsunds_kapell_BBR_id_2130000000304_IMG_8232.JPG/1280px-Tanum_Hamburgsunds_kapell_BBR_id_2130000000304_IMG_8232.JPG",
    "bredd": 1200,
    "hojd": 657,
    "ar": 2013,
    "fotograf": "Bjoertvedt",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Tanum_Hamburgsunds_kapell_BBR_id_2130000000304_IMG_8232.JPG"
  },
  "ursholmen": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/Ursholmen_lighthouses_and_houses.jpg/1280px-Ursholmen_lighthouses_and_houses.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2017,
    "fotograf": "Sjö",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ursholmen_lighthouses_and_houses.jpg"
  },
  "eckero": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Visit_%C3%85land_%2811945959246%29.jpg/1280px-Visit_%C3%85land_%2811945959246%29.jpg",
    "bredd": 1200,
    "hojd": 797,
    "ar": 2009,
    "fotograf": "EHRENBERG Kommunikation",
    "licens": "CC BY-SA 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Visit_%C3%85land_%2811945959246%29.jpg"
  },
  "kobba-klintar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/Kobba_klintar_2012-07-04_image46.jpg/1280px-Kobba_klintar_2012-07-04_image46.jpg",
    "bredd": 1200,
    "hojd": 797,
    "ar": 2012,
    "fotograf": "Håkan Skogsjö",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Kobba_klintar_2012-07-04_image46.jpg"
  },
  "rodhamn": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/R%C3%B6dhamn_2011-08-06_image110.jpg/1280px-R%C3%B6dhamn_2011-08-06_image110.jpg",
    "bredd": 1200,
    "hojd": 797,
    "ar": 2011,
    "fotograf": "Håkan Skogsjö",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:R%C3%B6dhamn_2011-08-06_image110.jpg"
  },
  "aston": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fb/Skeppshamn_6.JPG/1280px-Skeppshamn_6.JPG",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2012,
    "fotograf": "Lavallen",
    "licens": "Public domain",
    "licensUrl": null,
    "kalla": "https://commons.wikimedia.org/wiki/File:Skeppshamn_6.JPG"
  },
  "ekeron-munson": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Ekebyhovs_slott_2012.jpg/1280px-Ekebyhovs_slott_2012.jpg",
    "bredd": 1200,
    "hojd": 795,
    "ar": 2012,
    "fotograf": "Arild Vågen",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Ekebyhovs_slott_2012.jpg"
  },
  "faringso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9c/Svartsj%C3%B6_slott_August_2012_03.jpg/1280px-Svartsj%C3%B6_slott_August_2012_03.jpg",
    "bredd": 1200,
    "hojd": 795,
    "ar": 2012,
    "fotograf": "Arild Vågen",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Svartsj%C3%B6_slott_August_2012_03.jpg"
  },
  "helgo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/Kaggeholms_slott_3.jpg/1280px-Kaggeholms_slott_3.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2025,
    "fotograf": "Louloumra59",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Kaggeholms_slott_3.jpg"
  },
  "karlshamns-kastell": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/0440Karlshamns_kastell.jpg/1280px-0440Karlshamns_kastell.jpg",
    "bredd": 1200,
    "hojd": 798,
    "ar": 2008,
    "fotograf": "L.G.foto",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:0440Karlshamns_kastell.jpg"
  },
  "dragso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/Br%C3%A4ndaholm%2C_kolonistugor.jpg/1280px-Br%C3%A4ndaholm%2C_kolonistugor.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2020,
    "fotograf": "Kigsz",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Br%C3%A4ndaholm%2C_kolonistugor.jpg"
  },
  "halso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/H%C3%A4ls%C3%B6_Island%2C_Northern_Archipelago%2C_Gothenburg_-_panoramio_-_Alexey_Komarov.jpg/1280px-H%C3%A4ls%C3%B6_Island%2C_Northern_Archipelago%2C_Gothenburg_-_panoramio_-_Alexey_Komarov.jpg",
    "bredd": 1200,
    "hojd": 785,
    "ar": 2016,
    "fotograf": "Alexey Komarov",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:H%C3%A4ls%C3%B6_Island%2C_Northern_Archipelago%2C_Gothenburg_-_panoramio_-_Alexey_Komarov.jpg"
  },
  "groto": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/V%C3%A4g_p%C3%A5_Gr%C3%B6t%C3%B6.JPG/1280px-V%C3%A4g_p%C3%A5_Gr%C3%B6t%C3%B6.JPG",
    "bredd": 1200,
    "hojd": 675,
    "ar": 2015,
    "fotograf": "VORDME",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:V%C3%A4g_p%C3%A5_Gr%C3%B6t%C3%B6.JPG"
  },
  "kokar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/K%C3%B6kar_Hafen_1.JPG/1280px-K%C3%B6kar_Hafen_1.JPG",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2014,
    "fotograf": "Julian Nyča",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:K%C3%B6kar_Hafen_1.JPG"
  },
  "foglo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Degerby_F%C3%B6gl%C3%B6_lotsstugan_2022-06-28.jpg/1280px-Degerby_F%C3%B6gl%C3%B6_lotsstugan_2022-06-28.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2022,
    "fotograf": "Håkan Skogsjö",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Degerby_F%C3%B6gl%C3%B6_lotsstugan_2022-06-28.jpg"
  },
  "kumlinge": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Kumlinge%2C_%C3%85land_Islands_-_panoramio_%289%29.jpg/1280px-Kumlinge%2C_%C3%85land_Islands_-_panoramio_%289%29.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2013,
    "fotograf": "L-BBE",
    "licens": "CC BY 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Kumlinge%2C_%C3%85land_Islands_-_panoramio_%289%29.jpg"
  },
  "brando": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/RoyLindmanBr%C3%A4nd%C3%B6BH.JPG/1280px-RoyLindmanBr%C3%A4nd%C3%B6BH.JPG",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2012,
    "fotograf": "Roy Lindman",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:RoyLindmanBr%C3%A4nd%C3%B6BH.JPG"
  },
  "lappo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Lappo_g%C3%A4sthamn.jpg/1280px-Lappo_g%C3%A4sthamn.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2020,
    "fotograf": "Tiina Th",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Lappo_g%C3%A4sthamn.jpg"
  },
  "jurmo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Jurmo_panorama.jpg/1280px-Jurmo_panorama.jpg",
    "bredd": 1200,
    "hojd": 307,
    "ar": 2015,
    "fotograf": "Felipe Tofani",
    "licens": "CC BY-SA 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Jurmo_panorama.jpg"
  },
  "baro": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/B%C3%A4r%C3%B6_hamn%2C_Kumlinge%2C_%C3%85land.jpg/1280px-B%C3%A4r%C3%B6_hamn%2C_Kumlinge%2C_%C3%85land.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2018,
    "fotograf": "Erik Wannee",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:B%C3%A4r%C3%B6_hamn%2C_Kumlinge%2C_%C3%85land.jpg"
  },
  "gronskar": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Gr%C3%B6nsk%C3%A4r_February_2013_01.jpg/1280px-Gr%C3%B6nsk%C3%A4r_February_2013_01.jpg",
    "bredd": 1200,
    "hojd": 801,
    "ar": 2013,
    "fotograf": "Arild Vågen",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Gr%C3%B6nsk%C3%A4r_February_2013_01.jpg"
  },
  "hogmarso": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/154_Furusundsslipen_H%C3%B6gmars%C3%B6.jpg/1280px-154_Furusundsslipen_H%C3%B6gmars%C3%B6.jpg",
    "bredd": 1200,
    "hojd": 589,
    "ar": 2011,
    "fotograf": "LittleGun",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:154_Furusundsslipen_H%C3%B6gmars%C3%B6.jpg"
  },
  "trasko-storo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a1/DIMG_6191_%285934442613%29.jpg/1280px-DIMG_6191_%285934442613%29.jpg",
    "bredd": 1200,
    "hojd": 535,
    "ar": 2011,
    "fotograf": "Bengt Nyman",
    "licens": "CC BY 2.0",
    "licensUrl": "https://creativecommons.org/licenses/by/2.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:DIMG_6191_%285934442613%29.jpg"
  },
  "aspoja": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Asp%C3%B6ja_-_KMB_-_16001000092424.jpg/1280px-Asp%C3%B6ja_-_KMB_-_16001000092424.jpg",
    "bredd": 1200,
    "hojd": 788,
    "ar": null,
    "fotograf": "Pål-Nils Nilsson / Riksantikvarieämbetet",
    "licens": "CC BY 2.5",
    "licensUrl": "https://creativecommons.org/licenses/by/2.5",
    "kalla": "https://commons.wikimedia.org/wiki/File:Asp%C3%B6ja_-_KMB_-_16001000092424.jpg"
  },
  "angeson": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Shoreline_at_%C3%84nges%C3%B6n%2C_Holm%C3%B6arna_nature_reserve.jpg/1280px-Shoreline_at_%C3%84nges%C3%B6n%2C_Holm%C3%B6arna_nature_reserve.jpg",
    "bredd": 1200,
    "hojd": 900,
    "ar": 2006,
    "fotograf": "Göran Sjöberg",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Shoreline_at_%C3%84nges%C3%B6n%2C_Holm%C3%B6arna_nature_reserve.jpg"
  },
  "getteron": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Stora_Tr%C3%A4lviken.jpg/1280px-Stora_Tr%C3%A4lviken.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2014,
    "fotograf": "Averater",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Stora_Tr%C3%A4lviken.jpg"
  },
  "vardo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/V%C3%A5rd%C3%B6_kyrka_2011-06-26_image01.jpg/1280px-V%C3%A5rd%C3%B6_kyrka_2011-06-26_image01.jpg",
    "bredd": 1200,
    "hojd": 797,
    "ar": 2011,
    "fotograf": "Håkan Skogsjö",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:V%C3%A5rd%C3%B6_kyrka_2011-06-26_image01.jpg"
  },
  "sottunga": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fa/Sottunga_view.jpg/1280px-Sottunga_view.jpg",
    "bredd": 1200,
    "hojd": 862,
    "ar": 2009,
    "fotograf": "Zejo",
    "licens": "Public domain",
    "licensUrl": null,
    "kalla": "https://commons.wikimedia.org/wiki/File:Sottunga_view.jpg"
  },
  "bassholmen": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/Bassholmen.jpg/1280px-Bassholmen.jpg",
    "bredd": 1200,
    "hojd": 1600,
    "ar": 2021,
    "fotograf": "Chris.blom.w",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Bassholmen.jpg"
  },
  "tjornekalv": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e8/Tj%C3%B6rnekalv_01.jpg/1280px-Tj%C3%B6rnekalv_01.jpg",
    "bredd": 1200,
    "hojd": 799,
    "ar": 2014,
    "fotograf": "Averater",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Tj%C3%B6rnekalv_01.jpg"
  },
  "lilla-bratton": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Lilla_Bratt%C3%B6n_fr%C3%A5n_nordv%C3%A4st.JPG/1280px-Lilla_Bratt%C3%B6n_fr%C3%A5n_nordv%C3%A4st.JPG",
    "bredd": 1200,
    "hojd": 663,
    "ar": 2013,
    "fotograf": "Eskil Malmberg",
    "licens": "CC BY-SA 4.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Lilla_Bratt%C3%B6n_fr%C3%A5n_nordv%C3%A4st.JPG"
  },
  "vidinge": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/Vidinge02.jpg/1280px-Vidinge02.jpg",
    "bredd": 1200,
    "hojd": 750,
    "ar": 2011,
    "fotograf": "Esquilo",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Vidinge02.jpg"
  },
  "sparo": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f5/Sp%C3%A5r%C3%B6_B%C3%A5k_IMG_8450.jpg/960px-Sp%C3%A5r%C3%B6_B%C3%A5k_IMG_8450.jpg",
    "bredd": 1200,
    "hojd": 800,
    "ar": 2006,
    "fotograf": "Andreas Nilsson",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:Sp%C3%A5r%C3%B6_B%C3%A5k_IMG_8450.jpg"
  },
  "angso-vasteras": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9f/%C3%84ngs%C3%B6_slott_med_parken_i_f%C3%B6rgrunden.jpg/1280px-%C3%84ngs%C3%B6_slott_med_parken_i_f%C3%B6rgrunden.jpg",
    "bredd": 1200,
    "hojd": 803,
    "ar": 2012,
    "fotograf": "Mnystedt",
    "licens": "CC BY-SA 3.0",
    "licensUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "kalla": "https://commons.wikimedia.org/wiki/File:%C3%84ngs%C3%B6_slott_med_parken_i_f%C3%B6rgrunden.jpg"
  }
}

/** Öar med ett publicerbart foto. */
export const OAR_MED_BILD = 224
