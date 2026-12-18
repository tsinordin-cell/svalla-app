/**
 * Fakta till resvägssidorna (/o/<ö>/komma-dit): pris, biljett och svar på de frågor Google visar för "båt till <ö>".
 *
 * Bakgrund (Search Console och Google 2026-12-14, projektdokumentet claude/search-console-2026-12-14.md): sidorna låg på
 * plats 10 till 20, och konkurrenterna visade pris, restid, varifrån och alla rederier. Svalla saknade pris. Toms ja
 * 2026-12-14.
 *
 * Regler:
 * - Varje svar bygger på källor i `kallor` och är kontrollerat av en oberoende Kontrollant innan det publiceras.
 * - `giltigTill` är det tidigaste slutdatumet bland priserna och tabellerna som svaren bygger på. Efter det visas varken
 *   pris, biljett eller frågorna, så att sidan aldrig visar gamla priser.
 * - Inga avgångstider i svaren (beställningsgränser får stå ordagrant).
 */

export type ResvagFraga = { fraga: string; svar: string }

export type ResvagFakta = {
  /** Metabeskrivning för sökresultatet, högst cirka 155 tecken: restid, varifrån och pris. */
  beskrivning: string
  /** Kort pristext i faktarutan, t.ex. "Vuxen 79 kr enkel (Waxholmsbolaget)". */
  pris?: string
  /** Kort biljettext i faktarutan, t.ex. "SL-biljett gäller". */
  biljett?: string
  /** Frågor och svar, i den ordning de visas. */
  faq: ResvagFraga[]
  /** Källorna som svaren bygger på. */
  kallor: string[]
  kontrollerad: string
  /** YYYY-MM-DD; efter denna dag visas inget av det här. */
  giltigTill: string
}

/** Fylls av faktagranskningen; nycklar är öarnas slug. */
export const RESVAG_FAKTA: Record<string, ResvagFakta> = {
  "fjaderholmarna": {
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w2.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000952&origPlaceId=9091001000000301&destName=Fj%C3%A4derholmarna+%28Liding%C3%B6%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/fjaderholmarna/ (kontrollerad 2026-12-14)
    beskrivning: "Båt till Fjäderholmarna: 24 min från Strömkajen med Waxholmsbolagets linje 4, SL-biljett gäller (vuxen 43 kr). Strömma går från maj 2027.",
    pris: "Vuxen 43 kr enkel med SL-biljett",
    biljett: "SL-biljett gäller på Waxholmsbolagets båt",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w2.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000952&origPlaceId=9091001000000301&destName=Fj%C3%A4derholmarna+%28Liding%C3%B6%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/fjaderholmarna/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Fjäderholmarna?", svar: "Waxholmsbolagets linje 4 från Strömkajen lägger till vid Fjäderholmarna, i vintertabellen 13 december 2026 till 11 april 2027 utan fast avgångstid. Strömmas båt från Strandvägen och Nacka Strand går först från maj 2027." },
      { fraga: "Hur lång tid tar båten till Fjäderholmarna?", svar: "Waxholmsbolagets reseplanerare anger 24 minuter från Strömkajen med linje 4. Strömmas båt från Strandvägen, som går först från maj 2027, tar 30 minuter." },
      { fraga: "Vad kostar båten till Fjäderholmarna?", svar: "En SL-enkelbiljett, 43 kr för vuxen, räcker på Waxholmsbolagets båt; Waxholmsbolagets egen enkelbiljett kostar 84 kr. Hos Strömma, som går först från maj 2027, kostar tur och retur 215 kr." },
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w2.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000952&origPlaceId=9091001000000301&destName=Fj%C3%A4derholmarna+%28Liding%C3%B6%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/fjaderholmarna/ (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Fjäderholmarna?", svar: "Ja, på Waxholmsbolagets båtar: Fjäderholmarna är en av de 44 bryggor där alla SL-biljetter gäller året runt. Strömma har egna biljetter." },
      { fraga: "Går det båt till Fjäderholmarna på vintern?", svar: "Ja, Waxholmsbolagets linje 4 angör ön i vintertabellen 13 december 2026 till 11 april 2027, utan fast avgångstid." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/wa/w2.pdf", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000952&origPlaceId=9091001000000301&destName=Fj%C3%A4derholmarna+%28Liding%C3%B6%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter", "https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor", "https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/fjaderholmarna/"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-04-11",
  },
  "sandhamn": {
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf · https://waxholmsbolaget.se/reseplanering/resmal/sandhamn · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000125&origPlaceId=9091001000004400&destName=Sandhamn+%28V%C3%A4rmd%C3%B6%29&origName=Stavsn%C3%A4s+vinterhamn+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://sl.se/biljetter/sortiment-och-regler/biljetter-for-resor-med-waxholmsbolagets-skargardsbatar · https://www.stromma.com/globalassets/sweden/stockholm/product_timetables/02_excursions/cinderella/2027/cinderella_stockholm_sandhamn_2027.pdf · https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ · https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/sandhamn/ (kontrollerad 2026-12-14)
    beskrivning: "Båt till Sandhamn från Stavsnäs vinterhamn: 54–70 min med Waxholmsbolaget, vuxen 104 kr enkel. Sommartid Cinderella från Strandvägen, från 265 kr.",
    pris: "Vuxen 104 kr enkel Stavsnäs–Sandhamn (Waxholmsbolaget)",
    biljett: "SL:s periodbiljett 30 dagar eller mer gäller 14 september–29 april",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf · https://waxholmsbolaget.se/reseplanering/resmal/sandhamn · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000125&origPlaceId=9091001000004400&destName=Sandhamn+%28V%C3%A4rmd%C3%B6%29&origName=Stavsn%C3%A4s+vinterhamn+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://sl.se/biljetter/sortiment-och-regler/biljetter-for-resor-med-waxholmsbolagets-skargardsbatar · https://www.stromma.com/globalassets/sweden/stockholm/product_timetables/02_excursions/cinderella/2027/cinderella_stockholm_sandhamn_2027.pdf · https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ · https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/sandhamn/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Sandhamn?", svar: "Waxholmsbolagets linje 16 går från Stavsnäs vinterhamn året runt. Sommartid går också Strömmas Cinderellabåt från Strandvägen, 30 april till 26 september 2027, och Strömmas kanaltur från Nybrokajen från juni 2027." },
      { fraga: "Varifrån går båten till Sandhamn?", svar: "Från Stavsnäs vinterhamn på Värmdö hela året. Sommartid går båtar också från Strömkajen (Waxholmsbolaget) och från Strandvägen och Nybrokajen (Strömma) i Stockholm." },
      { fraga: "Hur lång tid tar båten till Sandhamn?", svar: "Från Stavsnäs tar linje 16 54 till 70 minuter enligt vintertabellen 13 december 2026 till 11 april 2027. Cinderellabåten från Strandvägen tar 2 h 30 min till 2 h 45 min." },
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf · https://waxholmsbolaget.se/reseplanering/resmal/sandhamn · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000125&origPlaceId=9091001000004400&destName=Sandhamn+%28V%C3%A4rmd%C3%B6%29&origName=Stavsn%C3%A4s+vinterhamn+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://sl.se/biljetter/sortiment-och-regler/biljetter-for-resor-med-waxholmsbolagets-skargardsbatar · https://www.stromma.com/globalassets/sweden/stockholm/product_timetables/02_excursions/cinderella/2027/cinderella_stockholm_sandhamn_2027.pdf · https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ · https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/sandhamn/ (kontrollerad 2026-12-14)
      { fraga: "Vad kostar båten till Sandhamn?", svar: "Waxholmsbolagets enkelbiljett Stavsnäs–Sandhamn kostar 104 kr för vuxen och 64 kr till rabatterat pris; tur och retur kostar som två enkelbiljetter. Cinderellabåten kostar från 265 kr enkel." },
      { fraga: "Kan man åka med SL-kort till Sandhamn?", svar: "Under lågsäsong, 14 september till 29 april, gäller SL:s periodbiljetter på 30 dagar eller mer på Waxholmsbolagets båtar; enkelbiljetter och kortare biljetter gäller inte. Övrig tid behövs en biljett från Waxholmsbolaget." },
      { fraga: "Går det båt till Sandhamn på vintern?", svar: "Ja, linje 16 går från Stavsnäs flera gånger om dagen i vintertabellen 13 december 2026 till 11 april 2027." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/wa/w16.pdf", "https://waxholmsbolaget.se/reseplanering/resmal/sandhamn", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000125&origPlaceId=9091001000004400&destName=Sandhamn+%28V%C3%A4rmd%C3%B6%29&origName=Stavsn%C3%A4s+vinterhamn+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten", "https://sl.se/biljetter/sortiment-och-regler/biljetter-for-resor-med-waxholmsbolagets-skargardsbatar", "https://www.stromma.com/globalassets/sweden/stockholm/product_timetables/02_excursions/cinderella/2027/cinderella_stockholm_sandhamn_2027.pdf", "https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/", "https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/sandhamn/"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-04-11",
  },
  "vaxholm": {
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w2.pdf · https://kund.printhuset-sthlm.se/wa/w11.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001001002800&origPlaceId=9091001000000301&destName=Vaxholm+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/batresa-till-vaxholm-fran-stockholm/ · https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ (kontrollerad 2026-12-14)
    beskrivning: "Båt till Vaxholm från Strömkajen: 63–95 min med Waxholmsbolaget, SL-biljett gäller (vuxen 43 kr). Strömmas båtar från Strandvägen från 190 kr.",
    pris: "Vuxen 43 kr enkel med SL-biljett",
    biljett: "SL-biljett gäller året runt",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w2.pdf · https://kund.printhuset-sthlm.se/wa/w11.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001001002800&origPlaceId=9091001000000301&destName=Vaxholm+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/batresa-till-vaxholm-fran-stockholm/ · https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Vaxholm?", svar: "Waxholmsbolagets linje 2, 4 och 11 från Strömkajen. Strömma kör S/S Stockholm från Strandvägen vissa dagar även vintertid, och Cinderellabåten är åter i april 2027." },
      { fraga: "Hur lång tid tar båten till Vaxholm?", svar: "Från Strömkajen tar Waxholmsbolagets båtar 63 till 95 minuter enligt vintertabellen 13 december 2026 till 11 april 2027. Strömmas S/S Stockholm tar 1,5 timme och Cinderellabåten 50 minuter." },
      { fraga: "Vad kostar båten till Vaxholm?", svar: "En SL-enkelbiljett, 43 kr för vuxen, gäller på Waxholmsbolagets båtar till Vaxholm; Waxholmsbolagets egen enkelbiljett kostar 104 kr. Strömmas båtar kostar från 190 kr (Cinderella) och från 245 kr (S/S Stockholm)." },
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w2.pdf · https://kund.printhuset-sthlm.se/wa/w11.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001001002800&origPlaceId=9091001000000301&destName=Vaxholm+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/batresa-till-vaxholm-fran-stockholm/ · https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Vaxholm?", svar: "Ja, alla SL-biljetter gäller året runt på Waxholmsbolagets båtar mellan Strömkajen och Vaxholm. På Strömmas båtar gäller egna biljetter." },
      { fraga: "Går det båt till Vaxholm på vintern?", svar: "Ja, linje 2, 4 och 11 går från Strömkajen enligt vintertabellen 13 december 2026 till 11 april 2027." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/wa/w2.pdf", "https://kund.printhuset-sthlm.se/wa/w11.pdf", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001001002800&origPlaceId=9091001000000301&destName=Vaxholm+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter", "https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor", "https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/batresa-till-vaxholm-fran-stockholm/", "https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-04-11",
  },
  "moja": {
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w14.pdf · https://kund.printhuset-sthlm.se/wa/w10.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000004372&origPlaceId=9091001001004420&destName=Berg+%28M%C3%B6ja%29+%28V%C3%A4rmd%C3%B6%29&origName=Sollenkroka+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000004371&origPlaceId=9091001000004565&destName=M%C3%B6jastr%C3%B6m+%28M%C3%B6ja%29+%28V%C3%A4rmd%C3%B6%29&origName=Boda+brygga+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001000004372&origPlaceId=9091001000000301&destName=Berg+%28M%C3%B6ja%29+%28V%C3%A4rmd%C3%B6%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor (kontrollerad 2026-12-14)
    beskrivning: "Båt till Möja från Sollenkroka: 45–115 min med Waxholmsbolagets linje 14, vuxen 104 kr enkel. Från Strömkajen utan byte på fredagar, 186 kr.",
    pris: "Vuxen 104 kr enkel Sollenkroka–Berg (Waxholmsbolaget)",
    biljett: "SL:s periodbiljett 30 dagar eller mer gäller 14 september–29 april",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w14.pdf · https://kund.printhuset-sthlm.se/wa/w10.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000004372&origPlaceId=9091001001004420&destName=Berg+%28M%C3%B6ja%29+%28V%C3%A4rmd%C3%B6%29&origName=Sollenkroka+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000004371&origPlaceId=9091001000004565&destName=M%C3%B6jastr%C3%B6m+%28M%C3%B6ja%29+%28V%C3%A4rmd%C3%B6%29&origName=Boda+brygga+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001000004372&origPlaceId=9091001000000301&destName=Berg+%28M%C3%B6ja%29+%28V%C3%A4rmd%C3%B6%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Möja?", svar: "Waxholmsbolagets linje 14 från Sollenkroka brygga och Boda brygga på Värmdö och från Strömkajen, och under isfri period även linje 10 från Åsättra. Flera turer måste beställas i förväg." },
      { fraga: "Hur lång tid tar båten till Möja?", svar: "Från Sollenkroka tar linje 14 75 till 115 minuter till Berg, och beställningsturerna under isfri period 45 till 65 minuter. Från Strömkajen går en tur utan byte på fredagar, 4 h 55 min till Möjaström och 5 h 10 min till Berg." },
      { fraga: "Vad kostar båten till Möja?", svar: "Waxholmsbolagets enkelbiljett Sollenkroka–Berg eller Boda–Möjaström kostar 104 kr för vuxen och 64 kr till rabatterat pris. Från Strömkajen till Berg kostar den 186 kr." },
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w14.pdf · https://kund.printhuset-sthlm.se/wa/w10.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000004372&origPlaceId=9091001001004420&destName=Berg+%28M%C3%B6ja%29+%28V%C3%A4rmd%C3%B6%29&origName=Sollenkroka+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000004371&origPlaceId=9091001000004565&destName=M%C3%B6jastr%C3%B6m+%28M%C3%B6ja%29+%28V%C3%A4rmd%C3%B6%29&origName=Boda+brygga+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001000004372&origPlaceId=9091001000000301&destName=Berg+%28M%C3%B6ja%29+%28V%C3%A4rmd%C3%B6%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Möja?", svar: "Under lågsäsong, 14 september till 29 april, gäller SL:s periodbiljetter på 30 dagar eller mer på Waxholmsbolagets båtar; enkelbiljetter och kortare biljetter gäller inte. Övrig tid behövs en biljett från Waxholmsbolaget." },
      { fraga: "Går det båt till Möja på vintern?", svar: "Ja, linje 14 går enligt vintertabellen 13 december 2026 till 11 april 2027; vissa turer måste beställas." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/wa/w14.pdf", "https://kund.printhuset-sthlm.se/wa/w10.pdf", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000004372&origPlaceId=9091001001004420&destName=Berg+%28M%C3%B6ja%29+%28V%C3%A4rmd%C3%B6%29&origName=Sollenkroka+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000004371&origPlaceId=9091001000004565&destName=M%C3%B6jastr%C3%B6m+%28M%C3%B6ja%29+%28V%C3%A4rmd%C3%B6%29&origName=Boda+brygga+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001000004372&origPlaceId=9091001000000301&destName=Berg+%28M%C3%B6ja%29+%28V%C3%A4rmd%C3%B6%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-04-11",
  },
  "storholmen": {
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/v80.pdf · https://sl.se/reseplanering/var-trafik/pendelbatarna · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter (kontrollerad 2026-12-14)
    beskrivning: "Båt till Storholmen: SL:s pendelbåt 80 från Ropsten, 27–29 min till Storholmen södra. SL-biljett gäller, vuxen 43 kr enkel.",
    pris: "Vuxen 43 kr enkel (SL)",
    biljett: "SL-biljett gäller",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/sl/v80.pdf · https://sl.se/reseplanering/var-trafik/pendelbatarna · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Storholmen?", svar: "SL:s pendelbåt linje 80: vissa avgångar fortsätter från Ropsten till Storholmen och angör Storholmen södra, östra och norra." },
      { fraga: "Hur lång tid tar båten till Storholmen?", svar: "Från Ropsten tar pendelbåten 27 till 29 minuter till Storholmen södra, 38 minuter till Storholmen östra och 51 minuter till Storholmen norra enligt tabellen 13 december 2026 till 29 mars 2027." },
      { fraga: "Vad kostar båten till Storholmen?", svar: "En SL-enkelbiljett kostar 43 kr för vuxen och 26 kr till rabatterat pris och gäller i 75 minuter." },
      // KÄLLA: https://kund.printhuset-sthlm.se/sl/v80.pdf · https://sl.se/reseplanering/var-trafik/pendelbatarna · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Storholmen?", svar: "Ja, samtliga SL-biljetter gäller på pendelbåtarna." },
      { fraga: "Går det båt till Storholmen på vintern?", svar: "Ja, men när det ligger is åker båten inte till Storholmen östra, Frösvik och Storholmen norra." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/sl/v80.pdf", "https://sl.se/reseplanering/var-trafik/pendelbatarna", "https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-03-29",
  },
  "uto": {
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w21.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000202&origPlaceId=9091001000008320&destName=Gruvbryggan+%28Ut%C3%B6%29+%28Haninge%29&origName=%C3%85rsta+brygga+%28Haninge%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://www.utogasthamn.se/hitta-hit/ (kontrollerad 2026-12-14)
    beskrivning: "Båt till Utö från Årsta brygga: 50–75 min med Waxholmsbolagets linje 21, vuxen 104 kr enkel. SL:s 30-dagarsbiljett gäller 14 sep–29 apr.",
    pris: "Vuxen 104 kr enkel Årsta brygga–Utö (Waxholmsbolaget)",
    biljett: "SL:s periodbiljett 30 dagar eller mer gäller 14 september–29 april",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w21.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000202&origPlaceId=9091001000008320&destName=Gruvbryggan+%28Ut%C3%B6%29+%28Haninge%29&origName=%C3%85rsta+brygga+%28Haninge%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://www.utogasthamn.se/hitta-hit/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Utö?", svar: "Waxholmsbolagets linje 21 från Årsta brygga i Haninge till Gruvbryggan. Utö Värdshus har taxibåtar för 1 till 6 passagerare under den isfria säsongen." },
      { fraga: "Hur lång tid tar båten till Utö?", svar: "Från Årsta brygga tar båten 50 till 75 minuter, oftast 55, enligt vintertabellen 13 december 2026 till 11 april 2027." },
      { fraga: "Vad kostar båten till Utö?", svar: "Waxholmsbolagets enkelbiljett Årsta brygga–Utö kostar 104 kr för vuxen och 64 kr till rabatterat pris; tur och retur kostar som två enkelbiljetter." },
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w21.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000202&origPlaceId=9091001000008320&destName=Gruvbryggan+%28Ut%C3%B6%29+%28Haninge%29&origName=%C3%85rsta+brygga+%28Haninge%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://www.utogasthamn.se/hitta-hit/ (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Utö?", svar: "Bara under lågsäsong. SL-biljetter gäller övrig tid bara på Waxholmsbolagets linjer via Vaxholm, och båten till Utö går inte den vägen. Under lågsäsong, 14 september till 29 april, gäller SL:s periodbiljetter på 30 dagar eller mer på Waxholmsbolagets båtar; enkelbiljetter och kortare biljetter gäller inte." },
      { fraga: "Går det båt till Utö på vintern?", svar: "Ja, linje 21 Årsta–Utö går enligt vintertabellen 13 december 2026 till 11 april 2027." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/wa/w21.pdf", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000202&origPlaceId=9091001000008320&destName=Gruvbryggan+%28Ut%C3%B6%29+%28Haninge%29&origName=%C3%85rsta+brygga+%28Haninge%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten", "https://www.utogasthamn.se/hitta-hit/"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-04-11",
  },
  "grinda": {
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000147&origPlaceId=9091001000004570&destName=S%C3%B6dra+Grinda+%28Grinda%29+%28V%C3%A4rmd%C3%B6%29&origName=Lillsved+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000147&origPlaceId=9091001000004565&destName=S%C3%B6dra+Grinda+%28Grinda%29+%28V%C3%A4rmd%C3%B6%29&origName=Boda+brygga+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/kombinationsbiljett-waxholmsbolaget-och-sl · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://www.stromma.com/globalassets/sweden/stockholm/product_timetables/02_excursions/cinderella/2027/cinderella_stockholm_sandhamn_2027.pdf · https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ (kontrollerad 2026-12-14)
    beskrivning: "Båt till Grinda: 10–15 min från Lillsved eller Boda (vuxen 61 kr), 2 h 20–2 h 40 från Strömkajen. Cinderella från Strandvägen sommartid.",
    pris: "Vuxen 61 kr enkel från Lillsved eller Boda (Waxholmsbolaget)",
    biljett: "SL-biljett till Vaxholm, Waxholmsbolagets biljett därifrån",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000147&origPlaceId=9091001000004570&destName=S%C3%B6dra+Grinda+%28Grinda%29+%28V%C3%A4rmd%C3%B6%29&origName=Lillsved+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000147&origPlaceId=9091001000004565&destName=S%C3%B6dra+Grinda+%28Grinda%29+%28V%C3%A4rmd%C3%B6%29&origName=Boda+brygga+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/kombinationsbiljett-waxholmsbolaget-och-sl · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://www.stromma.com/globalassets/sweden/stockholm/product_timetables/02_excursions/cinderella/2027/cinderella_stockholm_sandhamn_2027.pdf · https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Grinda?", svar: "Waxholmsbolagets linje 11 från Strömkajen via Vaxholm, och båtar från Lillsved och Boda på Värmdö. Sommartid går Strömmas Cinderellabåt från Strandvägen, 30 april till 26 september 2027." },
      { fraga: "Hur lång tid tar båten till Grinda?", svar: "Från Lillsved tar båten 10 till 15 minuter, oftast 15, och från Boda 15. Från Strömkajen tar linje 11 2 h 20 min till 2 h 40 min enligt vintertabellen 13 december 2026 till 11 april 2027, och Cinderellabåten 1 h 30 min till 1 h 40 min." },
      { fraga: "Vad kostar båten till Grinda?", svar: "Från Lillsved eller Boda kostar Waxholmsbolagets enkelbiljett 61 kr för vuxen och från Vaxholm 84 kr. Från Strömkajen kostar kombinationsbiljetten med SL 127 kr, och Cinderellabåten från 245 kr." },
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000147&origPlaceId=9091001000004570&destName=S%C3%B6dra+Grinda+%28Grinda%29+%28V%C3%A4rmd%C3%B6%29&origName=Lillsved+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000147&origPlaceId=9091001000004565&destName=S%C3%B6dra+Grinda+%28Grinda%29+%28V%C3%A4rmd%C3%B6%29&origName=Boda+brygga+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/kombinationsbiljett-waxholmsbolaget-och-sl · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://www.stromma.com/globalassets/sweden/stockholm/product_timetables/02_excursions/cinderella/2027/cinderella_stockholm_sandhamn_2027.pdf · https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/ (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Grinda?", svar: "SL-biljetten gäller till Vaxholm, och för sträckan Vaxholm–Grinda behövs Waxholmsbolagets biljett. Under lågsäsong, 14 september till 29 april, gäller SL:s periodbiljetter på 30 dagar eller mer på Waxholmsbolagets båtar; enkelbiljetter och kortare biljetter gäller inte." },
      { fraga: "Går det båt till Grinda på vintern?", svar: "Ja, linje 11 angör Södra och Norra Grinda enligt vintertabellen 13 december 2026 till 11 april 2027." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/wa/w11.pdf", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000147&origPlaceId=9091001000004570&destName=S%C3%B6dra+Grinda+%28Grinda%29+%28V%C3%A4rmd%C3%B6%29&origName=Lillsved+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000147&origPlaceId=9091001000004565&destName=S%C3%B6dra+Grinda+%28Grinda%29+%28V%C3%A4rmd%C3%B6%29&origName=Boda+brygga+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/kombinationsbiljett-waxholmsbolaget-och-sl", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten", "https://www.stromma.com/globalassets/sweden/stockholm/product_timetables/02_excursions/cinderella/2027/cinderella_stockholm_sandhamn_2027.pdf", "https://www.stromma.com/sv-se/stockholm/cinderellabatarna/tidtabeller/"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-04-11",
  },
  "ingmarso": {
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf · https://kund.printhuset-sthlm.se/wa/w10.pdf · https://kund.printhuset-sthlm.se/wa/w12.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001000000827&origPlaceId=9091001000004565&destName=S%C3%B6dra+Ingmars%C3%B6+%28Ingmars%C3%B6%29+%28%C3%96ster%C3%A5ker%29&origName=Boda+brygga+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001000000827&origPlaceId=9091001000000301&destName=S%C3%B6dra+Ingmars%C3%B6+%28Ingmars%C3%B6%29+%28%C3%96ster%C3%A5ker%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten (kontrollerad 2026-12-14)
    beskrivning: "Båt till Ingmarsö: oftast 30 min från Åsättra, 85–130 min från Boda (50–80 vid isfri period) eller 4 h 25–5 h 10 från Strömkajen.",
    pris: "Vuxen 104 kr enkel Boda–Södra Ingmarsö (Waxholmsbolaget)",
    biljett: "SL:s periodbiljett 30 dagar eller mer gäller 14 september–29 april",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf · https://kund.printhuset-sthlm.se/wa/w10.pdf · https://kund.printhuset-sthlm.se/wa/w12.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001000000827&origPlaceId=9091001000004565&destName=S%C3%B6dra+Ingmars%C3%B6+%28Ingmars%C3%B6%29+%28%C3%96ster%C3%A5ker%29&origName=Boda+brygga+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001000000827&origPlaceId=9091001000000301&destName=S%C3%B6dra+Ingmars%C3%B6+%28Ingmars%C3%B6%29+%28%C3%96ster%C3%A5ker%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Ingmarsö?", svar: "Waxholmsbolagets linje 13 från Strömkajen via Vaxholm och Boda till Södra Ingmarsö, linje 10 från Åsättra på Ljusterö till Norra Ingmarsö och linje 12 via Lillsved till Norra Ingmarsö under vissa perioder." },
      { fraga: "Hur lång tid tar båten till Ingmarsö?", svar: "Från Åsättra tar båten oftast 30 minuter under isfri period. Från Boda tar linje 13 85 till 130 minuter, och turerna i tabell 13C under isfri period 50 till 80 minuter. Från Strömkajen tar linje 13 4 h 25 min till 5 h 10 min enligt vintertabellen 13 december 2026 till 11 april 2027." },
      { fraga: "Vad kostar båten till Ingmarsö?", svar: "Waxholmsbolagets enkelbiljett Boda–Södra Ingmarsö kostar 104 kr för vuxen och 64 kr till rabatterat pris. Direktturen med linje 13 från Strömkajen kostar 154 kr (Taxa 5), och med byte i Boda räknar Waxholmsbolaget två biljetter, 104 kr och 125 kr." },
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf · https://kund.printhuset-sthlm.se/wa/w10.pdf · https://kund.printhuset-sthlm.se/wa/w12.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001000000827&origPlaceId=9091001000004565&destName=S%C3%B6dra+Ingmars%C3%B6+%28Ingmars%C3%B6%29+%28%C3%96ster%C3%A5ker%29&origName=Boda+brygga+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001000000827&origPlaceId=9091001000000301&destName=S%C3%B6dra+Ingmars%C3%B6+%28Ingmars%C3%B6%29+%28%C3%96ster%C3%A5ker%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Ingmarsö?", svar: "Under lågsäsong, 14 september till 29 april, gäller SL:s periodbiljetter på 30 dagar eller mer på Waxholmsbolagets båtar; enkelbiljetter och kortare biljetter gäller inte. Övrig tid behövs en biljett från Waxholmsbolaget." },
      { fraga: "Går det båt till Ingmarsö på vintern?", svar: "Ja, linje 10, 12 och 13 angör ön enligt vintertabellerna 13 december 2026 till 11 april 2027; vid is går linje 10 enligt särskilda isperiodstabeller." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/wa/w13.pdf", "https://kund.printhuset-sthlm.se/wa/w10.pdf", "https://kund.printhuset-sthlm.se/wa/w12.pdf", "https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001000000827&origPlaceId=9091001000004565&destName=S%C3%B6dra+Ingmars%C3%B6+%28Ingmars%C3%B6%29+%28%C3%96ster%C3%A5ker%29&origName=Boda+brygga+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001000000827&origPlaceId=9091001000000301&destName=S%C3%B6dra+Ingmars%C3%B6+%28Ingmars%C3%B6%29+%28%C3%96ster%C3%A5ker%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-04-11",
  },
  "runmaro": {
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w23.pdf · https://kund.printhuset-sthlm.se/wa/w16.pdf · https://kund.printhuset-sthlm.se/wa/w17.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000102&origPlaceId=9091001000004400&destName=Styrsvik+%28Runmar%C3%B6%29+%28V%C3%A4rmd%C3%B6%29&origName=Stavsn%C3%A4s+vinterhamn+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten (kontrollerad 2026-12-14)
    beskrivning: "Båt till Runmarö från Stavsnäs vinterhamn: 5–10 min till Styrsvik med Waxholmsbolagets linje 23, vuxen 61 kr enkel.",
    pris: "Vuxen 61 kr enkel Stavsnäs–Styrsvik (Waxholmsbolaget)",
    biljett: "SL:s periodbiljett 30 dagar eller mer gäller 14 september–29 april",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w23.pdf · https://kund.printhuset-sthlm.se/wa/w16.pdf · https://kund.printhuset-sthlm.se/wa/w17.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000102&origPlaceId=9091001000004400&destName=Styrsvik+%28Runmar%C3%B6%29+%28V%C3%A4rmd%C3%B6%29&origName=Stavsn%C3%A4s+vinterhamn+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Runmarö?", svar: "Waxholmsbolagets linje 23 Stavsnäs–Runmarö är huvudlinjen, och linje 16 och 17 stannar också vid Runmarö." },
      { fraga: "Varifrån går båten till Runmarö?", svar: "Från Stavsnäs vinterhamn på Värmdö. Styrsvik är huvudbryggan; båten angör också Långvik, och Gatan utan fast avgångstid." },
      { fraga: "Hur lång tid tar båten till Runmarö?", svar: "Från Stavsnäs tar linje 23 5 till 10 minuter till Styrsvik och 15 till 20 minuter till Långvik." },
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w23.pdf · https://kund.printhuset-sthlm.se/wa/w16.pdf · https://kund.printhuset-sthlm.se/wa/w17.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000102&origPlaceId=9091001000004400&destName=Styrsvik+%28Runmar%C3%B6%29+%28V%C3%A4rmd%C3%B6%29&origName=Stavsn%C3%A4s+vinterhamn+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten (kontrollerad 2026-12-14)
      { fraga: "Vad kostar båten till Runmarö?", svar: "Waxholmsbolagets enkelbiljett Stavsnäs–Styrsvik kostar 61 kr för vuxen och 39 kr till rabatterat pris; tur och retur kostar som två enkelbiljetter." },
      { fraga: "Kan man åka med SL-kort till Runmarö?", svar: "Under lågsäsong, 14 september till 29 april, gäller SL:s periodbiljetter på 30 dagar eller mer på Waxholmsbolagets båtar; enkelbiljetter och kortare biljetter gäller inte. Övrig tid behövs en biljett från Waxholmsbolaget." },
      { fraga: "Går det båt till Runmarö på vintern?", svar: "Ja, linje 23 har många turer varje dag enligt vintertabellen 13 december 2026 till 11 april 2027." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/wa/w23.pdf", "https://kund.printhuset-sthlm.se/wa/w16.pdf", "https://kund.printhuset-sthlm.se/wa/w17.pdf", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000102&origPlaceId=9091001000004400&destName=Styrsvik+%28Runmar%C3%B6%29+%28V%C3%A4rmd%C3%B6%29&origName=Stavsn%C3%A4s+vinterhamn+%28V%C3%A4rmd%C3%B6%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-04-11",
  },
  "tynningo": {
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w2.pdf · https://kund.printhuset-sthlm.se/wa/w4.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000408&origPlaceId=9091001000000301&destName=H%C3%B6gan%C3%A4s+%28Tynning%C3%B6%29+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000414&origPlaceId=9091001000000301&destName=Norra+Tynning%C3%B6+%28Tynning%C3%B6%29+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://www.trafikverket.se/resa-och-trafik/farjetrafik/tynningoleden/ (kontrollerad 2026-12-14)
    beskrivning: "Båt till Tynningö från Strömkajen: 56–82 min till Höganäs med Waxholmsbolaget, SL-biljett gäller (vuxen 43 kr). Vägfärjan från Lagnö är gratis.",
    pris: "Vuxen 43 kr enkel med SL-biljett; vägfärjan avgiftsfri",
    biljett: "SL-biljett gäller året runt",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w2.pdf · https://kund.printhuset-sthlm.se/wa/w4.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000408&origPlaceId=9091001000000301&destName=H%C3%B6gan%C3%A4s+%28Tynning%C3%B6%29+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000414&origPlaceId=9091001000000301&destName=Norra+Tynning%C3%B6+%28Tynning%C3%B6%29+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://www.trafikverket.se/resa-och-trafik/farjetrafik/tynningoleden/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Tynningö?", svar: "Waxholmsbolagets linje 2 till Höganäs och linje 4 till Norra Tynningö från Strömkajen, och Trafikverkets vägfärja Tynningöleden från Lagnö på Värmdö." },
      { fraga: "Hur lång tid tar båten till Tynningö?", svar: "Från Strömkajen tar linje 2 56 minuter till 1 h 22 min till Höganäs och linje 4 1 h 13 min till 1 h 50 min till Norra Tynningö, enligt vintertabellen 13 december 2026 till 11 april 2027." },
      { fraga: "Vad kostar båten till Tynningö?", svar: "En SL-enkelbiljett, 43 kr för vuxen, gäller på Waxholmsbolagets båtar; Waxholmsbolagets egen enkelbiljett kostar 84 kr till Höganäs och 104 kr till Norra Tynningö. Vägfärjan är avgiftsfri." },
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w2.pdf · https://kund.printhuset-sthlm.se/wa/w4.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000408&origPlaceId=9091001000000301&destName=H%C3%B6gan%C3%A4s+%28Tynning%C3%B6%29+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000414&origPlaceId=9091001000000301&destName=Norra+Tynning%C3%B6+%28Tynning%C3%B6%29+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://www.trafikverket.se/resa-och-trafik/farjetrafik/tynningoleden/ (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Tynningö?", svar: "Ja, Höganäs, Norehill, Norra Tynningö och Orrlunda hör till de 44 bryggor där alla SL-biljetter gäller året runt." },
      { fraga: "Går det båt till Tynningö på vintern?", svar: "Ja, linje 2 och 4 går enligt vintertabellen 13 december 2026 till 11 april 2027." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/wa/w2.pdf", "https://kund.printhuset-sthlm.se/wa/w4.pdf", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000408&origPlaceId=9091001000000301&destName=H%C3%B6gan%C3%A4s+%28Tynning%C3%B6%29+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000414&origPlaceId=9091001000000301&destName=Norra+Tynning%C3%B6+%28Tynning%C3%B6%29+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter", "https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor", "https://www.trafikverket.se/resa-och-trafik/farjetrafik/tynningoleden/"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-04-11",
  },
  "rindo": {
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w4.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000433&origPlaceId=9091001000000301&destName=Rind%C3%B6+v%C3%A4stra+%28Rind%C3%B6%29+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://www.trafikverket.se/resa-och-trafik/farjetrafik/vaxholmsleden/ · https://www.trafikverket.se/resa-och-trafik/farjetrafik/oxdjupsleden/ (kontrollerad 2026-12-14)
    beskrivning: "Båt till Rindö: Waxholmsbolagets linje 4 från Strömkajen, tre minuter efter Vaxholm. SL-biljett gäller (vuxen 43 kr). Bilfärja från Vaxholm, 6 min.",
    pris: "Vuxen 43 kr med SL-biljett; Waxholmsbolaget 104 kr enkel",
    biljett: "SL-biljett gäller",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w4.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000433&origPlaceId=9091001000000301&destName=Rind%C3%B6+v%C3%A4stra+%28Rind%C3%B6%29+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://www.trafikverket.se/resa-och-trafik/farjetrafik/vaxholmsleden/ · https://www.trafikverket.se/resa-och-trafik/farjetrafik/oxdjupsleden/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Rindö?", svar: "Waxholmsbolagets linje 4 Stockholm, Vaxholm, Ramsösund, Ålstäket angör Rindö västra, Rindöbaden, Vegabryggan och Grenadjärbryggan. Trafikverkets avgiftsfria vägfärjor går från Vaxholm (Vaxholmsleden) och från Stenslätten på Värmdö (Oxdjupsleden)." },
      { fraga: "Hur lång tid tar båten till Rindö?", svar: "Rindö västra ligger tre minuter efter Vaxholm på linje 4. Vägfärjan från Vaxholm tar sex minuter och den från Stenslätten tre minuter." },
      { fraga: "Vad kostar båten till Rindö?", svar: "En SL-enkelbiljett, 43 kr för vuxen, räcker på Waxholmsbolagets båt till Rindö. Waxholmsbolagets egen enkelbiljett Strömkajen till Rindö västra är taxa 3, 104 kr för vuxen. Vägfärjorna är avgiftsfria." },
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w4.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000433&origPlaceId=9091001000000301&destName=Rind%C3%B6+v%C3%A4stra+%28Rind%C3%B6%29+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://www.trafikverket.se/resa-och-trafik/farjetrafik/vaxholmsleden/ · https://www.trafikverket.se/resa-och-trafik/farjetrafik/oxdjupsleden/ (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Rindö?", svar: "Ja. Rindö västra, Rindöbaden, Vegabryggan och Grenadjärbryggan hör till de 44 bryggor där alla SL-biljetter gäller året runt på Waxholmsbolagets båtar." },
      { fraga: "Går det båt till Rindö på vintern?", svar: "Ja. Linje 4 angör Rindös bryggor i vintertabellen 13 december 2026 till 11 april 2027, och vägfärjornas tidtabeller visar avgångar i december 2026." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/wa/w4.pdf", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000433&origPlaceId=9091001000000301&destName=Rind%C3%B6+v%C3%A4stra+%28Rind%C3%B6%29+%28Vaxholm%29&origName=Str%C3%B6mkajen+%28b%C3%A5t%29+%28Stockholm%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter", "https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor", "https://www.trafikverket.se/resa-och-trafik/farjetrafik/vaxholmsleden/", "https://www.trafikverket.se/resa-och-trafik/farjetrafik/oxdjupsleden/"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-04-11",
  },
  "morko": {
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/v727.pdf · https://www.trafikverket.se/resa-och-trafik/farjetrafik/skanssundsleden/ · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://www.sodertalje.se/contentassets/801b52a57aed44f592a5d6bf3ff8bb96/1-morko.pdf (kontrollerad 2026-12-14)
    beskrivning: "Till Mörkö: SL-buss 727 från Tumba station till Skanssundet, 33–41 min (43 kr), sedan avgiftsfri vägfärja Skanssundsleden, 3 min.",
    pris: "SL 43 kr; vägfärjan avgiftsfri",
    biljett: "SL-biljett gäller",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/sl/v727.pdf · https://www.trafikverket.se/resa-och-trafik/farjetrafik/skanssundsleden/ · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://www.sodertalje.se/contentassets/801b52a57aed44f592a5d6bf3ff8bb96/1-morko.pdf (kontrollerad 2026-12-14)
      { fraga: "Hur tar man sig till Mörkö?", svar: "Med SL-buss 727 från Tumba station till Skanssundet och sedan Trafikverkets vägfärja Skanssundsleden från Hörningsnäs till Mörkö. Med bil når du också ön över bron vid Kasholmsundet på öns västra del." },
      { fraga: "Hur lång tid tar det till Mörkö?", svar: "Buss 727 tar 33 till 41 minuter från Tumba station till Skanssundet, och färjan tar tre minuter över." },
      { fraga: "Vad kostar resan till Mörkö?", svar: "En SL-enkelbiljett kostar 43 kr för vuxen och 26 kr till rabatterat pris. Vägfärjan är avgiftsfri." },
      // KÄLLA: https://kund.printhuset-sthlm.se/sl/v727.pdf · https://www.trafikverket.se/resa-och-trafik/farjetrafik/skanssundsleden/ · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://www.sodertalje.se/contentassets/801b52a57aed44f592a5d6bf3ff8bb96/1-morko.pdf (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Mörkö?", svar: "Ja, buss 727 är SL-trafik, och vägfärjan kostar inget." },
      { fraga: "Går färjan till Mörkö på vintern?", svar: "Ja. Buss 727 har tabell från 13 december 2026, och Skanssundsledens tidtabell visar avgångar i december 2026." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/sl/v727.pdf", "https://www.trafikverket.se/resa-och-trafik/farjetrafik/skanssundsleden/", "https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter", "https://www.sodertalje.se/contentassets/801b52a57aed44f592a5d6bf3ff8bb96/1-morko.pdf"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-06-20",
  },
  "ljustero": {
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w9.pdf · https://kund.printhuset-sthlm.se/sl/v626.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001001002745&origPlaceId=9091001001002800&destName=Linan%C3%A4s+%28%C3%96ster%C3%A5ker%29&origName=Vaxholm+%28Vaxholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://www.trafikverket.se/resa-och-trafik/farjetrafik/ljusteroleden/ (kontrollerad 2026-12-14)
    beskrivning: "Till Ljusterö: buss 626 från Danderyds sjukhus och avgiftsfri bilfärja, 66–84 min, SL 43 kr. Waxholmsbåt linje 9 till Linanäs, 84 kr från Vaxholm.",
    pris: "SL 43 kr (buss 626); Waxholmsbolaget Vaxholm–Linanäs 84 kr enkel",
    biljett: "SL-biljett gäller på bussen och på båten till Vaxholm; till 29 april gäller SL:s periodbiljetter på 30 dagar eller mer på hela båtresan",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w9.pdf · https://kund.printhuset-sthlm.se/sl/v626.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001001002745&origPlaceId=9091001001002800&destName=Linan%C3%A4s+%28%C3%96ster%C3%A5ker%29&origName=Vaxholm+%28Vaxholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://www.trafikverket.se/resa-och-trafik/farjetrafik/ljusteroleden/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Ljusterö?", svar: "Waxholmsbolagets linje 9 Stockholm, Vaxholm, Ljusterö går till Linanäs, och Trafikverkets avgiftsfria bilfärja Ljusteröleden går mellan Östanå och Ljusterö. Från Åsättra brygga går linje 10 vidare ut i skärgården." },
      { fraga: "Varifrån går båten till Ljusterö?", svar: "Linje 9 går från Strömkajen via Vaxholm. Bilfärjan går från Östanå färjeläge, dit buss 626 går från Danderyds sjukhus." },
      { fraga: "Hur lång tid tar det till Ljusterö?", svar: "I vintertabellen tar linje 9 från Strömkajen till Linanäs 2 h 37 min till 3 h 35 min. Buss 626 och färjan tar 72 till 84 minuter till Ljusterö färjeläge måndag till fredag och 66 till 72 minuter på helger; själva överfarten tar sju minuter." },
      // KÄLLA: https://kund.printhuset-sthlm.se/wa/w9.pdf · https://kund.printhuset-sthlm.se/sl/v626.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001001002745&origPlaceId=9091001001002800&destName=Linan%C3%A4s+%28%C3%96ster%C3%A5ker%29&origName=Vaxholm+%28Vaxholm%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten · https://www.trafikverket.se/resa-och-trafik/farjetrafik/ljusteroleden/ (kontrollerad 2026-12-14)
      { fraga: "Vad kostar båten till Ljusterö?", svar: "Waxholmsbolagets enkelbiljett Vaxholm till Linanäs är taxa 2, 84 kr för vuxen; mellan Strömkajen och Vaxholm räcker SL-biljett. En SL-enkelbiljett för bussen kostar 43 kr, och bilfärjan är avgiftsfri." },
      { fraga: "Kan man åka med SL-kort till Ljusterö?", svar: "På buss 626 ja. På linje 9 gäller SL-biljetten bara mellan Strömkajen och Vaxholm, men under lågsäsongen 14 september till 29 april gäller SL:s periodbiljetter på 30 dagar eller mer i hela Waxholmsbolagets trafik." },
      { fraga: "Går det båt till Ljusterö på vintern?", svar: "Ja. I vintertabellen 13 december 2026 till 11 april 2027 angör linje 9 Linanäs fredag till söndag, och buss 626 har tabell till 20 juni 2027." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/wa/w9.pdf", "https://kund.printhuset-sthlm.se/sl/v626.pdf", "https://waxholmsbolaget.se/?outboundDate=2026-12-18&destPlaceId=9091001001002745&origPlaceId=9091001001002800&destName=Linan%C3%A4s+%28%C3%96ster%C3%A5ker%29&origName=Vaxholm+%28Vaxholm%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter", "https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/alla-sl-biljetter-galler-mellan-44-bryggor", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten", "https://www.trafikverket.se/resa-och-trafik/farjetrafik/ljusteroleden/"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-04-11",
  },
  "orno": {
    // KÄLLA: https://ornosjotrafik.se/ · https://ornosjotrafik.se/prislista-biljetter/ · https://kund.printhuset-sthlm.se/wa/w20.pdf · https://kund.printhuset-sthlm.se/wa/w19.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000226&origPlaceId=9091001001008400&destName=Orn%C3%B6boda+%28Orn%C3%B6%29+%28Haninge%29&origName=Dalar%C3%B6+%28Hotellbryggan%29+%28Haninge%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000219&origPlaceId=9091001001008400&destName=Bj%C3%B6rk%C3%B6sund+%28Orn%C3%B6%29+%28Haninge%29&origName=Dalar%C3%B6+%28Hotellbryggan%29+%28Haninge%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter (kontrollerad 2026-12-14)
    beskrivning: "Båt till Ornö: bilfärja Dalarö–Hässelmara, ca 30 min, passagerare från 15 år 60 kr t/r. Waxholmsbolaget från Dalarö, 84–104 kr enkel.",
    pris: "Bilfärjan 60 kr t/r (passagerare från 15 år); Waxholmsbolaget 84–104 kr enkel",
    faq: [
      // KÄLLA: https://ornosjotrafik.se/ · https://ornosjotrafik.se/prislista-biljetter/ · https://kund.printhuset-sthlm.se/wa/w20.pdf · https://kund.printhuset-sthlm.se/wa/w19.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000226&origPlaceId=9091001001008400&destName=Orn%C3%B6boda+%28Orn%C3%B6%29+%28Haninge%29&origName=Dalar%C3%B6+%28Hotellbryggan%29+%28Haninge%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000219&origPlaceId=9091001001008400&destName=Bj%C3%B6rk%C3%B6sund+%28Orn%C3%B6%29+%28Haninge%29&origName=Dalar%C3%B6+%28Hotellbryggan%29+%28Haninge%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Ornö?", svar: "Ornö Sjötrafiks bilfärja går mellan Hotellbryggan på Dalarö och Hässelmara brygga, och alla fordon ska bokas i båda riktningarna. Waxholmsbolagets linje 19 angör Ornöboda och Söderviken på östra sidan och linje 20 Björkösund på västra sidan." },
      { fraga: "Varifrån går båten till Ornö?", svar: "Från Dalarö: bilfärjan från Hotellbryggan och Waxholmsbolagets linjer 19 och 20." },
      { fraga: "Hur lång tid tar båten till Ornö?", svar: "Ornö Sjötrafik anger att överfarten tar cirka 30 minuter; i Waxholmsbolagets tabell för linje 20 tar färjeturerna 25 minuter." },
      // KÄLLA: https://ornosjotrafik.se/ · https://ornosjotrafik.se/prislista-biljetter/ · https://kund.printhuset-sthlm.se/wa/w20.pdf · https://kund.printhuset-sthlm.se/wa/w19.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000226&origPlaceId=9091001001008400&destName=Orn%C3%B6boda+%28Orn%C3%B6%29+%28Haninge%29&origName=Dalar%C3%B6+%28Hotellbryggan%29+%28Haninge%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000219&origPlaceId=9091001001008400&destName=Bj%C3%B6rk%C3%B6sund+%28Orn%C3%B6%29+%28Haninge%29&origName=Dalar%C3%B6+%28Hotellbryggan%29+%28Haninge%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter (kontrollerad 2026-12-14)
      { fraga: "Vad kostar båten till Ornö?", svar: "På bilfärjan kostar en passagerare som fyllt 15 år 60 kr tur och retur, och ett fordon under 6 meter långt och under 2 meter brett 120 kr med föraren; är det bredare än 2 meter kostar det 240 kr. Waxholmsbolagets enkelbiljett Dalarö till Ornöboda kostar 84 kr och Dalarö till Björkösund 104 kr för vuxen." },
      { fraga: "Går det båt till Ornö på vintern?", svar: "Ja. Bilfärjan finns i Waxholmsbolagets vintertabell för linje 20, 13 december 2026 till 11 april 2027, och linje 19 angör Ornöboda och Söderviken från Dalarö." },
    ],
    kallor: ["https://ornosjotrafik.se/", "https://ornosjotrafik.se/prislista-biljetter/", "https://kund.printhuset-sthlm.se/wa/w20.pdf", "https://kund.printhuset-sthlm.se/wa/w19.pdf", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000226&origPlaceId=9091001001008400&destName=Orn%C3%B6boda+%28Orn%C3%B6%29+%28Haninge%29&origName=Dalar%C3%B6+%28Hotellbryggan%29+%28Haninge%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000000219&origPlaceId=9091001001008400&destName=Bj%C3%B6rk%C3%B6sund+%28Orn%C3%B6%29+%28Haninge%29&origName=Dalar%C3%B6+%28Hotellbryggan%29+%28Haninge%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-04-11",
  },
  "yxlan": {
    // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/furusundsleden/ · https://kund.printhuset-sthlm.se/wa/w28.pdf · https://kund.printhuset-sthlm.se/sl/v632.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000006260&origPlaceId=9091001000000525&destName=K%C3%B6pmanholm+%28Yxlan%29+%28Norrt%C3%A4lje%29&origName=Furusund+%28B%C3%A5t%29+%28Norrt%C3%A4lje%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten (kontrollerad 2026-12-14)
    beskrivning: "Till Yxlan: avgiftsfri vägfärja från Furusund, 4 min. SL-buss 632 från Norrtälje, 75–86 min (43 kr). Waxholmsbåt linje 28 till Köpmanholm, 61 kr.",
    pris: "Vägfärjan avgiftsfri; SL 43 kr; Waxholmsbolaget Furusund–Köpmanholm 61 kr enkel",
    biljett: "SL-biljett gäller på bussen",
    faq: [
      // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/furusundsleden/ · https://kund.printhuset-sthlm.se/wa/w28.pdf · https://kund.printhuset-sthlm.se/sl/v632.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000006260&origPlaceId=9091001000000525&destName=K%C3%B6pmanholm+%28Yxlan%29+%28Norrt%C3%A4lje%29&origName=Furusund+%28B%C3%A5t%29+%28Norrt%C3%A4lje%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Yxlan?", svar: "Trafikverkets avgiftsfria vägfärja Furusundsleden går mellan Furusund och Yxlan. Waxholmsbolagets linje 28 Furusund, Östernäs, Söderöra, Rödlöga angör Köpmanholm på Yxlan." },
      { fraga: "Hur lång tid tar det till Yxlan?", svar: "Vägfärjan tar fyra minuter över. SL-buss 632 från Norrtälje busstation till Vagnsunda tar 75 till 86 minuter enligt tabellen 13 december 2026 till 20 juni 2027." },
      { fraga: "Vad kostar resan till Yxlan?", svar: "Vägfärjan är avgiftsfri. En SL-enkelbiljett för bussen kostar 43 kr för vuxen, och Waxholmsbolagets enkelbiljett Furusund till Köpmanholm är taxa 1, 61 kr." },
      // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/furusundsleden/ · https://kund.printhuset-sthlm.se/wa/w28.pdf · https://kund.printhuset-sthlm.se/sl/v632.pdf · https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000006260&origPlaceId=9091001000000525&destName=K%C3%B6pmanholm+%28Yxlan%29+%28Norrt%C3%A4lje%29&origName=Furusund+%28B%C3%A5t%29+%28Norrt%C3%A4lje%29&journeyFocusTarget=OUTBOUND · https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter · https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Yxlan?", svar: "På buss 632 ja. Linje 28 ligger utanför SL-området, men under lågsäsongen 14 september till 29 april gäller SL:s periodbiljetter på 30 dagar eller mer där." },
      { fraga: "Går det båt till Yxlan på vintern?", svar: "Ja. Linje 28 angör Köpmanholm i vintertabellen 13 december 2026 till 11 april 2027, och vägfärjans tidtabell visar avgångar i december 2026." },
    ],
    kallor: ["https://www.trafikverket.se/resa-och-trafik/farjetrafik/furusundsleden/", "https://kund.printhuset-sthlm.se/wa/w28.pdf", "https://kund.printhuset-sthlm.se/sl/v632.pdf", "https://waxholmsbolaget.se/?outboundDate=2026-12-15&destPlaceId=9091001000006260&origPlaceId=9091001000000525&destName=K%C3%B6pmanholm+%28Yxlan%29+%28Norrt%C3%A4lje%29&origName=Furusund+%28B%C3%A5t%29+%28Norrt%C3%A4lje%29&journeyFocusTarget=OUTBOUND", "https://waxholmsbolaget.se/biljetter-och-priser/Enkelbiljetter/enkelbiljett-180-minuter", "https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter", "https://waxholmsbolaget.se/biljetter-och-priser/mer-om-biljetter/sa-galler-sl-biljetten-pa-baten"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-04-11",
  },
  "ingaro": {
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/v428x.pdf · https://kund.printhuset-sthlm.se/sl/v429x.pdf · https://kund.printhuset-sthlm.se/sl/v430x.pdf · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter (kontrollerad 2026-12-14)
    beskrivning: "Till Ingarö: SL-bussarna 428X, 429X och 430X från Slussen till Brunn, 26–30 min. Vuxen 43 kr med SL-biljett.",
    pris: "SL 43 kr",
    biljett: "SL-biljett gäller",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/sl/v428x.pdf · https://kund.printhuset-sthlm.se/sl/v429x.pdf · https://kund.printhuset-sthlm.se/sl/v430x.pdf · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter (kontrollerad 2026-12-14)
      { fraga: "Hur tar man sig till Ingarö?", svar: "Bussarna 428X, 429X och 430X går från Slussen via Ingarö kyrka och Brunn, vidare mot Björkviks brygga, Idalen och Eknäs brygga." },
      { fraga: "Hur lång tid tar bussen till Ingarö?", svar: "Från Slussen till Brunn tar bussen 26 till 30 minuter enligt tabellerna 13 december 2026 till 20 juni 2027." },
      { fraga: "Vad kostar resan till Ingarö?", svar: "En SL-enkelbiljett kostar 43 kr för vuxen och 26 kr till rabatterat pris." },
      // KÄLLA: https://kund.printhuset-sthlm.se/sl/v428x.pdf · https://kund.printhuset-sthlm.se/sl/v429x.pdf · https://kund.printhuset-sthlm.se/sl/v430x.pdf · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Ingarö?", svar: "Ja, bussarna är SL-trafik." },
      { fraga: "Går bussarna till Ingarö på vintern?", svar: "Ja, 428X, 429X och 430X har tabeller från 13 december 2026 till 20 juni 2027." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/sl/v428x.pdf", "https://kund.printhuset-sthlm.se/sl/v429x.pdf", "https://kund.printhuset-sthlm.se/sl/v430x.pdf", "https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-06-20",
  },
  "birka": {
    // KÄLLA: https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/birka-vikingastaden/ · https://www.birkavikingastaden.se/resa-hit/ · https://www.rederimalarstaden.se/birka-vikingastaden · https://wp.ejdern.org/turlista/ · https://sl.se/biljetter/sortiment-och-regler/biljetter-for-resor-med-waxholmsbolagets-skargardsbatar (kontrollerad 2026-12-14)
    beskrivning: "Båt till Birka: Strömma från Klara Mälarstrand, ca 2 timmar, från 495 kr t/r med entré och guidning; från Hovgården ca 15 min. Åter maj 2027.",
    pris: "Strömma från 495 kr t/r inkl. entré och guidning (från Hovgården från 320 kr); 2027 ännu inte bokningsbart",
    biljett: "SL-biljett gäller inte",
    faq: [
      // KÄLLA: https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/birka-vikingastaden/ · https://www.birkavikingastaden.se/resa-hit/ · https://www.rederimalarstaden.se/birka-vikingastaden · https://wp.ejdern.org/turlista/ · https://sl.se/biljetter/sortiment-och-regler/biljetter-for-resor-med-waxholmsbolagets-skargardsbatar (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Birka?", svar: "Strömmas M/S Mälar Victoria går från Klara Mälarstrand, Nya Kungshatt, Jungfrusund och Vårby och från Hovgården på Adelsö. Särimner båttaxi kör från bland annat Lindby brygga, Sandviken, Södertälje och Rastaholm, Rederi Mälarstaden från bland annat Västerås och Strängnäs, och Ångfartyget Ejdern från Södertälje." },
      { fraga: "Hur lång tid tar båten till Birka?", svar: "Från Klara Mälarstrand tar Strömmas båt cirka 2 timmar enkel väg, och från Hovgården cirka 15 minuter." },
      { fraga: "Vad kostar båten till Birka?", svar: "Strömma anger från-priser: från 495 kr från Stockholm och från 320 kr från Hovgården, med båt tur och retur, museientré och guidning. Turerna för 2027 går ännu inte att boka. Särimner båttaxi tar 300 kr tur och retur från Lindby brygga eller Hovgården, med minst tre betalande per tur." },
      // KÄLLA: https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/birka-vikingastaden/ · https://www.birkavikingastaden.se/resa-hit/ · https://www.rederimalarstaden.se/birka-vikingastaden · https://wp.ejdern.org/turlista/ · https://sl.se/biljetter/sortiment-och-regler/biljetter-for-resor-med-waxholmsbolagets-skargardsbatar (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Birka?", svar: "Nej. Rederierna som kör till Birka har egna priser och biljetter; enligt SL gäller SL:s och Waxholmsbolagets biljetter bara på de delar av en resa som körs av SL respektive Waxholmsbolaget." },
      { fraga: "Går det båt till Birka på vintern?", svar: "Nej. Under lågsäsongen, november till april, finns ingen ordinarie båttrafik till ön. Strömmas båt går åter från maj 2027." },
    ],
    kallor: ["https://www.stromma.com/sv-se/stockholm/utflykter/dagsutflykter/birka-vikingastaden/", "https://www.birkavikingastaden.se/resa-hit/", "https://www.rederimalarstaden.se/birka-vikingastaden", "https://wp.ejdern.org/turlista/", "https://sl.se/biljetter/sortiment-och-regler/biljetter-for-resor-med-waxholmsbolagets-skargardsbatar"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-03-14",
  },
  "musko": {
    // KÄLLA: https://kund.printhuset-sthlm.se/sl/v849.pdf · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter (kontrollerad 2026-12-14)
    beskrivning: "Till Muskö: SL-buss 849 från Ösmo centrum ut på ön till Hyttan, 36–43 min. Vuxen 43 kr med SL-biljett.",
    pris: "SL 43 kr",
    biljett: "SL-biljett gäller",
    faq: [
      // KÄLLA: https://kund.printhuset-sthlm.se/sl/v849.pdf · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter (kontrollerad 2026-12-14)
      { fraga: "Hur tar man sig till Muskö?", svar: "SL-buss 849 går från Ösmo centrum ut på Muskö, med ändhållplats Hyttan." },
      { fraga: "Hur lång tid tar bussen till Muskö?", svar: "Från Ösmo centrum till Hyttan tar bussen 36 till 43 minuter måndag till fredag och 38 till 39 minuter på helger, enligt tabellen 13 december 2026 till 20 juni 2027." },
      { fraga: "Vad kostar resan till Muskö?", svar: "En SL-enkelbiljett kostar 43 kr för vuxen och 26 kr till rabatterat pris." },
      // KÄLLA: https://kund.printhuset-sthlm.se/sl/v849.pdf · https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Muskö?", svar: "Ja, buss 849 är SL-trafik." },
      { fraga: "Går bussen till Muskö på vintern?", svar: "Ja, buss 849 har tabell från 13 december 2026 till 20 juni 2027." },
    ],
    kallor: ["https://kund.printhuset-sthlm.se/sl/v849.pdf", "https://sl.se/biljetter/sortiment-och-regler/enkelbiljetter/enkelbiljett-75-minuter"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-06-20",
  },
  "gotska-sandon": {
    // KÄLLA: https://www.sverigesnationalparker.se/sv/upptack-nationalparkerna/gotska-sandon/besok-parken/tips-och-guider/turbat-och-boende-pa-gotska-sandon · https://app.bookspot.io/widget/v3?widgetId=09b19dc5-92ab-4e7b-bbba-0c63ef643699 · https://www.sverigesnationalparker.se/globalassets/gotska-sandon/dokument/tidtabell-nynashamn-gotska-sandon-2027.pdf · https://www.sverigesnationalparker.se/globalassets/gotska-sandon/dokument/tidtabell-farosund-gotska-sandon-2027.pdf (kontrollerad 2026-12-14)
    beskrivning: "Båt till Gotska Sandön: turbåt från Nynäshamn ca 3,5 h eller Fårösund 2 h 15 min, 28 maj–29 aug 2027. Tur och retur 1 795 kr resp. 1 395 kr.",
    pris: "Tur och retur från Nynäshamn 1 795 kr, från Fårösund 1 395 kr",
    biljett: "Biljetten köps i förväg i bokningstjänsten",
    faq: [
      // KÄLLA: https://www.sverigesnationalparker.se/sv/upptack-nationalparkerna/gotska-sandon/besok-parken/tips-och-guider/turbat-och-boende-pa-gotska-sandon · https://app.bookspot.io/widget/v3?widgetId=09b19dc5-92ab-4e7b-bbba-0c63ef643699 · https://www.sverigesnationalparker.se/globalassets/gotska-sandon/dokument/tidtabell-nynashamn-gotska-sandon-2027.pdf · https://www.sverigesnationalparker.se/globalassets/gotska-sandon/dokument/tidtabell-farosund-gotska-sandon-2027.pdf (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Gotska Sandön?", svar: "Turbåten går från Nynäshamn och Fårösund tre dagar i veckan, onsdag, fredag och söndag, 28 maj till 29 augusti 2027. Onsdagar vecka 22 och 23 går båten inte från Fårösund, och midsommarveckan har turlistorna turer tisdag och torsdag i stället för onsdag och fredag." },
      { fraga: "Hur lång tid tar båten till Gotska Sandön?", svar: "Ungefär 3 timmar och 30 minuter från Nynäshamn och 2 timmar och 15 minuter från Fårösund. Restiden kan variera med väder och vind." },
      { fraga: "Vad kostar båten till Gotska Sandön?", svar: "Bokningstjänsten anger 1 795 kr tur och retur från Nynäshamn, 1 395 kr från Fårösund och 1 620 kr mellan Nynäshamn och Fårösund via ön. Skrymmande bagage kostar 400 kr per kolli." },
      // KÄLLA: https://www.sverigesnationalparker.se/sv/upptack-nationalparkerna/gotska-sandon/besok-parken/tips-och-guider/turbat-och-boende-pa-gotska-sandon · https://app.bookspot.io/widget/v3?widgetId=09b19dc5-92ab-4e7b-bbba-0c63ef643699 · https://www.sverigesnationalparker.se/globalassets/gotska-sandon/dokument/tidtabell-nynashamn-gotska-sandon-2027.pdf · https://www.sverigesnationalparker.se/globalassets/gotska-sandon/dokument/tidtabell-farosund-gotska-sandon-2027.pdf (kontrollerad 2026-12-14)
      { fraga: "Hur bokar man båten till Gotska Sandön?", svar: "Biljett köps i förväg i nationalparkens bokningstjänst, där också boende på ön bokas. Dagsturer har 50 platser per avgång." },
      { fraga: "Går det båt till Gotska Sandön på vintern?", svar: "Nej, turbåten går bara på sommaren, 2027 från 28 maj till 29 augusti." },
    ],
    kallor: ["https://www.sverigesnationalparker.se/sv/upptack-nationalparkerna/gotska-sandon/besok-parken/tips-och-guider/turbat-och-boende-pa-gotska-sandon", "https://app.bookspot.io/widget/v3?widgetId=09b19dc5-92ab-4e7b-bbba-0c63ef643699", "https://www.sverigesnationalparker.se/globalassets/gotska-sandon/dokument/tidtabell-nynashamn-gotska-sandon-2027.pdf", "https://www.sverigesnationalparker.se/globalassets/gotska-sandon/dokument/tidtabell-farosund-gotska-sandon-2027.pdf"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-03-14",
  },
  "faro": {
    // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/farosundsleden/ · https://dokument.gotland.se:443/IntegrationService.svc/doc/content/55284 · https://gotlandskollektivtrafik.se/rg/gotlands-kollektivtrafik/vara-biljetter/biljetter-och-priser · https://www.destinationgotland.se/resa/ · https://www.destinationgotland.se/priser-bokningsinfo/biljettyper-och-rabatter/biljettyper/ (kontrollerad 2026-12-14)
    beskrivning: "Till Fårö: avgiftsfri vägfärja Fårösund–Broa, 6 min. Buss 20 från Visby busstation till Fårösund färjeläge, en timme, 50 kr (zon AB).",
    pris: "Vägfärjan avgiftsfri; buss 20 Visby–Fårösund 50 kr",
    biljett: "Gotlands kollektivtrafik, zon AB",
    faq: [
      // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/farosundsleden/ · https://dokument.gotland.se:443/IntegrationService.svc/doc/content/55284 · https://gotlandskollektivtrafik.se/rg/gotlands-kollektivtrafik/vara-biljetter/biljetter-och-priser · https://www.destinationgotland.se/resa/ · https://www.destinationgotland.se/priser-bokningsinfo/biljettyper-och-rabatter/biljettyper/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Fårö?", svar: "Trafikverkets avgiftsfria vägfärja Fårösundsleden går mellan Fårösund på norra Gotland och Broa på Fårö. Till Gotland går Destination Gotland från Nynäshamn och Oskarshamn, omkring tre timmar till Visby." },
      { fraga: "Hur lång tid tar färjan till Fårö?", svar: "Överfarten tar sex minuter. Buss 20 från Visby busstation till Fårösund färjeläge tar 60 minuter." },
      { fraga: "Vad kostar färjan till Fårö?", svar: "Fårösundsleden är avgiftsfri. Buss 20 Visby till Fårösund kostar 50 kr för vuxen med enkelbiljett zon AB. Destination Gotlands priser varierar." },
      // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/farosundsleden/ · https://dokument.gotland.se:443/IntegrationService.svc/doc/content/55284 · https://gotlandskollektivtrafik.se/rg/gotlands-kollektivtrafik/vara-biljetter/biljetter-och-priser · https://www.destinationgotland.se/resa/ · https://www.destinationgotland.se/priser-bokningsinfo/biljettyper-och-rabatter/biljettyper/ (kontrollerad 2026-12-14)
      { fraga: "Kan man åka med SL-kort till Fårö?", svar: "Nej, på Gotland gäller Gotlands kollektivtrafiks biljetter; Visby med cirka åtta kilometers radie är zon A och resten av ön zon B." },
      { fraga: "Går färjan till Fårö på vintern?", svar: "Ja. Fårösundsledens tidtabell visar avgångar i december 2026, och buss 20 har tabell från 16 augusti 2026 till 12 juni 2027." },
    ],
    kallor: ["https://www.trafikverket.se/resa-och-trafik/farjetrafik/farosundsleden/", "https://dokument.gotland.se:443/IntegrationService.svc/doc/content/55284", "https://gotlandskollektivtrafik.se/rg/gotlands-kollektivtrafik/vara-biljetter/biljetter-och-priser", "https://www.destinationgotland.se/resa/", "https://www.destinationgotland.se/priser-bokningsinfo/biljettyper-och-rabatter/biljettyper/"],
    kontrollerad: "2026-12-14",
    giltigTill: "2027-06-12",
  },
  "branno": {
    // KÄLLA: https://tidtabeller.vasttrafik.se/5283__0__LINE__20261213__20270606__52be0cc8-e681-4a3d-9414-619e48ec9ad0__1,0__2871405.html · https://tidtabeller.vasttrafik.se/5282__0__LINE__20261213__20270606__88571092-4dde-497a-beb0-0953dbb1b7ee__1,0__2871378.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ · https://styrsobolaget.se/biljetter/ (kontrollerad 2026-12-14)
    beskrivning: "Båten till Brännö går från Saltholmen och tar 18 till 23 minuter till Rödsten. Västtrafiks biljett för zon A gäller, vuxen 38 kr.",
    pris: "Vuxen 38 kr (Västtrafik, zon A)",
    biljett: "Västtrafiks biljett gäller",
    faq: [
      // KÄLLA: https://tidtabeller.vasttrafik.se/5283__0__LINE__20261213__20270606__52be0cc8-e681-4a3d-9414-619e48ec9ad0__1,0__2871405.html · https://tidtabeller.vasttrafik.se/5282__0__LINE__20261213__20270606__88571092-4dde-497a-beb0-0953dbb1b7ee__1,0__2871378.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ · https://styrsobolaget.se/biljetter/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Brännö?", svar: "Styrsöbolaget kör Västtrafiks linje 283 till Brännö Rödsten och linje 282 via Styrsö till Brännö Husvik." },
      { fraga: "Varifrån går båten till Brännö?", svar: "Båtarna går från Saltholmen i Göteborg." },
      { fraga: "Hur lång tid tar båten till Brännö?", svar: "Linje 283 tar 18 till 23 minuter från Saltholmen till Brännö Rödsten, enligt tidtabellen 13 december 2026 till 6 juni 2027." },
      // KÄLLA: https://tidtabeller.vasttrafik.se/5283__0__LINE__20261213__20270606__52be0cc8-e681-4a3d-9414-619e48ec9ad0__1,0__2871405.html · https://tidtabeller.vasttrafik.se/5282__0__LINE__20261213__20270606__88571092-4dde-497a-beb0-0953dbb1b7ee__1,0__2871378.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ · https://styrsobolaget.se/biljetter/ (kontrollerad 2026-12-14)
      { fraga: "Vad kostar båten till Brännö?", svar: "Båten ingår i Västtrafiks zon A. En enkelbiljett för vuxen kostar 38 kr och för ungdom 29 kr." },
      { fraga: "Gäller Västtrafiks biljett till Brännö?", svar: "Ja. Styrsöbolaget skriver att Västtrafiks biljettpriser för zon A gäller i södra skärgården." },
      { fraga: "Går det båt till Brännö på vintern?", svar: "Ja, linje 283 går hela vintern och våren enligt tabellen 13 december 2026 till 6 juni 2027." },
    ],
    kallor: ["https://tidtabeller.vasttrafik.se/5283__0__LINE__20261213__20270606__52be0cc8-e681-4a3d-9414-619e48ec9ad0__1,0__2871405.html", "https://tidtabeller.vasttrafik.se/5282__0__LINE__20261213__20270606__88571092-4dde-497a-beb0-0953dbb1b7ee__1,0__2871378.html", "https://www.vasttrafik.se/biljetter/enkelbiljetter/", "https://www.vasttrafik.se/reseplanering/abc/", "https://styrsobolaget.se/biljetter/"],
    kontrollerad: "2026-12-14",
    // giltigTill: tidigaste slutdatum bland källorna: https://tidtabeller.vasttrafik.se/5283__0__LINE__20261213__20270606__52be0cc8-e681-4a3d-9414-619e48ec9ad0__1,0__2871405.html "Gäller 13 dec 2026 – 6 jun 2027" (läst 2026-12-14)
    giltigTill: "2027-06-06",
  },
  "vrango": {
    // KÄLLA: https://tidtabeller.vasttrafik.se/5281__0__LINE__20261213__20270606__95d872ec-b99b-40c5-b0db-6cda6c7d2b17__1,0__2871349.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ · https://styrsobolaget.se/biljetter/ (kontrollerad 2026-12-14)
    beskrivning: "Båt 281 till Vrångö går från Saltholmen och tar 18 minuter till en timme beroende på stopp. Västtrafiks zon A gäller, vuxen 38 kr.",
    pris: "Vuxen 38 kr (Västtrafik, zon A)",
    biljett: "Västtrafiks biljett gäller",
    faq: [
      // KÄLLA: https://tidtabeller.vasttrafik.se/5281__0__LINE__20261213__20270606__95d872ec-b99b-40c5-b0db-6cda6c7d2b17__1,0__2871349.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ · https://styrsobolaget.se/biljetter/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Vrångö?", svar: "Styrsöbolaget kör Västtrafiks linje 281 till Vrångö." },
      { fraga: "Varifrån går båten till Vrångö?", svar: "Linje 281 går från Saltholmen i Göteborg." },
      { fraga: "Hur lång tid tar båten till Vrångö?", svar: "Från Saltholmen tar båten 18 minuter till drygt en timme, beroende på hur många bryggor den angör på vägen." },
      // KÄLLA: https://tidtabeller.vasttrafik.se/5281__0__LINE__20261213__20270606__95d872ec-b99b-40c5-b0db-6cda6c7d2b17__1,0__2871349.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ · https://styrsobolaget.se/biljetter/ (kontrollerad 2026-12-14)
      { fraga: "Vad kostar båten till Vrångö?", svar: "Båten ingår i Västtrafiks zon A. En enkelbiljett för vuxen kostar 38 kr och för ungdom 29 kr." },
      { fraga: "Gäller Västtrafiks biljett till Vrångö?", svar: "Ja. Styrsöbolaget skriver att Västtrafiks biljettpriser för zon A gäller i södra skärgården." },
      { fraga: "Går det båt till Vrångö på vintern?", svar: "Ja, linje 281 går hela vintern och våren enligt tabellen 13 december 2026 till 6 juni 2027." },
    ],
    kallor: ["https://tidtabeller.vasttrafik.se/5281__0__LINE__20261213__20270606__95d872ec-b99b-40c5-b0db-6cda6c7d2b17__1,0__2871349.html", "https://www.vasttrafik.se/biljetter/enkelbiljetter/", "https://www.vasttrafik.se/reseplanering/abc/", "https://styrsobolaget.se/biljetter/"],
    kontrollerad: "2026-12-14",
    // giltigTill: tidigaste slutdatum bland källorna: https://tidtabeller.vasttrafik.se/5281__0__LINE__20261213__20270606__95d872ec-b99b-40c5-b0db-6cda6c7d2b17__1,0__2871349.html "Gäller 13 dec 2026 – 6 jun 2027" (läst 2026-12-14)
    giltigTill: "2027-06-06",
  },
  "ockero": {
    // KÄLLA: https://vtstorage002.blob.core.windows.net/vtstoragecontainer01/6290__0__LINE__20261213__20271211__88e62652-5fae-4c30-8d7a-84307110cf99__0,0__2857079.html · https://tidtabeller.vasttrafik.se/5206__0__LINE__20261213__20271211__bde7ec44-b62a-4427-b5e0-e068b3c596e5__0,0__2841692.html · https://www.trafikverket.se/resa-och-trafik/farjetrafik/honoleden/ · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ · https://tidtabeller.vasttrafik.se/6281__0__LINE__20261213__20271211__22814e0a-f1b6-4f42-93bf-04b9a8f32a64__0,0__2856835.html (kontrollerad 2026-12-14)
    beskrivning: "Buss 290 tar 57 till 60 minuter från Nils Ericson Terminalen till Öckerö på vardagar, och vägfärjan är gratis. Västtrafik zon A, vuxen 38 kr.",
    pris: "Vuxen 38 kr (Västtrafik, zon A); vägfärjan är avgiftsfri",
    biljett: "Västtrafiks biljett gäller",
    faq: [
      // KÄLLA: https://vtstorage002.blob.core.windows.net/vtstoragecontainer01/6290__0__LINE__20261213__20271211__88e62652-5fae-4c30-8d7a-84307110cf99__0,0__2857079.html · https://tidtabeller.vasttrafik.se/5206__0__LINE__20261213__20271211__bde7ec44-b62a-4427-b5e0-e068b3c596e5__0,0__2841692.html · https://www.trafikverket.se/resa-och-trafik/farjetrafik/honoleden/ · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ · https://tidtabeller.vasttrafik.se/6281__0__LINE__20261213__20271211__22814e0a-f1b6-4f42-93bf-04b9a8f32a64__0,0__2856835.html (kontrollerad 2026-12-14)
      { fraga: "Hur tar man sig till Öckerö?", svar: "Buss 290 går vardagar från Nils Ericson Terminalen och följer med vägfärjan Hönöleden. Alla dagar kan du ta X6 till Lilla Varholmen, vägfärjan till Hönö och buss 1 vidare till Öckerö." },
      { fraga: "Hur lång tid tar resan till Öckerö?", svar: "Buss 290 tar 57 till 60 minuter från Nils Ericson Terminalen till Öckerö färjeläge. Vägfärjan över Hönöleden tar 13 minuter." },
      { fraga: "Vad kostar resan till Öckerö?", svar: "Öckerö ligger i Västtrafiks zon A, så en enkelbiljett för vuxen kostar 38 kr. Resan med vägfärjan är avgiftsfri." },
      // KÄLLA: https://vtstorage002.blob.core.windows.net/vtstoragecontainer01/6290__0__LINE__20261213__20271211__88e62652-5fae-4c30-8d7a-84307110cf99__0,0__2857079.html · https://tidtabeller.vasttrafik.se/5206__0__LINE__20261213__20271211__bde7ec44-b62a-4427-b5e0-e068b3c596e5__0,0__2841692.html · https://www.trafikverket.se/resa-och-trafik/farjetrafik/honoleden/ · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ · https://tidtabeller.vasttrafik.se/6281__0__LINE__20261213__20271211__22814e0a-f1b6-4f42-93bf-04b9a8f32a64__0,0__2856835.html (kontrollerad 2026-12-14)
      { fraga: "Gäller Västtrafiks biljett till Öckerö?", svar: "Ja, Västtrafiks biljett för zon A gäller på bussarna." },
      { fraga: "Går det att åka till Öckerö på vintern?", svar: "Ja, buss 290 och X6 går enligt tabellerna från 13 december 2026." },
    ],
    kallor: ["https://vtstorage002.blob.core.windows.net/vtstoragecontainer01/6290__0__LINE__20261213__20271211__88e62652-5fae-4c30-8d7a-84307110cf99__0,0__2857079.html", "https://tidtabeller.vasttrafik.se/5206__0__LINE__20261213__20271211__bde7ec44-b62a-4427-b5e0-e068b3c596e5__0,0__2841692.html", "https://www.trafikverket.se/resa-och-trafik/farjetrafik/honoleden/", "https://www.vasttrafik.se/biljetter/enkelbiljetter/", "https://www.vasttrafik.se/reseplanering/abc/", "https://tidtabeller.vasttrafik.se/6281__0__LINE__20261213__20271211__22814e0a-f1b6-4f42-93bf-04b9a8f32a64__0,0__2856835.html"],
    kontrollerad: "2026-12-14",
    // giltigTill: tidigaste slutdatum bland källorna: inget slutdatum i https://www.vasttrafik.se/biljetter/enkelbiljetter/ "Pris för enkelbiljett", därför kontrolldatum + 180 dagar; tabellerna gäller längre (X6 till 2027-06-13, 290 till 2027-12-11) (läst 2026-12-14)
    giltigTill: "2027-06-12",
  },
  "roro": {
    // KÄLLA: https://vtstorage002.blob.core.windows.net/vtstoragecontainer01/6290__0__LINE__20261213__20271211__88e62652-5fae-4c30-8d7a-84307110cf99__0,0__2857079.html · https://tidtabeller.vasttrafik.se/6281__0__LINE__20261213__20271211__22814e0a-f1b6-4f42-93bf-04b9a8f32a64__0,0__2856835.html · https://www.trafikverket.se/resa-och-trafik/farjetrafik/nordoleden/ · https://www.trafikverket.se/contentassets/5ff05e77bb514ea8af1ecaf496895324/ordinarie-tidtabell---vardag-och-helg-2026-05-25.pdf · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ (kontrollerad 2026-12-14)
    beskrivning: "Till Rörö tar du buss 290 till Burö färjeläge, 67 till 69 minuter, och Nordöleden cirka 18 minuter. Bussen kostar 38 kr, zon A.",
    pris: "Buss: vuxen 38 kr (Västtrafik, zon A)",
    biljett: "Västtrafiks biljett gäller på bussen",
    faq: [
      // KÄLLA: https://vtstorage002.blob.core.windows.net/vtstoragecontainer01/6290__0__LINE__20261213__20271211__88e62652-5fae-4c30-8d7a-84307110cf99__0,0__2857079.html · https://tidtabeller.vasttrafik.se/6281__0__LINE__20261213__20271211__22814e0a-f1b6-4f42-93bf-04b9a8f32a64__0,0__2856835.html · https://www.trafikverket.se/resa-och-trafik/farjetrafik/nordoleden/ · https://www.trafikverket.se/contentassets/5ff05e77bb514ea8af1ecaf496895324/ordinarie-tidtabell---vardag-och-helg-2026-05-25.pdf · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ (kontrollerad 2026-12-14)
      { fraga: "Hur tar man sig till Rörö?", svar: "Buss 290 eller buss 1 går till Burö färjeläge, och därifrån tar Trafikverkets vägfärja Nordöleden dig till Rörö." },
      { fraga: "Varifrån går färjan till Rörö?", svar: "Vägfärjan Nordöleden går från Burö färjeläge." },
      { fraga: "Hur lång tid tar resan till Rörö?", svar: "Buss 290 tar 67 till 69 minuter från Nils Ericson Terminalen till Burö färjeläge på vardagar. Buss 1 tar 18 till 21 minuter från Hönö färjeläge, och färjan till Rörö cirka 18 minuter." },
      // KÄLLA: https://vtstorage002.blob.core.windows.net/vtstoragecontainer01/6290__0__LINE__20261213__20271211__88e62652-5fae-4c30-8d7a-84307110cf99__0,0__2857079.html · https://tidtabeller.vasttrafik.se/6281__0__LINE__20261213__20271211__22814e0a-f1b6-4f42-93bf-04b9a8f32a64__0,0__2856835.html · https://www.trafikverket.se/resa-och-trafik/farjetrafik/nordoleden/ · https://www.trafikverket.se/contentassets/5ff05e77bb514ea8af1ecaf496895324/ordinarie-tidtabell---vardag-och-helg-2026-05-25.pdf · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ (kontrollerad 2026-12-14)
      { fraga: "Vad kostar bussen mot Rörö?", svar: "Öckerö kommun ligger i Västtrafiks zon A, så en enkelbiljett för vuxen kostar 38 kr." },
      { fraga: "Går det att åka till Rörö på vintern?", svar: "Ja. Nordöleden går enligt ordinarie tidtabell, och bussarna enligt tabellerna från 13 december 2026." },
    ],
    kallor: ["https://vtstorage002.blob.core.windows.net/vtstoragecontainer01/6290__0__LINE__20261213__20271211__88e62652-5fae-4c30-8d7a-84307110cf99__0,0__2857079.html", "https://tidtabeller.vasttrafik.se/6281__0__LINE__20261213__20271211__22814e0a-f1b6-4f42-93bf-04b9a8f32a64__0,0__2856835.html", "https://www.trafikverket.se/resa-och-trafik/farjetrafik/nordoleden/", "https://www.trafikverket.se/contentassets/5ff05e77bb514ea8af1ecaf496895324/ordinarie-tidtabell---vardag-och-helg-2026-05-25.pdf", "https://www.vasttrafik.se/biljetter/enkelbiljetter/", "https://www.vasttrafik.se/reseplanering/abc/"],
    kontrollerad: "2026-12-14",
    // giltigTill: tidigaste slutdatum bland källorna: inget slutdatum i https://www.vasttrafik.se/biljetter/enkelbiljetter/ "Pris för enkelbiljett", därför kontrolldatum + 180 dagar; buss 290 och 1 gäller till 2027-12-11, Nordöleden saknar slutdatum (läst 2026-12-14)
    giltigTill: "2027-06-12",
  },
  "dyron": {
    // KÄLLA: https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html · https://tidtabeller.vasttrafik.se/6326__0__LINE__20261213__20270331__182bf520-69ad-496b-82ce-c22c06fcac5c__0,0__2827272.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ (kontrollerad 2026-12-14)
    beskrivning: "Färjan till Dyrön går från Rönnängs brygga på Tjörn och tar 10 till 23 minuter. Västtrafik, vuxen 38 kr; från Göteborg 76 kr.",
    pris: "Vuxen 38 kr (Västtrafik, zon B); från Göteborg 76 kr",
    biljett: "Västtrafiks biljett gäller",
    faq: [
      // KÄLLA: https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html · https://tidtabeller.vasttrafik.se/6326__0__LINE__20261213__20270331__182bf520-69ad-496b-82ce-c22c06fcac5c__0,0__2827272.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Dyrön?", svar: "Västtrafiks färja linje 361 går från Rönnängs brygga till Dyrön norra, och linje 326 går från Rökan till Dyrön södra." },
      { fraga: "Varifrån går båten till Dyrön?", svar: "Från Rönnängs brygga på Tjörn, eller från Rökan i Kungälv. Alla turer på linje 326 måste förbeställas." },
      { fraga: "Hur lång tid tar båten till Dyrön?", svar: "Från Rönnäng tar båten 10 minuter direkt och upp till 23 minuter via Åstol eller Tjörnekalv. Från Rökan tar den 25 minuter." },
      // KÄLLA: https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html · https://tidtabeller.vasttrafik.se/6326__0__LINE__20261213__20270331__182bf520-69ad-496b-82ce-c22c06fcac5c__0,0__2827272.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ (kontrollerad 2026-12-14)
      { fraga: "Vad kostar resan till Dyrön?", svar: "Båten ligger i Västtrafiks zon B och kostar 38 kr för vuxen. Hela resan från Nils Ericson Terminalen kostar 76 kr för vuxen och 58 kr för ungdom." },
      { fraga: "Gäller Västtrafiks biljett till Dyrön?", svar: "Ja, linje 361 och 326 är Västtrafiks färjelinjer." },
      { fraga: "Går det båt till Dyrön på vintern?", svar: "Ja. Linje 361 går enligt tabellen 13 december 2026 till 13 juni 2027, och linje 326 enligt tabellen till 31 mars 2027." },
    ],
    kallor: ["https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html", "https://tidtabeller.vasttrafik.se/6326__0__LINE__20261213__20270331__182bf520-69ad-496b-82ce-c22c06fcac5c__0,0__2827272.html", "https://www.vasttrafik.se/biljetter/enkelbiljetter/", "https://www.vasttrafik.se/reseplanering/abc/"],
    kontrollerad: "2026-12-14",
    // giltigTill: tidigaste slutdatum bland källorna: https://tidtabeller.vasttrafik.se/6326__0__LINE__20261213__20270331__182bf520-69ad-496b-82ce-c22c06fcac5c__0,0__2827272.html "Gäller 13 dec 2026 – 31 mar 2027" (läst 2026-12-14)
    giltigTill: "2027-03-31",
  },
  "karingon": {
    // KÄLLA: https://tidtabeller.vasttrafik.se/6381__0__LINE__20261213__20271211__b32072d0-379d-4fcf-abdd-bcede2e13b38__0,0__2848433.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ · https://www.andersbat.se/battaxi/ (kontrollerad 2026-12-14)
    beskrivning: "Färjan till Käringön går från Tuvesvik på Orust och tar 35 till 45 minuter. Västtrafiks biljett gäller, vuxen 38 kr.",
    pris: "Vuxen 38 kr (Västtrafik, zon C)",
    biljett: "Västtrafiks biljett gäller",
    faq: [
      // KÄLLA: https://tidtabeller.vasttrafik.se/6381__0__LINE__20261213__20271211__b32072d0-379d-4fcf-abdd-bcede2e13b38__0,0__2848433.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ · https://www.andersbat.se/battaxi/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Käringön?", svar: "Västtrafiks personfärja linje 381 går alla dagar, enligt tabellen från 13 december 2026. Anders Båt kör också fasta båttaxiturer från bland annat Hälleviksstrand." },
      { fraga: "Varifrån går båten till Käringön?", svar: "Linje 381 går från Tuvesvik på västra Orust." },
      { fraga: "Hur lång tid tar båten till Käringön?", svar: "Båten tar 35 till 45 minuter från Tuvesvik, enligt tabellen från 13 december 2026." },
      // KÄLLA: https://tidtabeller.vasttrafik.se/6381__0__LINE__20261213__20271211__b32072d0-379d-4fcf-abdd-bcede2e13b38__0,0__2848433.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ · https://www.andersbat.se/battaxi/ (kontrollerad 2026-12-14)
      { fraga: "Vad kostar båten till Käringön?", svar: "Linje 381 ligger i Västtrafiks zon C och kostar 38 kr för vuxen. Anders Båts båttaxi från Hälleviksstrand kostar 800 kr plus 100 kr per person dagtid, med 50 procents tillägg på kvällen eller efter mörkrets inbrott och 100 procent på natten." },
      { fraga: "Gäller Västtrafiks biljett till Käringön?", svar: "Ja, linje 381 är Västtrafiks färjelinje." },
      { fraga: "Går det båt till Käringön på vintern?", svar: "Ja, linje 381 går hela vintern." },
    ],
    kallor: ["https://tidtabeller.vasttrafik.se/6381__0__LINE__20261213__20271211__b32072d0-379d-4fcf-abdd-bcede2e13b38__0,0__2848433.html", "https://www.vasttrafik.se/biljetter/enkelbiljetter/", "https://www.vasttrafik.se/reseplanering/abc/", "https://www.andersbat.se/battaxi/"],
    kontrollerad: "2026-12-14",
    // giltigTill: tidigaste slutdatum bland källorna: https://tidtabeller.vasttrafik.se/6381__0__LINE__20261213__20271211__b32072d0-379d-4fcf-abdd-bcede2e13b38__0,0__2848433.html "Gäller 13 dec 2026 – 11 dec 2027 utom 01 apr – 31 okt" (läst 2026-12-14)
    giltigTill: "2027-03-31",
  },
  "lysekil": {
    // KÄLLA: https://tidtabeller.vasttrafik.se/4841__0__LINE__20261213__20270613__e6aef6fe-509e-4cd0-b9d5-a9a0e9001b0a__1,0__2835987.html · https://tidtabeller.vasttrafik.se/4847__0__LINE__20261213__20271211__44e04bac-4d0d-4adb-9cfa-d94edeb2c650__1,0__2827813.html · https://www.trafikverket.se/resa-och-trafik/farjetrafik/gullmarsleden/ · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ (kontrollerad 2026-12-14)
    beskrivning: "Buss 841 tar dig från Göteborg till Lysekil på två timmar för 114 kr. Färjan från Fiskebäckskil på Skaftö tar 12 till 20 minuter, 38 kr.",
    pris: "Vuxen 38 kr (Västtrafik, zon C); från Göteborg 114 kr",
    biljett: "Västtrafiks biljett gäller",
    faq: [
      // KÄLLA: https://tidtabeller.vasttrafik.se/4841__0__LINE__20261213__20270613__e6aef6fe-509e-4cd0-b9d5-a9a0e9001b0a__1,0__2835987.html · https://tidtabeller.vasttrafik.se/4847__0__LINE__20261213__20271211__44e04bac-4d0d-4adb-9cfa-d94edeb2c650__1,0__2827813.html · https://www.trafikverket.se/resa-och-trafik/farjetrafik/gullmarsleden/ · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Lysekil?", svar: "Västtrafiks färja linje 847 går mellan Fiskebäckskil på Skaftö och Ångbåtsbryggan i Lysekil. Trafikverkets vägfärja Gullmarsleden går över Gullmarsfjorden." },
      { fraga: "Hur lång tid tar resan till Lysekil?", svar: "Buss 841 tar 117 till 121 minuter från Nils Ericson Terminalen till Lysekils södra hamn. Färjan från Fiskebäckskil tar 12 till 20 minuter." },
      { fraga: "Vad kostar resan till Lysekil?", svar: "Från Nils Ericson Terminalen kostar enkelbiljetten 114 kr för vuxen och 87 kr för ungdom. Färjan från Fiskebäckskil kostar 38 kr för vuxen, och vägfärjan Gullmarsleden är avgiftsfri." },
      // KÄLLA: https://tidtabeller.vasttrafik.se/4841__0__LINE__20261213__20270613__e6aef6fe-509e-4cd0-b9d5-a9a0e9001b0a__1,0__2835987.html · https://tidtabeller.vasttrafik.se/4847__0__LINE__20261213__20271211__44e04bac-4d0d-4adb-9cfa-d94edeb2c650__1,0__2827813.html · https://www.trafikverket.se/resa-och-trafik/farjetrafik/gullmarsleden/ · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ (kontrollerad 2026-12-14)
      { fraga: "Gäller Västtrafiks biljett till Lysekil?", svar: "Ja, på buss 841 och på färjan linje 847." },
      { fraga: "Går det båt till Lysekil på vintern?", svar: "Ja, linje 847 går enligt vintertabellen från 13 december 2026." },
    ],
    kallor: ["https://tidtabeller.vasttrafik.se/4841__0__LINE__20261213__20270613__e6aef6fe-509e-4cd0-b9d5-a9a0e9001b0a__1,0__2835987.html", "https://tidtabeller.vasttrafik.se/4847__0__LINE__20261213__20271211__44e04bac-4d0d-4adb-9cfa-d94edeb2c650__1,0__2827813.html", "https://www.trafikverket.se/resa-och-trafik/farjetrafik/gullmarsleden/", "https://www.vasttrafik.se/biljetter/enkelbiljetter/", "https://www.vasttrafik.se/reseplanering/abc/"],
    kontrollerad: "2026-12-14",
    // giltigTill: tidigaste slutdatum bland källorna: inget slutdatum i https://www.vasttrafik.se/biljetter/enkelbiljetter/ "Pris för enkelbiljett", därför kontrolldatum + 180 dagar; tabellerna 841 och 847 gäller till 2027-06-13 (läst 2026-12-14)
    giltigTill: "2027-06-12",
  },
  "smogen": {
    // KÄLLA: https://tidtabeller.vasttrafik.se/4860__0__LINE__20261213__20270613__600d82fa-f771-4873-98d4-6513d0fb44a2__1,0__2827407.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ (kontrollerad 2026-12-14)
    beskrivning: "Smögen nås med buss 860 från Uddevalla på 88 minuter, ingen båt behövs. Från Göteborg kostar resan 114 kr med Västtrafik.",
    pris: "Vuxen 38 kr från Uddevalla; 114 kr från Göteborg (Västtrafik)",
    biljett: "Västtrafiks biljett gäller",
    faq: [
      // KÄLLA: https://tidtabeller.vasttrafik.se/4860__0__LINE__20261213__20270613__600d82fa-f771-4873-98d4-6513d0fb44a2__1,0__2827407.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ (kontrollerad 2026-12-14)
      { fraga: "Behöver man båt till Smögen?", svar: "Nej. Buss 860 går från Uddevalla och Torp via Kungshamn till Smögen busstation." },
      { fraga: "Hur lång tid tar resan till Smögen?", svar: "Buss 860 tar 88 minuter från Uddevalla central till Smögen busstation, enligt tabellen 13 december 2026 till 13 juni 2027." },
      { fraga: "Vad kostar resan till Smögen?", svar: "Från Uddevalla kostar enkelbiljetten 38 kr för vuxen, eftersom båda ligger i zon C. Från Nils Ericson Terminalen i Göteborg kostar den 114 kr för vuxen." },
      // KÄLLA: https://tidtabeller.vasttrafik.se/4860__0__LINE__20261213__20270613__600d82fa-f771-4873-98d4-6513d0fb44a2__1,0__2827407.html · https://www.vasttrafik.se/biljetter/enkelbiljetter/ · https://www.vasttrafik.se/reseplanering/abc/ (kontrollerad 2026-12-14)
      { fraga: "Gäller Västtrafiks biljett till Smögen?", svar: "Ja, på buss 860." },
    ],
    kallor: ["https://tidtabeller.vasttrafik.se/4860__0__LINE__20261213__20270613__600d82fa-f771-4873-98d4-6513d0fb44a2__1,0__2827407.html", "https://www.vasttrafik.se/biljetter/enkelbiljetter/", "https://www.vasttrafik.se/reseplanering/abc/"],
    kontrollerad: "2026-12-14",
    // giltigTill: tidigaste slutdatum bland källorna: inget slutdatum i https://www.vasttrafik.se/biljetter/enkelbiljetter/ "Pris för enkelbiljett", därför kontrolldatum + 180 dagar; tabellen 860 gäller till 2027-06-13 (läst 2026-12-14)
    giltigTill: "2027-06-12",
  },
  "vinga": {
    // KÄLLA: https://www.stromma.com/sv-se/goteborg/utflykter/guidad-batutflykt-till-vinga/ · https://tourist-fishing.se/batturer/vinga-tur-retur/ · https://boattrips.se/battur-till-vinga/ · https://styrsobolaget.se/biljetter/ · https://vinga.nu/turbatar/ (kontrollerad 2026-12-14)
    beskrivning: "Hönö Båtturer kör till Vinga från Fotö eller Hönö Klåva på 30 minuter, mars till september. Strömma går sommartid från Lilla Bommen, från 370 kr.",
    pris: "Tur och retur från 370 kr (Strömma), 400–425 kr från Hönö",
    faq: [
      // KÄLLA: https://www.stromma.com/sv-se/goteborg/utflykter/guidad-batutflykt-till-vinga/ · https://tourist-fishing.se/batturer/vinga-tur-retur/ · https://boattrips.se/battur-till-vinga/ · https://styrsobolaget.se/biljetter/ · https://vinga.nu/turbatar/ (kontrollerad 2026-12-14)
      { fraga: "Vilka båtar går till Vinga?", svar: "Strömma kör guidade båtutflykter från Lilla Bommen. Hönö Båtturer kör från Fotö och Hönö Klåva, Kastor Boat Trips från Hönö Klåva, och Styrsöbolagets M/S Kungsö från Stenpiren. Enligt föreningen Winga Vänner går också Silvana från Hönö Klåva och Emma från Fotö." },
      { fraga: "Hur lång tid tar båten till Vinga?", svar: "Från Lilla Bommen tar Strömmas båt ungefär 1 timme och 15 minuter enkel väg. Från Fotö eller Hönö Klåva tar Hönö Båtturers båt 30 minuter." },
      { fraga: "Vad kostar båten till Vinga?", svar: "Strömmas båtutflykt kostar från 370 kr. Hönö Båtturer tar 425 kr för vuxen tur och retur mitt i sommaren 2027, och Kastor Boat Trips 400 kr för vuxen." },
      // KÄLLA: https://www.stromma.com/sv-se/goteborg/utflykter/guidad-batutflykt-till-vinga/ · https://tourist-fishing.se/batturer/vinga-tur-retur/ · https://boattrips.se/battur-till-vinga/ · https://styrsobolaget.se/biljetter/ · https://vinga.nu/turbatar/ (kontrollerad 2026-12-14)
      { fraga: "Gäller Västtrafiks biljett till Vinga?", svar: "Nej, inte på M/S Kungsö. Styrsöbolaget skriver att Västtrafiks priser för zon A gäller i södra skärgården och över Göta älv, men att sommarturerna med M/S Kungsö har egna priser och att biljetterna köps via Billetto." },
      { fraga: "Går det båt till Vinga på vintern?", svar: "Nej. Hönö Båtturer börjar säsongen 2027 den 28 mars, Kastor kör april till september och Strömma går åter i juni 2027." },
    ],
    kallor: ["https://www.stromma.com/sv-se/goteborg/utflykter/guidad-batutflykt-till-vinga/", "https://tourist-fishing.se/batturer/vinga-tur-retur/", "https://boattrips.se/battur-till-vinga/", "https://styrsobolaget.se/biljetter/", "https://vinga.nu/turbatar/"],
    kontrollerad: "2026-12-14",
    // giltigTill: tidigaste slutdatum bland källorna: inget slutdatum i https://boattrips.se/battur-till-vinga/ "PRIS SEK 400 Vuxna", därför kontrolldatum + 180 dagar; Hönö Båtturers pris gäller till 2027-08-14 (läst 2026-12-14)
    giltigTill: "2027-06-12",
  },
}

/** Fakta för en ö om de gäller i dag (svensk tid), annars null. */
export function resvagFor(slug: string, idag: string = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())): ResvagFakta | null {
  const f = RESVAG_FAKTA[slug]
  return f && idag <= f.giltigTill ? f : null
}
