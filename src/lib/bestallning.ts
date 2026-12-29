/**
 * Beställningsrutan: en enda källa för om resan till en ö måste beställas i förväg, och hur.
 *
 * Bakgrund (faktagranskningen fas 3, uppföljning 13 december 2026): samma beställningsregel stod i fri text på
 * fem ställen (öns sida, komma-dit, FAQ, guiderna, avgångsrutan). Vid tabellbytet blev flera fel, och mallen strök
 * meningar med klockslag så att 8 öar tappade all beställningsinformation på resvägssidan (P0 37). Toms ja till
 * en enhetlig ruta 2026-12-14 08:41 New York.
 *
 * Regler för datan:
 * - `senast` är tabellens anmärkning ORDAGRANT (klockslag får stå, de är beställningsgränser, inte avgångstider).
 * - Varje post har källa och läsdatum och är kontrollerad av en oberoende Kontrollant innan den publiceras.
 * - `giltigTill` är tabellens sista giltighetsdag. Efter den visar rutan en neutral uppmaning att kontrollera hos
 *   operatören i stället för gamla regler, så att ett tabellbyte aldrig lämnar inaktuella regler kvar.
 */

export type Bestallningsregel = {
  /** Tabellens anmärkning, t.ex. "b" eller "C". */
  kod: string
  /** Anmärkningens text ordagrant ur tabellen. */
  text: string
}

export type Bestallning = {
  /** Linje eller färdsätt, som det heter i getting_there (t.ex. "Waxholmsbolaget linje 16"). */
  linje: string
  /** "alla" om varje tur till ön måste beställas, annars "vissa". */
  krav: 'alla' | 'vissa'
  /** Vilka turer som gäller, utan avgångstider (t.ex. "En del turer från Stavsnäs, bland dem alla kvällsturer"). */
  galler: string
  /** Reglerna ordagrant ur tabellens anmärkningar. */
  senast: Bestallningsregel[]
  /** Var man beställer, som läsaren ska se det. */
  via: string
  /** Telefonnummer i internationellt format för tel:-länken, om ett nummer nämns i `via`. */
  telefon?: string
  /** Tabellen där läsaren ser vilka turer det gäller. */
  tabell?: { namn: string; url: string }
  /** Operatörens sida att hänvisa till när tabellen har slutat gälla. */
  operatorUrl: string
  operator: string
  /** Tabellens giltighet, YYYY-MM-DD. Utan tabell (t.ex. Trafikverkets färjor): från kontrolldagen till nästa kontroll. */
  giltigFran: string
  giltigTill: string
  /** Perioder inom giltigheten då tabellen INTE gäller (t.ex. "utom 14 jun – 15 aug"). Rutan visar då uppmaningen. */
  utom?: { fran: string; till: string }[]
  /** true när regeln inte hör till en tabell med giltighet: giltigTill är då dagen för nästa kontroll. */
  utanTabell?: boolean
  /** Egen rubrik när "beställas" inte är operatörens ord (t.ex. "Vissa turer måste kallas"). */
  rubrik?: string
  /** Källa (url) och datum då posten senast prövades mot den. */
  kalla: string
  kontrollerad: string
}


/** Fylls av faktagranskningen; nycklar är öarnas slug. */
export const BESTALLNING: Record<string, Bestallning[]> = {
  "ekno-vastervik": [
    // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_ostra-skalo_aldersback_fr17aug-2026--15aug-2027.pdf (läst 2026-12-29)
    // KÄLLA: https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/ — "Båten går på helgfri måndag, onsdag och fredag.", "Via telefon 070-444 57 08. Telefontider tisdag, torsdag och lördag kl. 15:00 -18:00.", "Trafiken körs av Lindhaga varv AB." (läst 2026-12-29)
    {
      "linje": "Kalmar länstrafiks båt Östra Skälö–Eknö (Lindhaga varv)",
      "krav": "alla",
      "rubrik": "Länstrafikens båt måste alltid bokas i förväg",
      "galler": "Alla turer till och från Östra Eknö och Västra Eknö (anmärkning C). Båten går på helgfria måndagar, onsdagar och fredagar samt den 25 mars och 24 juni 2027.",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_ostra-skalo_aldersback_fr17aug-2026--15aug-2027.pdf (läst 2026-12-29)
          "text": "OBS! resa måste bokas mellan 15.00-18.00 på 070-444 57 08 endast dagen före avresa. Tiderna i tabellen är cirkatider och kan komma att justeras vid bokning"
        }
      ],
      "via": "Tel: 070-444 57 08. Länstrafikens webbplats anger telefontid tisdag, torsdag och lördag. Ska du åka på en måndag, ring redan på lördagen",
      "telefon": "+46704445708",
      "tabell": {
        "namn": "tidtabellen till och från Östra Skälö och Åldersbäck",
        "url": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_ostra-skalo_aldersback_fr17aug-2026--15aug-2027.pdf"
      },
      "operatorUrl": "https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/",
      "operator": "Kalmar länstrafik",
      "giltigFran": "2026-08-17",
      "giltigTill": "2027-08-15",
      "kalla": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_ostra-skalo_aldersback_fr17aug-2026--15aug-2027.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "lilla-bratton": [
    // KÄLLA: https://lillabratton.se/information/ (läst 2026-12-29)
    {
      "linje": "Lilla Brattöns färja från Almöbryggan",
      "krav": "vissa",
      "rubrik": "Utanför sommartidtabellen måste båten bokas i förväg",
      "galler": "Alla resor när sommarens tidtabell inte gäller. På sommaren går båtarna enligt tidtabell och behöver inte bokas.",
      "senast": [
        {
          "kod": "Utanför tidtabellen",
          // KÄLLA: https://lillabratton.se/information/ (läst 2026-12-29)
          "text": "Resterande tid på året måste M/S Granita förbokas för en extra kostnad. Bokning utanför M/S Granitas tidtabell sker via bokning@lillabratton.se."
        }
      ],
      "via": "Mejl till bokning@lillabratton.se",
      "operatorUrl": "https://lillabratton.se/farja/",
      "operator": "Lilla Brattön",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://lillabratton.se/information/",
      "kontrollerad": "2026-12-29"
    },
  ],
  "tjornekalv": [
    // KÄLLA: https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html (läst 2026-12-29)
    {
      "linje": "Västtrafik linje 361",
      "krav": "vissa",
      "rubrik": "Resan från Tjörnekalv måste alltid beställas",
      "galler": "Alla resor från Tjörnekalv (anmärkning h). På väg till ön räcker det på de flesta turer att säga till däcksmannen när du går ombord. Nattturen och de tidigaste morgonturerna (C) och den sista kvällsturen (D) ska beställas i båda riktningarna, alla dagar.",
      "senast": [
        {
          "kod": "h",
          // KÄLLA: https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html (läst 2026-12-29)
          "text": "För resa till Tjörnekalv, meddela däcksman vid ombordstigning Resa från Tjörnekalv måste förbeställas på tel: 0304-601242, senast 20 minuter före avgång"
        },
        {
          "kod": "C",
          // KÄLLA: https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html (läst 2026-12-29)
          "text": "Turen måste förbeställas på tel: 0304-601242 senast kl 22.30 1 dag före avresa"
        },
        {
          "kod": "D",
          // KÄLLA: https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html (läst 2026-12-29)
          "text": "Turen måste förbeställas på tel: 0304-601242 senast kl 22.30"
        }
      ],
      "via": "Tel: 0304-601242",
      "telefon": "+46304601242",
      "tabell": {
        "namn": "tidtabellen för linje 361",
        "url": "https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html"
      },
      "operatorUrl": "https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014636100000/",
      "operator": "Västtrafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-06-13",
      "kalla": "https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html",
      "kontrollerad": "2026-12-29"
    },
  ],
  "holmon": [
    // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/ (läst 2026-12-29)
    {
      "linje": "Holmöleden",
      "krav": "vissa",
      "rubrik": "Vissa färjeturer till Holmön måste kallas",
      "galler": "Turer märkta K1, K2 eller K3 i Trafikverkets tidtabell mellan Norrfjärden och Holmön. Vilka turer det är skiljer sig mellan vardagar och helger.",
      "senast": [
        {
          "kod": "K1",
          // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/ (läst 2026-12-29)
          "text": "så kallar du turen i appen dagen innan mellan kl 15.00–19.30."
        },
        {
          "kod": "K2",
          // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/ (läst 2026-12-29)
          "text": "kallar du turen i appen samma dag, från kl. 08.00 fram till 60 minuter innan avgång från Norrfjärden."
        },
        {
          "kod": "K3",
          // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/ (läst 2026-12-29)
          "text": "kallar du turen i appen senast 120 minuter innan avgång från Holmön."
        }
      ],
      "via": "I appen Trafikinfo Färjerederiet eller på telefon 0771-65 65 65",
      "telefon": "+46771656565",
      "operatorUrl": "https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/",
      "operator": "Trafikverket",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/",
      "kontrollerad": "2026-12-29"
    },
  ],
  "angeson": [
    // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/ (läst 2026-12-29)
    {
      "linje": "Holmöleden",
      "krav": "vissa",
      "rubrik": "Vissa färjeturer till Holmön måste kallas",
      "galler": "Turer märkta K1, K2 eller K3 i Trafikverkets tidtabell mellan Norrfjärden och Holmön. Vilka turer det är skiljer sig mellan vardagar och helger.",
      "senast": [
        {
          "kod": "K1",
          // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/ (läst 2026-12-29)
          "text": "så kallar du turen i appen dagen innan mellan kl 15.00–19.30."
        },
        {
          "kod": "K2",
          // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/ (läst 2026-12-29)
          "text": "kallar du turen i appen samma dag, från kl. 08.00 fram till 60 minuter innan avgång från Norrfjärden."
        },
        {
          "kod": "K3",
          // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/ (läst 2026-12-29)
          "text": "kallar du turen i appen senast 120 minuter innan avgång från Holmön."
        }
      ],
      "via": "I appen Trafikinfo Färjerederiet eller på telefon 0771-65 65 65",
      "telefon": "+46771656565",
      "operatorUrl": "https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/",
      "operator": "Trafikverket",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/",
      "kontrollerad": "2026-12-29"
    },
  ],
  "aspoja": [
    // KÄLLA: https://www.ostgotatrafiken.se/download/18.1ed171de1a12f87018c1b99/1792069972364/Linje781-170826-130627.pdf (läst 2026-12-29)
    {
      "linje": "Östgötatrafiken linje 781",
      "krav": "alla",
      "galler": "Alla resor med linje 781 mellan Arkösund och Aspöja, i båda riktningarna. Båten går måndag till fredag och söndag.",
      "senast": [
        {
          "kod": "Viktig information",
          // KÄLLA: https://www.ostgotatrafiken.se/download/18.1ed171de1a12f87018c1b99/1792069972364/Linje781-170826-130627.pdf (läst 2026-12-29)
          "text": "Alla resor måste förbeställas på telefon 0771-71 10 20 senast klockan 18:00 dagen före avresa."
        }
      ],
      "via": "Telefon 0771-71 10 20",
      "telefon": "+46771711020",
      "tabell": {
        "namn": "tidtabellen för linje 781",
        "url": "https://www.ostgotatrafiken.se/download/18.1ed171de1a12f87018c1b99/1792069972364/Linje781-170826-130627.pdf"
      },
      "operatorUrl": "https://www.ostgotatrafiken.se/res-med-oss/bestallningstrafik/skargardstrafik/resa-med-skargardstrafik",
      "operator": "Östgötatrafiken",
      "giltigFran": "2026-08-17",
      "giltigTill": "2027-06-13",
      "kalla": "https://www.ostgotatrafiken.se/download/18.1ed171de1a12f87018c1b99/1792069972364/Linje781-170826-130627.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "hogmarso": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w25.pdf (läst 2026-12-29)
    {
      "linje": "Waxholmsbolaget linje 25",
      "krav": "alla",
      "galler": "Alla turer mellan Furusund och Högmarsö, i båda riktningarna. Båten går fredag, lördag och söndag. Fredagens och söndagens turer är märkta B, lördagens C.",
      "senast": [
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w25.pdf (läst 2026-12-29)
          "text": "Beställ resan i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00 minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w25.pdf (läst 2026-12-29)
          "text": "Beställ resan i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00 senast kl. 19.00 dag före resdag."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 25",
        "url": "https://kund.printhuset-sthlm.se/wa/w25.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w25.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "missjo": [
    // KÄLLA: https://www.ostgotatrafiken.se/download/18.1ed171de1a12f87018c1b98/1792069972341/linje777-170826-130627.pdf (läst 2026-12-29)
    {
      "linje": "Östgötatrafiken linje 777",
      "krav": "alla",
      "galler": "Alla resor med linje 777 mellan Tyrislöt och Missjö, i båda riktningarna. Båten går måndag till fredag och söndag.",
      "senast": [
        {
          "kod": "Viktig information",
          // KÄLLA: https://www.ostgotatrafiken.se/download/18.1ed171de1a12f87018c1b98/1792069972341/linje777-170826-130627.pdf (läst 2026-12-29)
          "text": "Alla resor måste förbeställas på telefon 0771-71 10 20 senast klockan 18:00 dagen före avresa."
        }
      ],
      "via": "Telefon 0771-71 10 20",
      "telefon": "+46771711020",
      "tabell": {
        "namn": "tidtabellen för linje 777",
        "url": "https://www.ostgotatrafiken.se/download/18.1ed171de1a12f87018c1b98/1792069972341/linje777-170826-130627.pdf"
      },
      "operatorUrl": "https://www.ostgotatrafiken.se/res-med-oss/bestallningstrafik/skargardstrafik/resa-med-skargardstrafik",
      "operator": "Östgötatrafiken",
      "giltigFran": "2026-08-17",
      "giltigTill": "2027-06-13",
      "kalla": "https://www.ostgotatrafiken.se/download/18.1ed171de1a12f87018c1b98/1792069972341/linje777-170826-130627.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "sottunga": [
    // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf (läst 2026-12-29)
    {
      "linje": "Ålandstrafiken Södra linjen",
      "krav": "vissa",
      "rubrik": "Vissa turer måste bokas i förväg",
      "galler": "Tisdagens första tur från Långnäs till Sottunga och tisdagens sista tur från Kökar via Sottunga till Långnäs, när de är bränsleturer (B): udda veckor januari till april och 4 oktober till 31 december, varje vecka 1 maj till 8 juni och 17 augusti till 3 oktober. Från 9 juni till 16 augusti är ingen tur till eller från Sottunga märkt för bokning.",
      "senast": [
        {
          "kod": "B januari till april och oktober till december",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf (läst 2026-12-29)
          "text": "Trafikerar alla veckor, men udda veckor som bränsletur som bokas senast tors kl. 12:00 hos Ålandstrafiken."
        },
        {
          "kod": "B maj till början av juni och mitten av augusti till början av oktober",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf (läst 2026-12-29)
          "text": "Bränsletur bokas senast mån kl. 12:00 hos Ålandstrafiken."
        }
      ],
      "via": "Ålandstrafiken, tel. +358 (0)18 25 600",
      "telefon": "+3581825600",
      "tabell": {
        "namn": "turlistan för Södra linjen 2027",
        "url": "https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf"
      },
      "operatorUrl": "https://www.alandstrafiken.ax/farjetrafik/farjornas-turlistor",
      "operator": "Ålandstrafiken",
      "giltigFran": "2027-01-01",
      "giltigTill": "2027-12-31",
      "kalla": "https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "strupo": [
    // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_klintemala_fr17aug-2026-15aug-2027pdf.pdf (läst 2026-12-29)
    // KÄLLA: https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/ — "Båten går på helgfri måndag, onsdag och fredag.", "Bokning av resa ska ske senast vardagen före resdag till alla företag.", "Via telefon 070-444 57 08. Telefontider tisdag, torsdag och lördag kl. 15:00 -18:00.", "Trafiken körs av Lindhaga varv AB." (läst 2026-12-29)
    {
      "linje": "Kalmar länstrafiks båt Klintemåla–Strupö (Lindhaga varv)",
      "krav": "alla",
      "rubrik": "Länstrafikens båt måste alltid bokas i förväg",
      "galler": "Alla turer i båda riktningarna (anmärkning C). Till Strupö går båten på helgfria måndagar, onsdagar och fredagar, från Strupö bara på måndagar och fredagar. Måndagens och fredagens turer går också den 25 mars och den 24 juni 2027.",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_klintemala_fr17aug-2026-15aug-2027pdf.pdf (läst 2026-12-29)
          "text": "OBS! resa måste bokas mellan 15.00-18.00 på 070-444 57 08 endast dagen före avresa. Tiderna i tabellen är cirkatider och kan komma att justeras vid bokning"
        }
      ],
      "via": "Tel: 070-444 57 08. Länstrafikens webbplats anger telefontid tisdag, torsdag och lördag. Ska du åka på en måndag, ring redan på lördagen",
      "telefon": "+46704445708",
      "tabell": {
        "namn": "tidtabellen till och från Klintemåla",
        "url": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_klintemala_fr17aug-2026-15aug-2027pdf.pdf"
      },
      "operatorUrl": "https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/",
      "operator": "Kalmar länstrafik",
      "giltigFran": "2026-08-17",
      "giltigTill": "2027-08-15",
      "kalla": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_klintemala_fr17aug-2026-15aug-2027pdf.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "vardo": [
    // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
    {
      "linje": "Ålandstrafikens Norra linjen, Hummelvik–Torsholma",
      "krav": "vissa",
      "rubrik": "Vissa turer måste bokas i förväg",
      "galler": "Måndagens eftermiddagstur från Kumlinge till Hummelvik och måndagens tur mitt på dagen från Hummelvik, båda med M/S Knipan (anmärkning B). Övriga turer till och från Hummelvik är inte märkta för bokning. Vajerfärjan mellan Prästö och Töftö behöver du inte boka.",
      "senast": [
        {
          "kod": "B, 1 januari till 8 juni och 17 augusti till 31 december",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
          "text": "Trafikerar alla veckor, men jämna veckor som bränsletur som bokas senast ons kl. 12:00 hos Ålandstrafiken. Max 25 passagerare medtas på bränsletur."
        },
        {
          "kod": "B, 9 juni till 16 augusti",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
          "text": "Bränsletur som bokas senast fre kl. 12:00 hos Ålandstrafiken. Max 25 passagerare medtas på bränsletur."
        }
      ],
      "via": "Ålandstrafiken, tel. +358 (0)18 25 600",
      "telefon": "+3581825600",
      "tabell": {
        "namn": "Norra linjens turlista 2027",
        "url": "https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf"
      },
      "operatorUrl": "https://www.alandstrafiken.ax/farjetrafik/farjornas-turlistor",
      "operator": "Ålandstrafiken",
      "giltigFran": "2027-01-01",
      "giltigTill": "2027-12-31",
      "kalla": "https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "kalvsund": [
    // KÄLLA: https://tidtabeller.vasttrafik.se/6296__0__LINE__20261213__20271211__953e0209-564e-4a60-a224-a20920d47007__2,0__2827796.html (läst 2026-12-29)
    {
      "linje": "Västtrafik linje 296",
      "krav": "vissa",
      "galler": "Mot Grötö: den sista turen alla dagar, och på lördagar och söndagar även nattturen och två tidiga morgonturer. Mot Öckerö: de två sista turerna alla dagar, och på lördagar och söndagar även nattturen och tre tidiga morgonturer.",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://tidtabeller.vasttrafik.se/6296__0__LINE__20261213__20271211__953e0209-564e-4a60-a224-a20920d47007__2,0__2827796.html (läst 2026-12-29)
          "text": "Turen måste förbeställas senast 30 min före avresa. Burö tel: 0706-012604, Polstjernan tel: 0706-012605."
        }
      ],
      "via": "Tel: 0706-012604 (färjan Burö) eller 0706-012605 (färjan Polstjernan)",
      "telefon": "+46706012604",
      "tabell": {
        "namn": "tidtabellen för linje 296",
        "url": "https://tidtabeller.vasttrafik.se/6296__0__LINE__20261213__20271211__953e0209-564e-4a60-a224-a20920d47007__2,0__2827796.html"
      },
      "operatorUrl": "https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014629600000/",
      "operator": "Västtrafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-12-11",
      "kalla": "https://tidtabeller.vasttrafik.se/6296__0__LINE__20261213__20271211__953e0209-564e-4a60-a224-a20920d47007__2,0__2827796.html",
      "kontrollerad": "2026-12-29"
    },
  ],
  "baro": [
    // KÄLLA: https://www.gladalaxen.com/kontakta-oss/ (läst 2026-12-29). Regeln hör inte till någon tabell med giltighetstid. giltigTill är dagen för nästa kontroll.
    {
      "linje": "Glada Laxens hämtning med båt",
      "krav": "alla",
      "rubrik": "Hämtningen måste bokas i förväg",
      "galler": "All hämtning till Bärö från färjfästena på Kumlinge och Enklinge. Det finns ingen båt med tidtabell till ön.",
      "senast": [
        {
          "kod": "Förbokas",
          // KÄLLA: https://www.gladalaxen.com/kontakta-oss/ (läst 2026-12-29)
          "text": "Kommer ni med färjorna så ring i förhand och så kommer vi överens om var vi hämtar er, antingen vid Kumlinge eller Enklinge färjfäste då färjan anländer."
        }
      ],
      "via": "Restaurang Glada Laxen, tel. +358 45 7555 5304",
      "telefon": "+3584575555304",
      "operatorUrl": "https://www.gladalaxen.com/kontakta-oss/",
      "operator": "Glada Laxen",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://www.gladalaxen.com/kontakta-oss/",
      "kontrollerad": "2026-12-29"
    },
    // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
    {
      "linje": "Ålandstrafikens Norra linjen, Hummelvik–Torsholma",
      "krav": "vissa",
      "rubrik": "Vissa turer måste bokas i förväg",
      "galler": "Färjans stopp på Enklinge (anmärkning 1), och måndagens tur mitt på dagen från Hummelvik till Kumlinge och eftermiddagsturen tillbaka, båda med M/S Knipan (anmärkning B). Övriga turer till Kumlinge är inte märkta för bokning.",
      "senast": [
        {
          "kod": "1",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
          "text": "Angörs mot bokning till Ålandstrafiken senast 1 h före avg. i starthamn."
        },
        {
          "kod": "B, 1 januari till 8 juni och 17 augusti till 31 december",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
          "text": "Trafikerar alla veckor, men jämna veckor som bränsletur som bokas senast ons kl. 12:00 hos Ålandstrafiken. Max 25 passagerare medtas på bränsletur."
        },
        {
          "kod": "B, 9 juni till 16 augusti",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
          "text": "Bränsletur som bokas senast fre kl. 12:00 hos Ålandstrafiken. Max 25 passagerare medtas på bränsletur."
        }
      ],
      "via": "Ålandstrafiken, tel. +358 (0)18 25 600",
      "telefon": "+3581825600",
      "tabell": {
        "namn": "Norra linjens turlista 2027",
        "url": "https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf"
      },
      "operatorUrl": "https://www.alandstrafiken.ax/farjetrafik/farjornas-turlistor",
      "operator": "Ålandstrafiken",
      "giltigFran": "2027-01-01",
      "giltigTill": "2027-12-31",
      "kalla": "https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "brando": [
    // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
    {
      "linje": "Ålandstrafikens Norra linjen, Hummelvik–Torsholma",
      "krav": "vissa",
      "rubrik": "Vissa turer måste bokas i förväg",
      "galler": "Måndagens tur mitt på dagen från Hummelvik till Torsholma, med M/S Knipan (anmärkning B). Övriga turer mellan Hummelvik och Torsholma är inte märkta för bokning.",
      "senast": [
        {
          "kod": "B, 1 januari till 8 juni och 17 augusti till 31 december",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
          "text": "Trafikerar alla veckor, men jämna veckor som bränsletur som bokas senast ons kl. 12:00 hos Ålandstrafiken. Max 25 passagerare medtas på bränsletur."
        },
        {
          "kod": "B, 9 juni till 16 augusti",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
          "text": "Bränsletur som bokas senast fre kl. 12:00 hos Ålandstrafiken. Max 25 passagerare medtas på bränsletur."
        }
      ],
      "via": "Ålandstrafiken, tel. +358 (0)18 25 600",
      "telefon": "+3581825600",
      "tabell": {
        "namn": "Norra linjens turlista 2027",
        "url": "https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf"
      },
      "operatorUrl": "https://www.alandstrafiken.ax/farjetrafik/farjornas-turlistor",
      "operator": "Ålandstrafiken",
      "giltigFran": "2027-01-01",
      "giltigTill": "2027-12-31",
      "kalla": "https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf",
      "kontrollerad": "2026-12-29"
    },
    // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-osnas.pdf (läst 2026-12-29)
    {
      "linje": "Ålandstrafikens Norra linjen, Osnäs–Åva (M/S Ådan)",
      "krav": "vissa",
      "rubrik": "Vissa turer måste bokas i förväg",
      "galler": "Bara de extra turerna fem fredagar i juni och juli (anmärkning C). Alla ordinarie turer mellan Osnäs och Åva går utan bokning.",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-osnas.pdf (läst 2026-12-29)
          "text": "Körs endast vid bränsletransport fre 18/6, 2/7, 9/7, 16/7, 23/7 som bokats hos Ålandstrafiken senast torsdag kl. 12:00, men avg. kl. 09:55 är ingen bränsletransport."
        }
      ],
      "via": "Ålandstrafiken, tel. +358 (0)18 25 600",
      "telefon": "+3581825600",
      "tabell": {
        "namn": "turlistan för Osnäs–Åva 2027",
        "url": "https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-osnas.pdf"
      },
      "operatorUrl": "https://www.alandstrafiken.ax/farjetrafik/farjornas-turlistor",
      "operator": "Ålandstrafiken",
      "giltigFran": "2027-01-01",
      "giltigTill": "2027-12-31",
      "kalla": "https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-osnas.pdf",
      "kontrollerad": "2026-12-29"
    },
    // KÄLLA: https://www.brando.ax/kollektivtrafiken-i-brando/ (läst 2026-12-29). Turlistan har ingen giltighetstid för 2027. giltigTill är dagen för nästa kontroll.
    {
      "linje": "Brändö kommuns kollektivtrafik på land",
      "krav": "alla",
      "rubrik": "Kommunens taxiturer måste bokas i förväg",
      "galler": "Taxiturerna mellan byarna och färjorna i Åva och Torsholma, enligt kommunens turlista.",
      "senast": [
        {
          "kod": "Förbokas",
          // KÄLLA: https://www.brando.ax/kollektivtrafiken-i-brando/ (läst 2026-12-29)
          "text": "Bokningen av kollektivtrafik görs dagen innan per telefon +358 (0)40 754 0655."
        }
      ],
      "via": "Brändö trafik, tel. +358 (0)40 754 0655",
      "telefon": "+358407540655",
      "operatorUrl": "https://www.brando.ax/kollektivtrafiken-i-brando/",
      "operator": "Brändö kommun",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://www.brando.ax/kollektivtrafiken-i-brando/",
      "kontrollerad": "2026-12-29"
    },
  ],
  "foglo": [
    // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-foglo.pdf (läst 2026-12-29)
    {
      "linje": "Ålandstrafiken Föglölinjen (M/S Skarven)",
      "krav": "vissa",
      "galler": "Januari till maj och september till december: den sista turen från Degerby alla dagar och från Svinö alla dagar utom fredag (1), den första turen på lördagar och söndagar från båda hamnarna (2) samt en morgontur från Svinö och en eftermiddagstur från Degerby på torsdagar, som är bränsleturer (B). Juni till augusti: lördagens två första turer och söndagens första från Degerby, och den första turen på lördagar och söndagar från Svinö (2). Vid helger gäller avvikelserna i turlistan.",
      "senast": [
        {
          "kod": "1",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-foglo.pdf (läst 2026-12-29)
          "text": "Trafikeras mot beställning till färjan senast kl. 21:30."
        },
        {
          "kod": "2",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-foglo.pdf (läst 2026-12-29)
          "text": "Mot beställning till färjan dagen före senast kl. 21:30."
        },
        {
          "kod": "B",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-foglo.pdf (läst 2026-12-29)
          "text": "Bränsletur tors kl. 08:20/17:30, endast mot bokning senast mån kl. 12:00 hos Ålandstrafiken. Begränsad kapacitet."
        }
      ],
      "via": "M/S Skarven, tel: +358 401 733 600. Bränsleturer (B) hos Ålandstrafiken, tel: +358 18 25 600",
      "tabell": {
        "namn": "turlistan för Föglölinjen 2027",
        "url": "https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-foglo.pdf"
      },
      "operatorUrl": "https://www.alandstrafiken.ax/farjetrafik/farjornas-turlistor",
      "operator": "Ålandstrafiken",
      "giltigFran": "2027-01-01",
      "giltigTill": "2027-12-31",
      "kalla": "https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-foglo.pdf",
      "kontrollerad": "2026-12-29"
    },
    // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf (läst 2026-12-29)
    {
      "linje": "Ålandstrafiken Södra linjen, Överö på Föglö",
      "krav": "alla",
      "rubrik": "Färjan från Överö måste beställas",
      "galler": "Alla turer från Överö. Från Långnäs till Överö beställer du inte, utan ställer dig i kön i hamnen, enligt Föglö kommun.",
      "senast": [
        {
          "kod": "1",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf (läst 2026-12-29)
          "text": "Överö angöres mot beställning till färjan senast 45 min före ankomst till Överö. Överö–Långnäs kan inte bokas."
        }
      ],
      "via": "Färjan som kör turen: M/S Gudingen +358 407 693 687, M/S Skiftet +358 400 350 265 eller M/S Viggen +358 400 330 455",
      "tabell": {
        "namn": "turlistan för Södra linjen 2027",
        "url": "https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf"
      },
      "operatorUrl": "https://www.alandstrafiken.ax/farjetrafik/farjornas-turlistor",
      "operator": "Ålandstrafiken",
      "giltigFran": "2027-01-01",
      "giltigTill": "2027-12-31",
      "kalla": "https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "groto": [
    // KÄLLA: https://tidtabeller.vasttrafik.se/6296__0__LINE__20261213__20271211__953e0209-564e-4a60-a224-a20920d47007__2,0__2827796.html (läst 2026-12-29)
    {
      "linje": "Västtrafik linje 296",
      "krav": "vissa",
      "galler": "Den sista kvällsturen från Öckerö och de två sista turerna från Grötö, alla dagar. På lördagar och söndagar också nattturen och de tre tidigaste morgonturerna, i båda riktningarna. Reglerna gäller även om du stiger på i Framnäs (anmärkning C).",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://tidtabeller.vasttrafik.se/6296__0__LINE__20261213__20271211__953e0209-564e-4a60-a224-a20920d47007__2,0__2827796.html (läst 2026-12-29)
          "text": "Turen måste förbeställas senast 30 min före avresa. Burö tel: 0706-012604, Polstjernan tel: 0706-012605."
        }
      ],
      "via": "Tel: 0706-012604 (färjan Burö) eller 0706-012605 (färjan Polstjernan)",
      "telefon": "+46706012604",
      "tabell": {
        "namn": "tidtabellen för linje 296",
        "url": "https://tidtabeller.vasttrafik.se/6296__0__LINE__20261213__20271211__953e0209-564e-4a60-a224-a20920d47007__2,0__2827796.html"
      },
      "operatorUrl": "https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014629600000/",
      "operator": "Västtrafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-12-11",
      "kalla": "https://tidtabeller.vasttrafik.se/6296__0__LINE__20261213__20271211__953e0209-564e-4a60-a224-a20920d47007__2,0__2827796.html",
      "kontrollerad": "2026-12-29"
    },
  ],
  "jurmo": [
    // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-jurmo.pdf (läst 2026-12-29)
    {
      "linje": "Ålandstrafikens linje Åva–Jurmo (M/S Doppingen)",
      "krav": "alla",
      "rubrik": "Alla turer måste bokas i förväg",
      "galler": "Alla turer åt båda hållen, alla dagar året runt. De flesta är märkta 1. De tidigaste morgonturerna och de senaste kvällsturerna är märkta 2.",
      "senast": [
        {
          "kod": "1",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-jurmo.pdf (läst 2026-12-29)
          "text": "Mot bokning senast 1 h före avgång till Ålandstrafiken."
        },
        {
          "kod": "2",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-jurmo.pdf (läst 2026-12-29)
          "text": "Mot bokning till Ålandstrafiken senast kl. 20:00."
        }
      ],
      "via": "Ålandstrafiken, tel. +358 (0)18 25 600",
      "telefon": "+3581825600",
      "tabell": {
        "namn": "Åva–Jurmolinjens turlista 2027",
        "url": "https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-jurmo.pdf"
      },
      "operatorUrl": "https://www.alandstrafiken.ax/farjetrafik/farjornas-turlistor",
      "operator": "Ålandstrafiken",
      "giltigFran": "2027-01-01",
      "giltigTill": "2027-12-31",
      "kalla": "https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-jurmo.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "kokar": [
    // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf (läst 2026-12-29)
    {
      "linje": "Ålandstrafiken Södra linjen",
      "krav": "vissa",
      "galler": "Tisdagens första tur från Långnäs och sista tur från Kökar, när de är bränsleturer (B): udda veckor januari till april och 4 oktober till 31 december, varje vecka 1 maj till 8 juni och 17 augusti till 3 oktober. Dessutom fredagens sista tur från Galtby till Kökar 1 maj till 8 juni och 17 augusti till 3 oktober (3). Från 9 juni till 16 augusti är ingen tur till eller från Kökar märkt för beställning.",
      "senast": [
        {
          "kod": "B januari till april och oktober till december",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf (läst 2026-12-29)
          "text": "Trafikerar alla veckor, men udda veckor som bränsletur som bokas senast tors kl. 12:00 hos Ålandstrafiken."
        },
        {
          "kod": "B maj till början av juni och mitten av augusti till början av oktober",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf (läst 2026-12-29)
          "text": "Bränsletur bokas senast mån kl. 12:00 hos Ålandstrafiken."
        },
        {
          "kod": "3",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf (läst 2026-12-29)
          "text": "Angöres mot bokning till Ålandstrafiken senast 1 h före avg. i starthamn."
        }
      ],
      "via": "Ålandstrafiken, tel: +358 18 25 600",
      "tabell": {
        "namn": "turlistan för Södra linjen 2027",
        "url": "https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf"
      },
      "operatorUrl": "https://www.alandstrafiken.ax/farjetrafik/farjornas-turlistor",
      "operator": "Ålandstrafiken",
      "giltigFran": "2027-01-01",
      "giltigTill": "2027-12-31",
      "kalla": "https://www.alandstrafiken.ax/sites/default/files/2026-12/18.12.2026-sodra.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "kumlinge": [
    // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
    {
      "linje": "Ålandstrafikens Norra linjen, Hummelvik–Torsholma",
      "krav": "vissa",
      "rubrik": "Vissa turer måste bokas i förväg",
      "galler": "Måndagens tur mitt på dagen från Hummelvik till Kumlinge och måndagens eftermiddagstur tillbaka, båda med M/S Knipan (anmärkning B). Övriga turer till Kumlinge är inte märkta för bokning.",
      "senast": [
        {
          "kod": "B, 1 januari till 8 juni och 17 augusti till 31 december",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
          "text": "Trafikerar alla veckor, men jämna veckor som bränsletur som bokas senast ons kl. 12:00 hos Ålandstrafiken. Max 25 passagerare medtas på bränsletur."
        },
        {
          "kod": "B, 9 juni till 16 augusti",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
          "text": "Bränsletur som bokas senast fre kl. 12:00 hos Ålandstrafiken. Max 25 passagerare medtas på bränsletur."
        }
      ],
      "via": "Ålandstrafiken, tel. +358 (0)18 25 600",
      "telefon": "+3581825600",
      "tabell": {
        "namn": "Norra linjens turlista 2027",
        "url": "https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf"
      },
      "operatorUrl": "https://www.alandstrafiken.ax/farjetrafik/farjornas-turlistor",
      "operator": "Ålandstrafiken",
      "giltigFran": "2027-01-01",
      "giltigTill": "2027-12-31",
      "kalla": "https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf",
      "kontrollerad": "2026-12-29"
    },
    // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-brku.pdf (läst 2026-12-29)
    {
      "linje": "Ålandstrafikens Brändö–Kumlingelinjen (M/S Bogoy)",
      "krav": "alla",
      "rubrik": "Alla turer måste bokas i förväg",
      "galler": "Alla turer mellan Torsholma, Lappo och Kumlinge (anmärkning 2). Linjen går till Kumlinge bara från 1 januari till 8 juni och från 17 augusti till 31 december, på måndagar, onsdagar, fredagar och söndagar.",
      "senast": [
        {
          "kod": "2",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-brku.pdf (läst 2026-12-29)
          "text": "Trafikeras mot bokning till Ålandstrafiken senast 2 h före avgång i starthamn."
        }
      ],
      "via": "Ålandstrafiken, tel. +358 (0)18 25 600",
      "telefon": "+3581825600",
      "tabell": {
        "namn": "Brändö–Kumlingelinjens turlista 2027",
        "url": "https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-brku.pdf"
      },
      "operatorUrl": "https://www.alandstrafiken.ax/farjetrafik/farjornas-turlistor",
      "operator": "Ålandstrafiken",
      "giltigFran": "2027-01-01",
      "giltigTill": "2027-12-31",
      "kalla": "https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-brku.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "lappo": [
    // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
    {
      "linje": "Ålandstrafikens Norra linjen, Hummelvik–Torsholma",
      "krav": "vissa",
      "rubrik": "Vissa turer måste bokas i förväg",
      "galler": "Flera turer lägger till på Lappo bara om någon har bokat (anmärkning 1), bland dem de tidiga morgonturerna från Hummelvik och de sena kvällsturerna åt båda hållen. För måndagens tur mitt på dagen med M/S Knipan gäller anmärkning B. Turer utan märkning lägger alltid till.",
      "senast": [
        {
          "kod": "1",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
          "text": "Angörs mot bokning till Ålandstrafiken senast 1 h före avg. i starthamn."
        },
        {
          "kod": "B, 1 januari till 8 juni och 17 augusti till 31 december",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
          "text": "Trafikerar alla veckor, men jämna veckor som bränsletur som bokas senast ons kl. 12:00 hos Ålandstrafiken. Max 25 passagerare medtas på bränsletur."
        },
        {
          "kod": "B, 9 juni till 16 augusti",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf (läst 2026-12-29)
          "text": "Bränsletur som bokas senast fre kl. 12:00 hos Ålandstrafiken. Max 25 passagerare medtas på bränsletur."
        }
      ],
      "via": "Ålandstrafiken, tel. +358 (0)18 25 600",
      "telefon": "+3581825600",
      "tabell": {
        "namn": "Norra linjens turlista 2027",
        "url": "https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf"
      },
      "operatorUrl": "https://www.alandstrafiken.ax/farjetrafik/farjornas-turlistor",
      "operator": "Ålandstrafiken",
      "giltigFran": "2027-01-01",
      "giltigTill": "2027-12-31",
      "kalla": "https://www.alandstrafiken.ax/sites/default/files/2026-12/17.12.2026-huto.pdf",
      "kontrollerad": "2026-12-29"
    },
    // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-brku.pdf (läst 2026-12-29)
    {
      "linje": "Ålandstrafikens Brändö–Kumlingelinjen (M/S Bogoy)",
      "krav": "alla",
      "rubrik": "Alla turer måste bokas i förväg",
      "galler": "Alla turer till och från Lappo. De flesta är märkta 1. Turer som fortsätter till eller kommer från Kumlinge är märkta 2 och går inte från 9 juni till 16 augusti. Måndagens turer märkta B är bränsleturer med plats för högst 25 passagerare.",
      "senast": [
        {
          "kod": "1",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-brku.pdf (läst 2026-12-29)
          "text": "Trafikeras mot bokning till Ålandstrafiken kl. 09:30–18:30."
        },
        {
          "kod": "2",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-brku.pdf (läst 2026-12-29)
          "text": "Trafikeras mot bokning till Ålandstrafiken senast 2 h före avgång i starthamn."
        },
        {
          "kod": "B, 1 januari till 8 juni och 17 augusti till 31 december",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-brku.pdf (läst 2026-12-29)
          "text": "Mån bränsletur mellan Torsholma–Lappo bokas senast ons kl. 12:00 hos Ålandstrafiken."
        },
        {
          "kod": "B, 9 juni till 16 augusti",
          // KÄLLA: https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-brku.pdf (läst 2026-12-29)
          "text": "Mån bränsletur mellan Torsholma–Lappo, bokas senast fre kl. 12:00 hos Ålandstrafiken."
        }
      ],
      "via": "Ålandstrafiken, tel. +358 (0)18 25 600",
      "telefon": "+3581825600",
      "tabell": {
        "namn": "Brändö–Kumlingelinjens turlista 2027",
        "url": "https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-brku.pdf"
      },
      "operatorUrl": "https://www.alandstrafiken.ax/farjetrafik/farjornas-turlistor",
      "operator": "Ålandstrafiken",
      "giltigFran": "2027-01-01",
      "giltigTill": "2027-12-31",
      "kalla": "https://www.alandstrafiken.ax/sites/default/files/2026-12/11.12.2026-brku.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "rodhamn": [
    // KÄLLA: https://fiskelyckan.ax/turer-till-rodhamn/ (läst 2026-12-29). Regeln hör inte till någon tabell med giltighetstid. giltigTill är dagen för nästa kontroll.
    {
      "linje": "Fiskelyckans båttur från Mariehamn",
      "krav": "alla",
      "rubrik": "Båtturen måste bokas i förväg",
      "galler": "Alla turer med Fiskelyckan mellan Mariehamn och Rödhamn. Turerna går under sommarhalvåret.",
      "senast": [
        {
          "kod": "Förbokas",
          // KÄLLA: https://fiskelyckan.ax/turer-till-rodhamn/ (läst 2026-12-29)
          "text": "Turen till Rödhamn är cirka 3 timmar lång eller enligt önskemål. Förbokas, se priser längst ned."
        }
      ],
      "via": "Fiskelyckan, tel: +358 45 73 420 538",
      "telefon": "+3584573420538",
      "operatorUrl": "https://fiskelyckan.ax/turer-till-rodhamn/",
      "operator": "Fiskelyckan",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://fiskelyckan.ax/turer-till-rodhamn/",
      "kontrollerad": "2026-12-29"
    },
  ],
  "skaton": [
    // KÄLLA: https://www.iphone.fskab.se/XT/Nartrafik/261213_270613/Nartrafik_844_261213_270613.pdf (läst 2026-12-29)
    {
      "linje": "X-trafiks Närtrafik linje 844",
      "krav": "vissa",
      "galler": "Alla turer med Närtrafik mellan Söderhamn och området Utvik Norra, måndag till fredag (anmärkning F). Den vanliga bussen, linje 62 till Utvik, har ingen anmärkning om beställning.",
      "senast": [
        {
          "kod": "F",
          // KÄLLA: https://www.iphone.fskab.se/XT/Nartrafik/261213_270613/Nartrafik_844_261213_270613.pdf (läst 2026-12-29)
          "text": "Närtrafik körs med taxi och måste förbeställas senast två timmar före avgång på tel. 0771-49 79 39."
        }
      ],
      "via": "Tel: 0771-49 79 39",
      "telefon": "+46771497939",
      "tabell": {
        "namn": "tidtabellen för linje 844",
        "url": "https://www.iphone.fskab.se/XT/Nartrafik/261213_270613/Nartrafik_844_261213_270613.pdf"
      },
      "operatorUrl": "https://xtrafik.se/flextrafik-nartrafik",
      "operator": "X-trafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-06-13",
      "kalla": "https://www.iphone.fskab.se/XT/Nartrafik/261213_270613/Nartrafik_844_261213_270613.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "sydkoster": [
    // KÄLLA: https://tidtabeller.vasttrafik.se/4899__0__LINE__20261213__20270515__469013e1-096e-4d5f-b42f-2844747584ee__0,0__2831489.html (läst 2026-12-29)
    {
      "linje": "Västtrafik linje 899 (Kosterbåtarna)",
      "krav": "vissa",
      "galler": "Lördagens sista tur från Strömstad norra hamnen till Kilesand, Ekenäs och Långegärde, och lördagens sista tur från Långegärde till Strömstad (anmärkning G).",
      "senast": [
        {
          "kod": "G",
          // KÄLLA: https://tidtabeller.vasttrafik.se/4899__0__LINE__20261213__20270515__469013e1-096e-4d5f-b42f-2844747584ee__0,0__2831489.html (läst 2026-12-29)
          "text": "Turen måste förbeställas på tel: 0526-141 41, senast 1 timme före avgång."
        }
      ],
      "via": "Tel: 0526-141 41",
      "telefon": "+4652614141",
      "tabell": {
        "namn": "tidtabellen för linje 899",
        "url": "https://tidtabeller.vasttrafik.se/4899__0__LINE__20261213__20270515__469013e1-096e-4d5f-b42f-2844747584ee__0,0__2831489.html"
      },
      "operatorUrl": "https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014489900000/",
      "operator": "Västtrafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-05-15",
      "kalla": "https://tidtabeller.vasttrafik.se/4899__0__LINE__20261213__20270515__469013e1-096e-4d5f-b42f-2844747584ee__0,0__2831489.html",
      "kontrollerad": "2026-12-29"
    },
  ],
  "skafto": [
    // KÄLLA: https://tidtabeller.vasttrafik.se/4847__0__LINE__20261213__20271211__44e04bac-4d0d-4adb-9cfa-d94edeb2c650__1,0__2827813.html (läst 2026-12-29)
    {
      "linje": "Västtrafik linje 847",
      "krav": "vissa",
      "galler": "Kvällens sista färjor från Lysekil Ångbåtsbryggan till Östersidan och Fiskebäckskil och tillbaka: de tre sista måndag till lördag och de två sista på söndagar (anmärkning G).",
      "senast": [
        {
          "kod": "G",
          // KÄLLA: https://tidtabeller.vasttrafik.se/4847__0__LINE__20261213__20271211__44e04bac-4d0d-4adb-9cfa-d94edeb2c650__1,0__2827813.html (läst 2026-12-29)
          "text": "Turen måste förbeställas på tel: 0706-775861, senast 30 minuter före avgång. Helst via SMS."
        }
      ],
      "via": "Tel: 0706-775861, helst via SMS",
      "telefon": "+46706775861",
      "tabell": {
        "namn": "tidtabellen för linje 847",
        "url": "https://tidtabeller.vasttrafik.se/4847__0__LINE__20261213__20271211__44e04bac-4d0d-4adb-9cfa-d94edeb2c650__1,0__2827813.html"
      },
      "operatorUrl": "https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014484700000/",
      "operator": "Västtrafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-12-11",
      "kalla": "https://tidtabeller.vasttrafik.se/4847__0__LINE__20261213__20271211__44e04bac-4d0d-4adb-9cfa-d94edeb2c650__1,0__2827813.html",
      "kontrollerad": "2026-12-29",
      "utom": [
        {
          "fran": "2027-06-14",
          "till": "2027-08-15"
        }
      ]
    },
    // KÄLLA: https://tidtabeller.vasttrafik.se/4845__0__LINE__20261213__20270613__7d5e0f32-03b9-49de-918c-9d4d2f04d933__1,0__2827300.html (läst 2026-12-29)
    {
      "linje": "Västtrafik linje 845",
      "krav": "vissa",
      "galler": "Den sista bussen måndag till fredag och på söndagar, från Grundsund via Fiskebäckskil till Östersidans färjeläge (anmärkning E) och från Östersidans färjeläge via Fiskebäckskil till Grundsund (anmärkning M).",
      "senast": [
        {
          "kod": "E",
          // KÄLLA: https://tidtabeller.vasttrafik.se/4845__0__LINE__20261213__20270613__7d5e0f32-03b9-49de-918c-9d4d2f04d933__1,0__2827300.html (läst 2026-12-29)
          "text": "Turen måste förbeställas på tel: 0771-919090 senast 1 tim före avresa."
        },
        {
          "kod": "M",
          // KÄLLA: https://tidtabeller.vasttrafik.se/4845__0__LINE__20261213__20270613__7d5e0f32-03b9-49de-918c-9d4d2f04d933__1,0__2827300.html (läst 2026-12-29)
          "text": "Turen måste förbeställas på tel: 0771-919090 senast 1 tim före avresa."
        }
      ],
      "via": "Tel: 0771-919090",
      "telefon": "+46771919090",
      "tabell": {
        "namn": "tidtabellen för linje 845",
        "url": "https://tidtabeller.vasttrafik.se/4845__0__LINE__20261213__20270613__7d5e0f32-03b9-49de-918c-9d4d2f04d933__1,0__2827300.html"
      },
      "operatorUrl": "https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014484500000/",
      "operator": "Västtrafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-06-13",
      "kalla": "https://tidtabeller.vasttrafik.se/4845__0__LINE__20261213__20270613__7d5e0f32-03b9-49de-918c-9d4d2f04d933__1,0__2827300.html",
      "kontrollerad": "2026-12-29"
    },
  ],
  "hasselo-vastervik": [
    // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_granso_fr17aug2026-13juni-2027.pdf (läst 2026-12-29)
    {
      "linje": "Kalmar länstrafiks båt Gränsö kanal–Hasselö Sand (Solidö Skärgårdstaxi)",
      "krav": "alla",
      "rubrik": "Länstrafikens båt måste alltid bokas i förväg",
      "galler": "Alla turer i båda riktningarna, måndag till fredag samt söndagar och helgdagar (anmärkning C). Om isen gör att svävare måste köra ställs fredagens sista tur och söndagens och helgdagens turer in (anmärkning K).",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_granso_fr17aug2026-13juni-2027.pdf (läst 2026-12-29)
          "text": "OBS! resa måste bokas måndag-fredag mellan 9.00-16.00 på 0490-91019 senast vardag före avresa. Tiderna i tabellen är cirkatider och kan komma att justeras vid bokning"
        }
      ],
      "via": "Tel: 0490-91019",
      "telefon": "+4649091019",
      "tabell": {
        "namn": "tidtabellen till och från Gränsö kanal",
        "url": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_granso_fr17aug2026-13juni-2027.pdf"
      },
      "operatorUrl": "https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/",
      "operator": "Kalmar länstrafik",
      "giltigFran": "2026-08-17",
      "giltigTill": "2027-06-13",
      "kalla": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_granso_fr17aug2026-13juni-2027.pdf",
      "kontrollerad": "2026-12-29"
    },
    // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_hasselo_granso_fr17aug-2026-13juni-2027.pdf (läst 2026-12-29)
    {
      "linje": "Kalmar länstrafiks båt Hasselö Sand–Gränsö kanal på skoldagar (Molanders Båttransporter)",
      "krav": "alla",
      "rubrik": "Länstrafikens båt måste alltid bokas i förväg",
      "galler": "Alla turer i båda riktningarna (anmärkning C). Båten går bara på skoldagar, enligt datumen i tabellen.",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_hasselo_granso_fr17aug-2026-13juni-2027.pdf (läst 2026-12-29)
          "text": "OBS! resa måste bokas månd-fred (skoldagar) mellan 06.30-16.00 på tel. 070-671 39 14 senast vardag före avresa. Tiderna i tabellen är cirkatider och kan komma att justeras vid bokning"
        }
      ],
      "via": "Tel: 070-671 39 14, även sms",
      "telefon": "+46706713914",
      "tabell": {
        "namn": "tidtabellen Hasselö–Gränsö kanal",
        "url": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_hasselo_granso_fr17aug-2026-13juni-2027.pdf"
      },
      "operatorUrl": "https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/",
      "operator": "Kalmar länstrafik",
      "giltigFran": "2026-08-17",
      "giltigTill": "2027-06-13",
      "kalla": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_hasselo_granso_fr17aug-2026-13juni-2027.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "alnon": [
    // KÄLLA: https://www.iphone.fskab.se/dt/Stadstrafik/261213_270613/Stadstrafik_Sundsvallskommun(SVALL)_74_261213_270613.pdf (läst 2026-12-29)
    {
      "linje": "Din Tur linje 74",
      "krav": "vissa",
      "galler": "Dagens sista tur från Vi via Alnö kyrkogård och Stornäset, alla dagar (anmärkning R).",
      "senast": [
        {
          "kod": "R",
          // KÄLLA: https://www.iphone.fskab.se/dt/Stadstrafik/261213_270613/Stadstrafik_Sundsvallskommun(SVALL)_74_261213_270613.pdf (läst 2026-12-29)
          "text": "Turen måste förbeställas på tel: 060-41111 senast 1 tim innan turen startar."
        }
      ],
      "via": "Tel: 060-41111",
      "telefon": "+466041111",
      "tabell": {
        "namn": "tidtabellen för linje 74",
        "url": "https://www.iphone.fskab.se/dt/Stadstrafik/261213_270613/Stadstrafik_Sundsvallskommun(SVALL)_74_261213_270613.pdf"
      },
      "operatorUrl": "https://www.dintur.se/navigation/tidtabeller/",
      "operator": "Din Tur",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-06-13",
      "kalla": "https://www.iphone.fskab.se/dt/Stadstrafik/261213_270613/Stadstrafik_Sundsvallskommun(SVALL)_74_261213_270613.pdf",
      "kontrollerad": "2026-12-29"
    },
    // KÄLLA: https://www.iphone.fskab.se/dt/Stadstrafik/261213_270613/Stadstrafik_Sundsvallskommun(SVALL)_75_261213_270613.pdf (läst 2026-12-29)
    {
      "linje": "Din Tur linje 75",
      "krav": "vissa",
      "galler": "Kvällsturerna från Vi via Raholmen och Spikarna: de två sista måndag till lördag och den sista på söndagar (anmärkning R).",
      "senast": [
        {
          "kod": "R",
          // KÄLLA: https://www.iphone.fskab.se/dt/Stadstrafik/261213_270613/Stadstrafik_Sundsvallskommun(SVALL)_75_261213_270613.pdf (läst 2026-12-29)
          "text": "Turen måste förbeställas på tel: 060-41111 senast 1 tim innan turen startar."
        }
      ],
      "via": "Tel: 060-41111",
      "telefon": "+466041111",
      "tabell": {
        "namn": "tidtabellen för linje 75",
        "url": "https://www.iphone.fskab.se/dt/Stadstrafik/261213_270613/Stadstrafik_Sundsvallskommun(SVALL)_75_261213_270613.pdf"
      },
      "operatorUrl": "https://www.dintur.se/navigation/tidtabeller/",
      "operator": "Din Tur",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-06-13",
      "kalla": "https://www.iphone.fskab.se/dt/Stadstrafik/261213_270613/Stadstrafik_Sundsvallskommun(SVALL)_75_261213_270613.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "alo-misterhult": [
    // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_klintemala_fr17aug-2026-15aug-2027pdf.pdf (läst 2026-12-29)
    // KÄLLA: https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/ — "Båten går på helgfri måndag, onsdag och fredag.", "Bokning av resa ska ske senast vardagen före resdag till alla företag.", "Via telefon 070-444 57 08. Telefontider tisdag, torsdag och lördag kl. 15:00 -18:00.", "Trafiken körs av Lindhaga varv AB." (läst 2026-12-29)
    {
      "linje": "Kalmar länstrafiks båt Klintemåla–Älö (Lindhaga varv)",
      "krav": "alla",
      "rubrik": "Länstrafikens båt måste alltid bokas i förväg",
      "galler": "Alla turer i båda riktningarna (anmärkning C). Från Klintemåla går båten på helgfria måndagar, onsdagar och fredagar, från Älö bara på måndagar och fredagar. Måndagens och fredagens turer går också den 25 mars och den 24 juni 2027.",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_klintemala_fr17aug-2026-15aug-2027pdf.pdf (läst 2026-12-29)
          "text": "OBS! resa måste bokas mellan 15.00-18.00 på 070-444 57 08 endast dagen före avresa. Tiderna i tabellen är cirkatider och kan komma att justeras vid bokning"
        }
      ],
      "via": "Tel: 070-444 57 08. Länstrafikens webbplats anger telefontid tisdag, torsdag och lördag. Ska du åka på en måndag, ring redan på lördagen",
      "telefon": "+46704445708",
      "tabell": {
        "namn": "tidtabellen till och från Klintemåla",
        "url": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_klintemala_fr17aug-2026-15aug-2027pdf.pdf"
      },
      "operatorUrl": "https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/",
      "operator": "Kalmar länstrafik",
      "giltigFran": "2026-08-17",
      "giltigTill": "2027-08-15",
      "kalla": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_klintemala_fr17aug-2026-15aug-2027pdf.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "alo": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w22.pdf (läst 2026-12-29)
    {
      "linje": "Waxholmsbolaget linje 22",
      "krav": "vissa",
      "galler": "Alla turer från Ålö på onsdagar och fredagar (B). Turerna till Ålö, och turerna från Ålö på lördagar och söndagar, är inte märkta för beställning vid Ålö.",
      "senast": [
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w22.pdf (läst 2026-12-29)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 22",
        "url": "https://kund.printhuset-sthlm.se/wa/w22.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w22.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "bjorko-vastervik": [
    // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_skorven_fr17aug-2026-13juni-2027.pdf (läst 2026-12-29)
    // KÄLLA: https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/ — "Bokning av resa ska ske senast vardagen före resdag till alla företag." (läst 2026-12-29)
    {
      "linje": "Kalmar länstrafiks båt Skorven–Björkö på skoldagar (Molanders Båttransporter)",
      "krav": "alla",
      "rubrik": "Länstrafikens båt måste alltid bokas i förväg",
      "galler": "Alla turer i båda riktningarna (anmärkning C). Båten går bara på skoldagar, enligt datumen i tabellen.",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_skorven_fr17aug-2026-13juni-2027.pdf (läst 2026-12-29)
          "text": "OBS! resa måste bokas på telefon 070-671 39 14. Telefontid måndag-fredag (skoldagar) mellan kl. 06.30-16.00. Tiderna i tabellen är cirkatider och kan komma att justeras vid bokning."
        }
      ],
      "via": "Tel: 070-671 39 14, även sms, senast vardagen före resan",
      "telefon": "+46706713914",
      "tabell": {
        "namn": "tidtabellen till och från Skorven",
        "url": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_skorven_fr17aug-2026-13juni-2027.pdf"
      },
      "operatorUrl": "https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/",
      "operator": "Kalmar länstrafik",
      "giltigFran": "2026-08-17",
      "giltigTill": "2027-06-13",
      "kalla": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_skorven_fr17aug-2026-13juni-2027.pdf",
      "kontrollerad": "2026-12-29"
    },
    // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_granso_fr17aug2026-13juni-2027.pdf (läst 2026-12-29)
    {
      "linje": "Kalmar länstrafiks båt Gränsö kanal–Björkö (Solidö Skärgårdstaxi)",
      "krav": "alla",
      "rubrik": "Länstrafikens båt måste alltid bokas i förväg",
      "galler": "Alla turer i båda riktningarna, måndag till fredag samt söndagar och helgdagar (anmärkning C). Om isen gör att svävare måste köra ställs fredagens sista tur och söndagens och helgdagens turer in (anmärkning K).",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_granso_fr17aug2026-13juni-2027.pdf (läst 2026-12-29)
          "text": "OBS! resa måste bokas måndag-fredag mellan 9.00-16.00 på 0490-91019 senast vardag före avresa. Tiderna i tabellen är cirkatider och kan komma att justeras vid bokning"
        }
      ],
      "via": "Tel: 0490-91019",
      "telefon": "+4649091019",
      "tabell": {
        "namn": "tidtabellen till och från Gränsö kanal",
        "url": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_granso_fr17aug2026-13juni-2027.pdf"
      },
      "operatorUrl": "https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/",
      "operator": "Kalmar länstrafik",
      "giltigFran": "2026-08-17",
      "giltigTill": "2027-06-13",
      "kalla": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_granso_fr17aug2026-13juni-2027.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "boko-gryt": [
    // KÄLLA: https://www.ostgotatrafiken.se/download/18.1ed171de1a12f87018c1b96/1792069972292/linje775-011126-130627.pdf (läst 2026-12-29)
    {
      "linje": "Östgötatrafiken linje 775",
      "krav": "alla",
      "galler": "Alla resor med linje 775 mellan Fyrudden, Breviksnäs och Bokö, i båda riktningarna.",
      "senast": [
        {
          "kod": "Viktig information",
          // KÄLLA: https://www.ostgotatrafiken.se/download/18.1ed171de1a12f87018c1b96/1792069972292/linje775-011126-130627.pdf (läst 2026-12-29)
          "text": "Alla resor måste förbeställas på telefon 0771-71 10 20 senast klockan 18:00 dagen före avresa."
        }
      ],
      "via": "Telefon 0771-71 10 20",
      "telefon": "+46771711020",
      "tabell": {
        "namn": "tidtabellen för linje 775",
        "url": "https://www.ostgotatrafiken.se/download/18.1ed171de1a12f87018c1b96/1792069972292/linje775-011126-130627.pdf"
      },
      "operatorUrl": "https://www.ostgotatrafiken.se/res-med-oss/bestallningstrafik/skargardstrafik/resa-med-skargardstrafik",
      "operator": "Östgötatrafiken",
      "giltigFran": "2026-11-01",
      "giltigTill": "2027-06-13",
      "kalla": "https://www.ostgotatrafiken.se/download/18.1ed171de1a12f87018c1b96/1792069972292/linje775-011126-130627.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "elba": [
    // KÄLLA: https://www.otrafiken.se/ (läst 2026-12-29). Regeln står på operatörens sida och hör inte till en gällande tabell (turlistan för 2026 slutade 27 september). giltigTill är dagen för nästa kontroll.
    {
      "linje": "Rederi Mälarstaden, ötrafiken",
      "krav": "vissa",
      "rubrik": "M/S Havsörnen måste förbokas",
      "galler": "M/S Havsörnens helgturer till Östra Holmen på våren och hösten, även hemresan. Elbafärjan på sommaren kräver ingen plats bokad dagen före, men biljetten köps före ombordstigning.",
      "senast": [
        {
          "kod": "F",
          // KÄLLA: https://www.otrafiken.se/ (läst 2026-12-29)
          "text": "Du kan förhandsboka Din avgång dygnet runt, dock senast 16.00 dagen före aktuell avgång."
        }
      ],
      "via": "På otrafiken.se, där du först registrerar dig som kund. Rederiets telefon: 021-13 51 71",
      "telefon": "+4621135171",
      "operatorUrl": "https://www.otrafiken.se/",
      "operator": "Rederi Mälarstaden",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://www.otrafiken.se/",
      "kontrollerad": "2026-12-29"
    },
  ],
  "enskar": [
    // KÄLLA: https://www.visitsoderhamn.se/sv/ensk%C3%A4r (läst 2026-12-29). Regeln hör inte till någon tabell med giltighetstid. giltigTill är dagen för nästa kontroll.
    {
      "linje": "Söderhamns kommuns taxibåt från Stenö",
      "krav": "alla",
      "rubrik": "Taxibåten bokas i förväg",
      "galler": "Taxibåten mellan Stenö gästhamn och Enskär onsdagar, fredagar och söndagar under säsongen. Andra dagar bokar du egen transport hos kommunens skärgårdsenhet.",
      "senast": [
        {
          "kod": "Taxibåt",
          // KÄLLA: https://www.visitsoderhamn.se/sv/ensk%C3%A4r (läst 2026-12-29)
          "text": "Båttaxi bokas i samband med stugbokningen."
        }
      ],
      "via": "Bokning av boende och båt: Stenö Havsbad och Camping, 0270-751 50",
      "telefon": "+4627075150",
      "operatorUrl": "https://www.visitsoderhamn.se/sv/ensk%C3%A4r",
      "operator": "Söderhamns kommun",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://www.visitsoderhamn.se/sv/ensk%C3%A4r",
      "kontrollerad": "2026-12-29"
    },
  ],
  "hamburgo": [
    // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/hamburgsundsleden/ och https://www.trafikverket.se/contentassets/f168297b0bbb4b3ca4cce8f800fd9f06/tidtabell-hamburgsundsleden.png (läst 2026-12-29). Turlistan gäller från 1 september 2024 utan slutdatum. giltigTill är dagen för nästa kontroll.
    {
      "linje": "Hamburgsundsleden",
      "krav": "vissa",
      "rubrik": "Kvälls- och nattturerna måste kallas",
      "galler": "Alla turer från kväll till tidig morgon, alla dagar (A), och på helger och helgdagar även morgonturerna (B). Kalla också på färjan om du ska åka en av de första turerna på förmiddagen på en vardag.",
      "senast": [
        {
          "kod": "Kallelsetur",
          // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/hamburgsundsleden/ (läst 2026-12-29)
          "text": "Du kan även kalla på färjan direkt i appen."
        }
      ],
      "via": "I appen Trafikinfo Färjerederiet",
      "operatorUrl": "https://www.trafikverket.se/resa-och-trafik/farjetrafik/hamburgsundsleden/",
      "operator": "Trafikverket",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://www.trafikverket.se/resa-och-trafik/farjetrafik/hamburgsundsleden/",
      "kontrollerad": "2026-12-29"
    },
  ],
  "handelop": [
    // KÄLLA: https://kalmarlanstrafik.se/globalassets/tidtabeller/tidtabell-nartrafik/vastervik-kommun/handelop.pdf — "Gäller från 11 augusti 2025 tillsvidare" (läst 2026-12-29). Tabellen har inget slutdatum. giltigTill är dagen för nästa kontroll.
    // KÄLLA: https://kalmarlanstrafik.se/trafiken/nartrafik/ — "Alla resor bokas över telefon via Kalmar länstrafiks kundtjänst 010-35 75 000.", "Resor med Närtrafik måste förbokas annars kommer inte turen att köras." (läst 2026-12-29)
    {
      "linje": "Kalmar länstrafik, Närtrafik Händelöp",
      "krav": "alla",
      "galler": "Alla turer mellan Västervik och Händelöp, i båda riktningarna, måndag till lördag. Alla turer är märkta A. Anmärkning 2 gäller vardagens första tur från Västervik, anmärkning * vardagens sista tur från Västervik och anmärkning 1 lördagens turer.",
      "senast": [
        {
          "kod": "A",
          // KÄLLA: https://kalmarlanstrafik.se/globalassets/tidtabeller/tidtabell-nartrafik/vastervik-kommun/handelop.pdf (läst 2026-12-29)
          "text": "Ring och beställ din resa senast två timmar innan du ska åka under våra öppettider: Måndag-fredag 07.00-18.00, Lördag, Sön- och helgdag 08.00-17.00."
        },
        {
          "kod": "2",
          // KÄLLA: https://kalmarlanstrafik.se/globalassets/tidtabeller/tidtabell-nartrafik/vastervik-kommun/handelop.pdf (läst 2026-12-29)
          "text": "resan måste beställas dagen innan avresa"
        },
        {
          "kod": "*",
          // KÄLLA: https://kalmarlanstrafik.se/globalassets/tidtabeller/tidtabell-nartrafik/vastervik-kommun/handelop.pdf (läst 2026-12-29)
          "text": "resan måste beställas under ordinarie öppettider: Måndag-fredag 07.00-18.00, Lördag, Sön- och helgdag 08.00-17.00"
        },
        {
          "kod": "1",
          // KÄLLA: https://kalmarlanstrafik.se/globalassets/tidtabeller/tidtabell-nartrafik/vastervik-kommun/handelop.pdf (läst 2026-12-29)
          "text": "resa på helgen måste bokas senast kl. 18.00 sista helgfria vardagen innan"
        }
      ],
      "via": "Kalmar länstrafiks kundtjänst, tel: 010-35 75 000 (menyval 2)",
      "telefon": "+46103575000",
      "tabell": {
        "namn": "tidtabellen för Närtrafik Händelöp",
        "url": "https://kalmarlanstrafik.se/globalassets/tidtabeller/tidtabell-nartrafik/vastervik-kommun/handelop.pdf"
      },
      "operatorUrl": "https://kalmarlanstrafik.se/trafiken/nartrafik/",
      "operator": "Kalmar länstrafik",
      "giltigFran": "2025-08-11",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://kalmarlanstrafik.se/globalassets/tidtabeller/tidtabell-nartrafik/vastervik-kommun/handelop.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "haron": [
    // KÄLLA: https://tidtabeller.vasttrafik.se/6362__0__LINE__20261213__20271211__cbc7644f-2b9e-4759-a174-da0774ce74d1__0,0__2829179.html (läst 2026-12-29)
    {
      "linje": "Västtrafik linje 362",
      "krav": "vissa",
      "galler": "Vardagarnas första tur i varje riktning (anmärkning D) och den sista turen på fredagar, lördagar och söndagar i varje riktning (anmärkning C).",
      "senast": [
        {
          "kod": "D",
          // KÄLLA: https://tidtabeller.vasttrafik.se/6362__0__LINE__20261213__20271211__cbc7644f-2b9e-4759-a174-da0774ce74d1__0,0__2829179.html (läst 2026-12-29)
          "text": "Turen måste förbeställas på tel: 0304-601243 senast kl 17:00 1 dag före avresa"
        },
        {
          "kod": "C",
          // KÄLLA: https://tidtabeller.vasttrafik.se/6362__0__LINE__20261213__20271211__cbc7644f-2b9e-4759-a174-da0774ce74d1__0,0__2829179.html (läst 2026-12-29)
          "text": "Turen måste förbeställas på tel: 0304-601243 senast kl 17:00"
        }
      ],
      "via": "Tel: 0304-601243",
      "telefon": "+46304601243",
      "tabell": {
        "namn": "tidtabellen för linje 362",
        "url": "https://tidtabeller.vasttrafik.se/6362__0__LINE__20261213__20271211__cbc7644f-2b9e-4759-a174-da0774ce74d1__0,0__2829179.html"
      },
      "operatorUrl": "https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014636200000/",
      "operator": "Västtrafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-12-11",
      "kalla": "https://tidtabeller.vasttrafik.se/6362__0__LINE__20261213__20271211__cbc7644f-2b9e-4759-a174-da0774ce74d1__0,0__2829179.html",
      "kontrollerad": "2026-12-29",
      "utom": [
        {
          "fran": "2027-06-14",
          "till": "2027-08-15"
        }
      ]
    },
  ],
  "ido-vastervik": [
    // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_hornsudde_fr17aug2026-13juni-2027.pdf (läst 2026-12-29)
    // KÄLLA: https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/ — "Båten går på helgfri måndag, onsdag och fredag.", "Via telefon 070-444 57 08. Telefontider tisdag, torsdag och lördag kl. 15:00 -18:00.", "Trafiken körs av Lindhaga varv AB." (läst 2026-12-29)
    {
      "linje": "Kalmar länstrafiks båt Horns udde–Idö (Lindhaga varv)",
      "krav": "alla",
      "rubrik": "Länstrafikens båt måste alltid bokas i förväg",
      "galler": "Alla turer i båda riktningarna (anmärkning C). Båten går på helgfria måndagar och fredagar samt den 25 mars 2027.",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_hornsudde_fr17aug2026-13juni-2027.pdf (läst 2026-12-29)
          "text": "OBS! resa måste bokas mellan 15.00-18.00 på 070-444 57 08 endast dagen före avresa. Tiderna i tabellen är cirkatider och kan komma att justeras vid bokning"
        }
      ],
      "via": "Tel: 070-444 57 08. Länstrafikens webbplats anger telefontid tisdag, torsdag och lördag. Ska du åka på en måndag, ring redan på lördagen",
      "telefon": "+46704445708",
      "tabell": {
        "namn": "tidtabellen till och från Horns udde",
        "url": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_hornsudde_fr17aug2026-13juni-2027.pdf"
      },
      "operatorUrl": "https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/",
      "operator": "Kalmar länstrafik",
      "giltigFran": "2026-08-17",
      "giltigTill": "2027-06-13",
      "kalla": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_hornsudde_fr17aug2026-13juni-2027.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "klacksorarna": [
    // KÄLLA: https://www.visitsoderhamn.se/sv/klacks%C3%B6rarna (läst 2026-12-29). Regeln hör inte till någon tabell med giltighetstid. giltigTill är dagen för nästa kontroll.
    {
      "linje": "Taxibåten från Skärså (Rederi Olsvik)",
      "krav": "alla",
      "rubrik": "Taxibåten bokas i förväg",
      "galler": "Taxibåten mellan Skärså gästhamn och Klacksörarna onsdagar, fredagar och söndagar under säsongen. Andra dagar bokar du egen transport hos Rederi Olsvik.",
      "senast": [
        {
          "kod": "Taxibåt",
          // KÄLLA: https://www.visitsoderhamn.se/sv/klacks%C3%B6rarna (läst 2026-12-29)
          "text": "Båttaxi bokas i samband med stugbokningen."
        }
      ],
      "via": "Bokning av boende och båt: Stenö Havsbad och Camping, 0270-751 50",
      "telefon": "+4627075150",
      "operatorUrl": "https://www.visitsoderhamn.se/sv/klacks%C3%B6rarna",
      "operator": "Söderhamns kommun",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://www.visitsoderhamn.se/sv/klacks%C3%B6rarna",
      "kontrollerad": "2026-12-29"
    },
  ],
  "ladna": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-29)
    {
      "linje": "Waxholmsbolaget linje 13",
      "krav": "vissa",
      "galler": "Från Stockholm och Boda (13A) stannar båten vid Lådna och Karlshem bara efter beställning (b). På turerna från Boda under isfri period (13C) gäller detsamma för morgonturerna måndag–fredag och kvällsturen måndag–torsdag (b), och onsdagens sista tur ska beställas i sin helhet (B). Mot Boda under isfri period (13D) ska den tidigaste morgonturen måndag–fredag (C) och onsdagens sista tur (B) beställas. Övriga turer från Lådna är inte märkta för beställning.",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-29)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-29)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-29)
          "text": "senast kl. 19.00 dag före resdag."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 13",
        "url": "https://kund.printhuset-sthlm.se/wa/w13.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w13.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "langoren": [
    // KÄLLA: https://www.blekingetrafiken.se/reseinformation/skargardstrafik/karlskrona-skargard/ (läst 2026-12-29)
    {
      "linje": "Blekingetrafikens båt Yttre Park–Stenshamn",
      "krav": "alla",
      "galler": "Alla turer mellan Yttre Park och Långören, alla dagar i veckan (anmärkning a). Samma sak gäller på julafton och nyårsafton.",
      "senast": [
        {
          "kod": "a",
          // KÄLLA: https://www.blekingetrafiken.se/reseinformation/skargardstrafik/karlskrona-skargard/ (läst 2026-12-29)
          "text": "Turen körs endast efter förbeställning, ring senast två timmar före båtens avgång på telefonnummer 070-878 33 38."
        }
      ],
      "via": "Tel: 070-878 33 38",
      "telefon": "+46708783338",
      "tabell": {
        "namn": "tidtabellen Yttre Park–Stenshamn",
        "url": "https://www.blekingetrafiken.se/reseinformation/skargardstrafik/karlskrona-skargard/"
      },
      "operatorUrl": "https://www.blekingetrafiken.se/reseinformation/skargardstrafik/karlskrona-skargard/",
      "operator": "Blekingetrafiken",
      "giltigFran": "2026-10-01",
      "giltigTill": "2027-04-30",
      "kalla": "https://www.blekingetrafiken.se/reseinformation/skargardstrafik/karlskrona-skargard/",
      "kontrollerad": "2026-12-29"
    },
  ],
  "nordkoster": [
    // KÄLLA: https://tidtabeller.vasttrafik.se/4899__0__LINE__20261213__20270515__469013e1-096e-4d5f-b42f-2844747584ee__0,0__2831489.html (läst 2026-12-29)
    {
      "linje": "Västtrafik linje 899 (Kosterbåtarna)",
      "krav": "vissa",
      "galler": "Lördagens sista tur från Strömstad norra hamnen till Nordkoster Västra bryggan (anmärkning G). Anmärkningen gäller också lördagens sista tur till Strömstad, som går från Långegärde på Sydkoster och inte stannar vid Nordkoster.",
      "senast": [
        {
          "kod": "G",
          // KÄLLA: https://tidtabeller.vasttrafik.se/4899__0__LINE__20261213__20270515__469013e1-096e-4d5f-b42f-2844747584ee__0,0__2831489.html (läst 2026-12-29)
          "text": "Turen måste förbeställas på tel: 0526-141 41, senast 1 timme före avgång."
        }
      ],
      "via": "Tel: 0526-141 41",
      "telefon": "+4652614141",
      "tabell": {
        "namn": "tidtabellen för linje 899",
        "url": "https://tidtabeller.vasttrafik.se/4899__0__LINE__20261213__20270515__469013e1-096e-4d5f-b42f-2844747584ee__0,0__2831489.html"
      },
      "operatorUrl": "https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014489900000/",
      "operator": "Västtrafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-05-15",
      "kalla": "https://tidtabeller.vasttrafik.se/4899__0__LINE__20261213__20270515__469013e1-096e-4d5f-b42f-2844747584ee__0,0__2831489.html",
      "kontrollerad": "2026-12-29"
    },
  ],
  "oro-misterhult": [
    // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_ostra-skalo_aldersback_fr17aug-2026--15aug-2027.pdf (läst 2026-12-29)
    // KÄLLA: https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/ — "Båten går på helgfri måndag, onsdag och fredag.", "Via telefon 070-444 57 08. Telefontider tisdag, torsdag och lördag kl. 15:00 -18:00.", "Trafiken körs av Lindhaga varv AB." (läst 2026-12-29)
    {
      "linje": "Kalmar länstrafiks båt Östra Skälö–Örö (Lindhaga varv)",
      "krav": "alla",
      "rubrik": "Länstrafikens båt måste alltid bokas i förväg",
      "galler": "Alla turer i båda riktningarna (anmärkning C). Båten går på helgfria måndagar, onsdagar och fredagar samt den 25 mars och 24 juni 2027.",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_ostra-skalo_aldersback_fr17aug-2026--15aug-2027.pdf (läst 2026-12-29)
          "text": "OBS! resa måste bokas mellan 15.00-18.00 på 070-444 57 08 endast dagen före avresa. Tiderna i tabellen är cirkatider och kan komma att justeras vid bokning"
        }
      ],
      "via": "Tel: 070-444 57 08. Länstrafikens webbplats anger telefontid tisdag, torsdag och lördag. Ska du åka på en måndag, ring redan på lördagen",
      "telefon": "+46704445708",
      "tabell": {
        "namn": "tidtabellen till och från Östra Skälö och Åldersbäck",
        "url": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_ostra-skalo_aldersback_fr17aug-2026--15aug-2027.pdf"
      },
      "operatorUrl": "https://kalmarlanstrafik.se/trafiken/bat/skargardstrafik/",
      "operator": "Kalmar länstrafik",
      "giltigFran": "2026-08-17",
      "giltigTill": "2027-08-15",
      "kalla": "https://kalmarlanstrafik.se/globalassets/skargardstrafik/till_fran_ostra-skalo_aldersback_fr17aug-2026--15aug-2027.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "rano": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w22.pdf (läst 2026-12-29)
    {
      "linje": "Waxholmsbolaget linje 22",
      "krav": "vissa",
      "galler": "Från Nynäshamn stannar båten vid Rånö bara efter beställning (b), och från Ålö ska onsdags- och fredagsturerna beställas i sin helhet (B). Från Rånö mot Nynäshamn ska onsdags- och fredagsturerna beställas (B). På lördagar och söndagar behöver resan från Rånö mot Nynäshamn inte beställas.",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w22.pdf (läst 2026-12-29)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w22.pdf (läst 2026-12-29)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 22",
        "url": "https://kund.printhuset-sthlm.se/wa/w22.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w22.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "ravsten": [
    // KÄLLA: https://www.upplandsstiftelsen.se/ravstens-stugby/passbaten/ (läst 2026-12-29)
    {
      "linje": "Rävstens stugbys passbåt",
      "krav": "alla",
      "rubrik": "Passbåten måste alltid bokas i förväg",
      "galler": "Alla turer mellan Äspskärs brygga och Rävsten. Från oktober till april kör båten bara enligt överenskommelse och i dagsljus.",
      "senast": [
        {
          "kod": "alla turer",
          // KÄLLA: https://www.upplandsstiftelsen.se/ravstens-stugby/passbaten/ (läst 2026-12-29)
          "text": "För att vara säker på att passbåten kommer och att det finns plats ska du ALLTID förboka båtturen."
        }
      ],
      "via": "på stugbyns webbplats, och från oktober till april på tel. 0763-360 188 eller info@ravsten.se",
      "telefon": "+46763360188",
      "operatorUrl": "https://www.upplandsstiftelsen.se/ravstens-stugby/passbaten/",
      "operator": "Rävstens stugby",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://www.upplandsstiftelsen.se/ravstens-stugby/passbaten/",
      "kontrollerad": "2026-12-29"
    },
    // KÄLLA: https://www.ul.se/globalassets/tidtabeller/nya/Regionbuss/261213_270613/Regionbuss_853_261213_270613.pdf (läst 2026-12-29)
    {
      "linje": "UL:s buss 853",
      "krav": "vissa",
      "galler": "Turerna märkta U mellan Öregrund och Äspskärs brygga, som körs med taxibil, bokas i mån av plats och har ett begränsat antal platser. Övriga turer körs bara skoldagar. Bussen går bara helgfria vardagar.",
      "senast": [
        {
          "kod": "U",
          // KÄLLA: https://www.ul.se/globalassets/tidtabeller/nya/Regionbuss/261213_270613/Regionbuss_853_261213_270613.pdf (läst 2026-12-29)
          "text": "senast 3 tim. före avresa."
        }
      ],
      "via": "på tel. 018-617 57 02",
      "telefon": "+46186175702",
      "tabell": {
        "namn": "tabell 853",
        "url": "https://www.ul.se/globalassets/tidtabeller/nya/Regionbuss/261213_270613/Regionbuss_853_261213_270613.pdf"
      },
      "operatorUrl": "https://www.ul.se/",
      "operator": "UL",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-06-13",
      "kalla": "https://www.ul.se/globalassets/tidtabeller/nya/Regionbuss/261213_270613/Regionbuss_853_261213_270613.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "ridon": [
    // KÄLLA: https://www.otrafiken.se/ (läst 2026-12-29). Regeln står på operatörens sida och hör inte till en gällande tabell (turlistan för 2026 slutade 27 september). giltigTill är dagen för nästa kontroll.
    {
      "linje": "Rederi Mälarstaden, ötrafiken",
      "krav": "alla",
      "rubrik": "Alla turer måste förbokas",
      "galler": "Alla ordinarie turer till och från Ridön, även hemresan. Båten går bara under säsongen, se årets turlista.",
      "senast": [
        {
          "kod": "F",
          // KÄLLA: https://www.otrafiken.se/ (läst 2026-12-29)
          "text": "Du kan förhandsboka Din avgång dygnet runt, dock senast 16.00 dagen före aktuell avgång."
        }
      ],
      "via": "På otrafiken.se, där du först registrerar dig som kund. Rederiets telefon: 021-13 51 71",
      "telefon": "+4621135171",
      "operatorUrl": "https://www.otrafiken.se/",
      "operator": "Rederi Mälarstaden",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://www.otrafiken.se/",
      "kontrollerad": "2026-12-29"
    },
  ],
  "ronnskar-soderhamn": [
    // KÄLLA: https://www.visitsoderhamn.se/sv/ronnskar (läst 2026-12-29). Regeln hör inte till någon tabell med giltighetstid. giltigTill är dagen för nästa kontroll.
    {
      "linje": "Söderhamns kommuns taxibåt från Stenö",
      "krav": "alla",
      "rubrik": "Taxibåten bokas i förväg",
      "galler": "Taxibåten mellan Stenö gästhamn och Rönnskär onsdagar, fredagar och söndagar under säsongen. Andra dagar bokar du egen transport hos kommunens skärgårdsenhet.",
      "senast": [
        {
          "kod": "Taxibåt",
          // KÄLLA: https://www.visitsoderhamn.se/sv/ronnskar (läst 2026-12-29)
          "text": "Båttaxi bokas i samband med stugbokningen."
        }
      ],
      "via": "Bokning av boende och båt: Stenö Havsbad och Camping, 0270-751 50",
      "telefon": "+4627075150",
      "operatorUrl": "https://www.visitsoderhamn.se/sv/ronnskar",
      "operator": "Söderhamns kommun",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://www.visitsoderhamn.se/sv/ronnskar",
      "kontrollerad": "2026-12-29"
    },
  ],
  "stavsudda": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w14.pdf (läst 2026-12-29)
    {
      "linje": "Waxholmsbolaget linje 14",
      "krav": "vissa",
      "galler": "Alla turer till Norra Stavsudda ska beställas (b, B, C). Mot Sollenkroka ska alla turer beställas måndag–fredag (b, B), utom eftermiddagsturen måndag–torsdag i tabell 14B. På lördagar och söndagar behöver bara morgonturen beställas (b).",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w14.pdf (läst 2026-12-29)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w14.pdf (läst 2026-12-29)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w14.pdf (läst 2026-12-29)
          "text": "senast kl. 19.00 dag före resdag."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 14",
        "url": "https://kund.printhuset-sthlm.se/wa/w14.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w14.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "stora-fjaderagg": [
    // KÄLLA: https://www.norrakvarken.se/stora-fjaderagg/ (läst 2026-12-29)
    {
      "linje": "Båten Fabella från Holmön (Norra Kvarken)",
      "krav": "alla",
      "rubrik": "Båten till ön måste bokas i förväg",
      "galler": "Alla turer mellan Holmön och Stora Fjäderägg. Vandrarhemmets gäster bokar båten som tillval när de bokar boendet hos STF. Dagsbesökare bokar direkt hos Norra Kvarken.",
      "senast": [
        {
          "kod": "Dagstur",
          // KÄLLA: https://www.norrakvarken.se/stora-fjaderagg/ (läst 2026-12-29)
          "text": "Bokning sker via telefon eller SMS till 079-341 12 18."
        }
      ],
      "via": "Telefon eller sms 079-341 12 18",
      "telefon": "+46793411218",
      "operatorUrl": "https://www.norrakvarken.se/stora-fjaderagg/",
      "operator": "Norra Kvarken",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://www.norrakvarken.se/stora-fjaderagg/",
      "kontrollerad": "2026-12-29"
    },
    // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/ (läst 2026-12-29)
    {
      "linje": "Holmöleden",
      "krav": "vissa",
      "rubrik": "Vissa färjeturer till Holmön måste kallas",
      "galler": "Turer märkta K1, K2 eller K3 i Trafikverkets tidtabell mellan Norrfjärden och Holmön.",
      "senast": [
        {
          "kod": "K1",
          // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/ (läst 2026-12-29)
          "text": "så kallar du turen i appen dagen innan mellan kl 15.00–19.30."
        },
        {
          "kod": "K2",
          // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/ (läst 2026-12-29)
          "text": "kallar du turen i appen samma dag, från kl. 08.00 fram till 60 minuter innan avgång från Norrfjärden."
        },
        {
          "kod": "K3",
          // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/ (läst 2026-12-29)
          "text": "kallar du turen i appen senast 120 minuter innan avgång från Holmön."
        }
      ],
      "via": "I appen Trafikinfo Färjerederiet eller på telefon 0771-65 65 65",
      "telefon": "+46771656565",
      "operatorUrl": "https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/",
      "operator": "Trafikverket",
      "giltigFran": "2026-12-29",
      "giltigTill": "2027-03-29",
      "utanTabell": true,
      "kalla": "https://www.trafikverket.se/resa-och-trafik/farjetrafik/holmoleden/",
      "kontrollerad": "2026-12-29"
    },
  ],
  "stora-kalholmen": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-29)
    {
      "linje": "Waxholmsbolaget linje 10",
      "krav": "vissa",
      "galler": "Under isfri period (tabell 10A och 10B) stannar båten vid Stora Kalholmen bara efter beställning (b) på fredagar och lördagar från Åsättra och på lördagar och söndagar mot Åsättra. Söndagens tur från Åsättra är inte märkt för beställning. Under isperiod angörs bryggan inte.",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-29)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 10",
        "url": "https://kund.printhuset-sthlm.se/wa/w10.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w10.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "tjocko": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf (läst 2026-12-29)
    {
      "linje": "Waxholmsbolaget linje 31",
      "krav": "vissa",
      "galler": "Från Räfsnäs: kvällsturen på onsdagar, och vid is även den sista turen på fredagar, lördagar och söndagar (B). Från Tjockö: den första turen måndag till fredag (C) och alla turer från lunchtid måndag till fredag (B, b), alla turer på lördagar (B, C) och den första turen på söndagar (C, vid is B).",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf (läst 2026-12-29)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf (läst 2026-12-29)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf (läst 2026-12-29)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 31",
        "url": "https://kund.printhuset-sthlm.se/wa/w31.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w31.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "varmdo": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-29)
    {
      "linje": "Waxholmsbolaget linje 13",
      "krav": "vissa",
      "galler": "Söndagens förmiddagstur från Stockholm stannar vid Lillsved bara efter beställning (b). Övriga turer till Lillsved och Boda brygga från Stockholm och Vaxholm är inte märkta för beställning.",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-29)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 13",
        "url": "https://kund.printhuset-sthlm.se/wa/w13.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w13.pdf",
      "kontrollerad": "2026-12-29"
    },
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w12.pdf (läst 2026-12-29)
    {
      "linje": "Waxholmsbolaget linje 12",
      "krav": "vissa",
      "galler": "Turerna mellan Lillsved och Norra Svartsö på lördagar och söndagar under isfri period 7 januari till 24 mars ska beställas i sin helhet, åt båda hållen (C). Turerna mellan Stockholm och Lillsved är inte märkta för beställning i den här tabellen.",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w12.pdf (läst 2026-12-29)
          "text": "senast kl. 19.00 dag före resdag."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 12",
        "url": "https://kund.printhuset-sthlm.se/wa/w12.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w12.pdf",
      "kontrollerad": "2026-12-29"
    },
  ],
  "arholma": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w30.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 30",
      "krav": "vissa",
      "galler": "Morgonturen måndag–fredag (C) och den sista turen på onsdagar och söndagar (B), åt båda hållen. Det gäller både Simpnäs–Arholma och, vid is, Östersjö–Granö.",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w30.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w30.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 30",
        "url": "https://kund.printhuset-sthlm.se/wa/w30.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w30.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "arno": [
    // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/arnoleden/ (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Arnöleden",
      "krav": "vissa",
      "rubrik": "Färjeturer från Arnö måste alltid beställas",
      "galler": "Alla färjeturer från Arnö.",
      "senast": [
        {
          "kod": "K",
          // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/arnoleden/ (läst 2026-12-14)
          "text": "Kallelsetur - turen kallas tidigast 15 minuter före och senast 5 minuter före avgångstid via app alt på 0771-65 65 65"
        }
      ],
      "via": "Vid färjeläget, på telefon 0771-65 65 65 eller i appen Trafikinfo Färjerederiet",
      "telefon": "+46771656565",
      "operatorUrl": "https://www.trafikverket.se/resa-och-trafik/farjetrafik/arnoleden/",
      "operator": "Trafikverket",
      "giltigFran": "2026-12-14",
      "giltigTill": "2027-03-14",
      "utanTabell": true,
      "kalla": "https://www.trafikverket.se/resa-och-trafik/farjetrafik/arnoleden/",
      "kontrollerad": "2026-12-14"
    },
  ],
  "astol": [
    // KÄLLA: https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Västtrafik linje 361",
      "krav": "vissa",
      "galler": "Nattturen från Rönnängs brygga och de tidigaste morgonturerna, alla dagar (anmärkning C), och den sista kvällsturen, alla dagar (anmärkning D).",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html (läst 2026-12-14)
          "text": "Turen måste förbeställas på tel: 0304-601242 senast kl 22.30 1 dag före avresa"
        },
        {
          "kod": "D",
          // KÄLLA: https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html (läst 2026-12-14)
          "text": "Turen måste förbeställas på tel: 0304-601242 senast kl 22.30"
        }
      ],
      "via": "Tel: 0304-601242",
      "telefon": "+46304601242",
      "tabell": {
        "namn": "tidtabellen för linje 361",
        "url": "https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html"
      },
      "operatorUrl": "https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014636100000/",
      "operator": "Västtrafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-06-13",
      "kalla": "https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html",
      "kontrollerad": "2026-12-14"
    },
  ],
  "dyron": [
    // KÄLLA: https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Västtrafik linje 361",
      "krav": "vissa",
      "galler": "Nattturen från Rönnängs brygga och de tidigaste morgonturerna, alla dagar (anmärkning C), och den sista kvällsturen, alla dagar (anmärkning D).",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html (läst 2026-12-14)
          "text": "Turen måste förbeställas på tel: 0304-601242 senast kl 22.30 1 dag före avresa"
        },
        {
          "kod": "D",
          // KÄLLA: https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html (läst 2026-12-14)
          "text": "Turen måste förbeställas på tel: 0304-601242 senast kl 22.30"
        }
      ],
      "via": "Tel: 0304-601242",
      "telefon": "+46304601242",
      "tabell": {
        "namn": "tidtabellen för linje 361",
        "url": "https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html"
      },
      "operatorUrl": "https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014636100000/",
      "operator": "Västtrafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-06-13",
      "kalla": "https://tidtabeller.vasttrafik.se/6361__0__LINE__20261213__20270613__1b7f2752-b5a3-41bf-bee5-6e91a337b1a3__0,0__2870692.html",
      "kontrollerad": "2026-12-14"
    },
    // KÄLLA: https://tidtabeller.vasttrafik.se/6326__0__LINE__20261213__20270331__182bf520-69ad-496b-82ce-c22c06fcac5c__0,0__2827272.html (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Västtrafik linje 326",
      "krav": "alla",
      "galler": "Alla turer mellan Rökan och Dyrön södra, i båda riktningarna. Vardagarnas första tur i varje riktning har anmärkning D, övriga turer anmärkning C.",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://tidtabeller.vasttrafik.se/6326__0__LINE__20261213__20270331__182bf520-69ad-496b-82ce-c22c06fcac5c__0,0__2827272.html (läst 2026-12-14)
          "text": "Turen måste förbeställas senast tre timmar före avgång på tel 0706-775855, helst via sms."
        },
        {
          "kod": "D",
          // KÄLLA: https://tidtabeller.vasttrafik.se/6326__0__LINE__20261213__20270331__182bf520-69ad-496b-82ce-c22c06fcac5c__0,0__2827272.html (läst 2026-12-14)
          "text": "Turen måste förbeställas senast kl. 19.00, dagen före avresa, på tel 0706-775855, helst via sms."
        }
      ],
      "via": "Tel: 0706-775855, helst via sms",
      "telefon": "+46706775855",
      "tabell": {
        "namn": "tidtabellen för linje 326",
        "url": "https://tidtabeller.vasttrafik.se/6326__0__LINE__20261213__20270331__182bf520-69ad-496b-82ce-c22c06fcac5c__0,0__2827272.html"
      },
      "operatorUrl": "https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014632600000/",
      "operator": "Västtrafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-03-31",
      "kalla": "https://tidtabeller.vasttrafik.se/6326__0__LINE__20261213__20270331__182bf520-69ad-496b-82ce-c22c06fcac5c__0,0__2827272.html",
      "kontrollerad": "2026-12-14"
    },
  ],
  "ekno": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 16",
      "krav": "vissa",
      "galler": "Flera turer från Stavsnäs angör Eknö bara efter beställning, bland dem alla kvällsturer (b). Mot Stavsnäs ska torsdagens sista tur beställas i sin helhet (B).",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 16",
        "url": "https://kund.printhuset-sthlm.se/wa/w16.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w16.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "faro": [
    // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/farosundsleden/ (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Fårösundsleden",
      "krav": "vissa",
      "rubrik": "Kvälls- och nattturerna måste kallas",
      "galler": "Kvälls- och nattturerna från Fårösund, från sen kväll till tidig morgon, och motsvarande turer från Fårö (anmärkning A).",
      "senast": [
        {
          "kod": "A",
          // KÄLLA: https://www.trafikverket.se/resa-och-trafik/farjetrafik/farosundsleden/ (läst 2026-12-14)
          "text": "Kallelsetur - turen kallas tidigast 10 minuter före avgångstid från Fårösund på 0771-65 65 65"
        }
      ],
      "via": "Telefon 0771-65 65 65 eller i appen Trafikinfo Färjerederiet",
      "telefon": "+46771656565",
      "operatorUrl": "https://www.trafikverket.se/resa-och-trafik/farjetrafik/farosundsleden/",
      "operator": "Trafikverket",
      "giltigFran": "2026-12-14",
      "giltigTill": "2027-03-14",
      "utanTabell": true,
      "kalla": "https://www.trafikverket.se/resa-och-trafik/farjetrafik/farosundsleden/",
      "kontrollerad": "2026-12-14"
    },
  ],
  "fejan": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 31",
      "krav": "vissa",
      "galler": "Flera turer till och från Fejan, bland dem de tidiga morgonturerna måndag–fredag åt båda hållen (C, c). Från Fejan ska de flesta turerna beställas (B, b, C).",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "c",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 31",
        "url": "https://kund.printhuset-sthlm.se/wa/w31.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w31.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "finnhamn": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 10",
      "krav": "vissa",
      "galler": "Under isfri period (tabell 10A och 10B) stannar många turer vid Finnhamn bara efter beställning (b), och några turer ska beställas i sin helhet (B, C). Vid lättare is (10C och 10D) ska alla turer beställas (B, C).",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 10",
        "url": "https://kund.printhuset-sthlm.se/wa/w10.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w10.pdf",
      "kontrollerad": "2026-12-14"
    },
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 10 vid kraftig is (svävare)",
      "krav": "alla",
      "galler": "Vid kraftig is gäller tabell 10E och 10F: alla avgångar, också till och från Finnhamn, utförs av svävare och ska beställas hos Svisch Air (K).",
      "senast": [
        {
          "kod": "K",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        }
      ],
      "via": "hos Svisch Air på telefon 08-77 123 77",
      "telefon": "+46877712377",
      "tabell": {
        "namn": "tabell 10",
        "url": "https://kund.printhuset-sthlm.se/wa/w10.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w10.pdf",
      "kontrollerad": "2026-12-14"
    },
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 13",
      "krav": "vissa",
      "galler": "Alla turer från Stockholm och Boda stannar vid Finnhamn bara efter beställning (b). Från Finnhamn ska de tidiga morgonturerna (c) och en tur på tisdagar och torsdagar (B) beställas. På julafton gäller anmärkning A för två turer mot Stockholm.",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "c",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "A",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14)
          "text": "Avgångstiden kan tidigareläggas med upp till 60 minuter. Beställ via kundtjänst 08-600 10 00 senast kl. 11.30, varvid ungefärlig avgångstid anges."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 13",
        "url": "https://kund.printhuset-sthlm.se/wa/w13.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w13.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "gallno": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 11",
      "krav": "vissa",
      "galler": "Flera turer stannar vid Gällnö, Gällnönäs eller Ängsholmen bara efter beställning (b), och några turer ska beställas i sin helhet (B, C). På julafton gäller anmärkning A för två turer mot Stockholm.",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "A",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf (läst 2026-12-14)
          "text": "Avgångstiden kan tidigareläggas med upp till 60 minuter. Beställ via kundtjänst 08-600 10 00 senast kl. 11.30, varvid ungefärlig avgångstid anges."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 11",
        "url": "https://kund.printhuset-sthlm.se/wa/w11.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w11.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "grasko": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 28",
      "krav": "vissa",
      "galler": "Måndag–fredag ska morgonturerna åt båda hållen (C) och några kvällsturer (B) beställas, och fredagens sista tur från Furusund stannar vid Gräskö bara efter beställning (b). På lördagar ska en eftermiddagstur från Furusund (B) och morgonturen från Gräskö (C) beställas, på söndagar morgonturen från Gräskö (C).",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 28",
        "url": "https://kund.printhuset-sthlm.se/wa/w28.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w28.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "graso": [
    // KÄLLA: https://www.ul.se/globalassets/tidtabeller/nya/Regionbuss/261213_270613/Regionbuss_854_261213_270613.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "UL:s buss 854",
      "krav": "vissa",
      "galler": "Turerna märkta U, som körs med taxibil, bokas i mån av plats och har ett begränsat antal platser. Övriga turer körs bara skoldagar.",
      "senast": [
        {
          "kod": "U",
          // KÄLLA: https://www.ul.se/globalassets/tidtabeller/nya/Regionbuss/261213_270613/Regionbuss_854_261213_270613.pdf (läst 2026-12-14)
          "text": "senast 3 tim. före avresa."
        }
      ],
      "via": "på tel. 018-617 57 02",
      "telefon": "+46186175702",
      "tabell": {
        "namn": "tabell 854",
        "url": "https://www.ul.se/globalassets/tidtabeller/nya/Regionbuss/261213_270613/Regionbuss_854_261213_270613.pdf"
      },
      "operatorUrl": "https://www.ul.se/",
      "operator": "UL",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-06-13",
      "kalla": "https://www.ul.se/globalassets/tidtabeller/nya/Regionbuss/261213_270613/Regionbuss_854_261213_270613.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "harstena": [
    // KÄLLA: https://www.ostgotatrafiken.se/download/18.7cd05f241a1632e36852546/1793351407739/linje776-011126-130627b.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Östgötatrafiken linje 776",
      "krav": "alla",
      "galler": "Alla resor med linje 776 mellan Fyrudden och Harstena, i båda riktningarna.",
      "senast": [
        {
          "kod": "Viktig information",
          // KÄLLA: https://www.ostgotatrafiken.se/download/18.7cd05f241a1632e36852546/1793351407739/linje776-011126-130627b.pdf (läst 2026-12-14)
          "text": "Alla resor måste förbeställas på telefon 0771-71 10 20 senast klockan 18:00 dagen före avresa."
        }
      ],
      "via": "Telefon 0771-71 10 20",
      "telefon": "+46771711020",
      "tabell": {
        "namn": "tidtabellen för linje 776",
        "url": "https://www.ostgotatrafiken.se/download/18.7cd05f241a1632e36852546/1793351407739/linje776-011126-130627b.pdf"
      },
      "operatorUrl": "https://www.ostgotatrafiken.se/res-med-oss/bestallningstrafik/skargardstrafik/resa-med-skargardstrafik",
      "operator": "Östgötatrafiken",
      "giltigFran": "2026-11-01",
      "giltigTill": "2027-06-13",
      "kalla": "https://www.ostgotatrafiken.se/download/18.7cd05f241a1632e36852546/1793351407739/linje776-011126-130627b.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "hasselo": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 16",
      "krav": "vissa",
      "galler": "Flera turer från Stavsnäs stannar vid Hasselö bara efter beställning, bland dem alla kvällsturer (b). Mot Stavsnäs ska torsdagens sista tur beställas i sin helhet (B).",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 16",
        "url": "https://kund.printhuset-sthlm.se/wa/w16.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w16.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "husaro": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 10",
      "krav": "vissa",
      "galler": "Under isfri period (tabell 10A och 10B) stannar många turer vid Husarö bara efter beställning (b), och några turer ska beställas i sin helhet (B, C). Vid lättare is (10C och 10D) ska alla turer beställas (B, C).",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 10",
        "url": "https://kund.printhuset-sthlm.se/wa/w10.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w10.pdf",
      "kontrollerad": "2026-12-14"
    },
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 10 vid kraftig is (svävare)",
      "krav": "alla",
      "galler": "Vid kraftig is gäller tabell 10E och 10F: alla avgångar, också till och från Husarö, utförs av svävare och ska beställas hos Svisch Air (K).",
      "senast": [
        {
          "kod": "K",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        }
      ],
      "via": "hos Svisch Air på telefon 08-77 123 77",
      "telefon": "+46877712377",
      "tabell": {
        "namn": "tabell 10",
        "url": "https://kund.printhuset-sthlm.se/wa/w10.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w10.pdf",
      "kontrollerad": "2026-12-14"
    },
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 13",
      "krav": "vissa",
      "galler": "Turerna till Husarö är inte märkta för beställning. Från Husarö ska de tidiga morgonturerna (c) och en tur på tisdagar och torsdagar (B) beställas. På julafton gäller anmärkning A för två turer mot Stockholm.",
      "senast": [
        {
          "kod": "c",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "A",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14)
          "text": "Avgångstiden kan tidigareläggas med upp till 60 minuter. Beställ via kundtjänst 08-600 10 00 senast kl. 11.30, varvid ungefärlig avgångstid anges."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 13",
        "url": "https://kund.printhuset-sthlm.se/wa/w13.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w13.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "ingmarso": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 10",
      "krav": "vissa",
      "galler": "Under isfri period (tabell 10A och 10B) stannar många turer vid Norra Ingmarsö bara efter beställning (b), och några turer ska beställas i sin helhet (B, C). Vid lättare is (10C och 10D) ska alla turer beställas (B, C).",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 10",
        "url": "https://kund.printhuset-sthlm.se/wa/w10.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w10.pdf",
      "kontrollerad": "2026-12-14"
    },
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 10 vid kraftig is (svävare)",
      "krav": "alla",
      "galler": "Vid kraftig is gäller tabell 10E och 10F: alla avgångar, också till och från Norra Ingmarsö, utförs av svävare och ska beställas hos Svisch Air (K).",
      "senast": [
        {
          "kod": "K",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        }
      ],
      "via": "hos Svisch Air på telefon 08-77 123 77",
      "telefon": "+46877712377",
      "tabell": {
        "namn": "tabell 10",
        "url": "https://kund.printhuset-sthlm.se/wa/w10.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w10.pdf",
      "kontrollerad": "2026-12-14"
    },
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 13",
      "krav": "vissa",
      "galler": "På turerna från Stockholm via Vaxholm och Boda (13A) stannar båten vid Södra Ingmarsö och Brottö bara efter beställning (b). Mellan Boda och Södra Ingmarsö under isfri period (13C och 13D) stannar flera turer vid Södra Ingmarsö eller Brottö bara efter beställning (b), och morgonturerna mot Boda (C) och några turer (B) ska beställas i sin helhet. På julafton gäller anmärkning A för två turer mot Stockholm.",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "A",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w13.pdf (läst 2026-12-14)
          "text": "Avgångstiden kan tidigareläggas med upp till 60 minuter. Beställ via kundtjänst 08-600 10 00 senast kl. 11.30, varvid ungefärlig avgångstid anges."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 13",
        "url": "https://kund.printhuset-sthlm.se/wa/w13.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w13.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "kosterhavet": [
    // KÄLLA: https://tidtabeller.vasttrafik.se/4899__0__LINE__20261213__20270515__469013e1-096e-4d5f-b42f-2844747584ee__0,0__2831489.html (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Västtrafik linje 899 (Kosterbåtarna)",
      "krav": "vissa",
      "galler": "Lördagens sista tur från Strömstad norra hamnen till Kosteröarna, och lördagens sista tur från Sydkoster Långegärde till Strömstad (anmärkning G).",
      "senast": [
        {
          "kod": "G",
          // KÄLLA: https://tidtabeller.vasttrafik.se/4899__0__LINE__20261213__20270515__469013e1-096e-4d5f-b42f-2844747584ee__0,0__2831489.html (läst 2026-12-14)
          "text": "Turen måste förbeställas på tel: 0526-141 41, senast 1 timme före avgång."
        }
      ],
      "via": "Tel: 0526-141 41",
      "telefon": "+4652614141",
      "tabell": {
        "namn": "tidtabellen för linje 899",
        "url": "https://tidtabeller.vasttrafik.se/4899__0__LINE__20261213__20270515__469013e1-096e-4d5f-b42f-2844747584ee__0,0__2831489.html"
      },
      "operatorUrl": "https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014489900000/",
      "operator": "Västtrafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-05-15",
      "kalla": "https://tidtabeller.vasttrafik.se/4899__0__LINE__20261213__20270515__469013e1-096e-4d5f-b42f-2844747584ee__0,0__2831489.html",
      "kontrollerad": "2026-12-14"
    },
  ],
  "kymmendo": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w19.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 19",
      "krav": "vissa",
      "galler": "Alla turer från Dalarö till Kymmendö ska beställas: måndagsturerna i sin helhet (C, B), övriga dagar stannar båten vid Kymmendö bara efter beställning (b). Måndagsturerna går bara under isfri period. Mot Dalarö ska turerna på måndagar och tisdagar och fredagens sista tur beställas (C, B, b). Onsdagar och torsdagar går ingen båt.",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w19.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w19.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w19.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 19",
        "url": "https://kund.printhuset-sthlm.se/wa/w19.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w19.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "landsort": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w29.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 29",
      "krav": "vissa",
      "galler": "Från Ankarudden: morgonturen måndag–fredag (C) och en tur på onsdagar, lördagar och söndagar (B). Från Landsort: en tur på onsdagar (B) och en extratur på nyårsafton (B).",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w29.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w29.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 29",
        "url": "https://kund.printhuset-sthlm.se/wa/w29.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w29.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "lido": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 31",
      "krav": "vissa",
      "galler": "Alla turer från Räfsnäs stannar vid Lidö bara efter beställning (b). Från Lidö ska alla turer utom en söndagstur beställas (B, b, C). Lidö angörs bara under isfri period.",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w31.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 31",
        "url": "https://kund.printhuset-sthlm.se/wa/w31.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w31.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "lysekil": [
    // KÄLLA: https://tidtabeller.vasttrafik.se/4847__0__LINE__20261213__20271211__44e04bac-4d0d-4adb-9cfa-d94edeb2c650__1,0__2827813.html (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Västtrafik linje 847",
      "krav": "vissa",
      "galler": "Kvällens sista turer mellan Lysekil Ångbåtsbryggan och Fiskebäckskil: de tre sista måndag till lördag och de två sista på söndagar (anmärkning G). Kvällsturerna som bara går den 24 december (anmärkning C).",
      "senast": [
        {
          "kod": "G",
          // KÄLLA: https://tidtabeller.vasttrafik.se/4847__0__LINE__20261213__20271211__44e04bac-4d0d-4adb-9cfa-d94edeb2c650__1,0__2827813.html (läst 2026-12-14)
          "text": "Turen måste förbeställas på tel: 0706-775861, senast 30 minuter före avgång. Helst via SMS."
        },
        {
          "kod": "C",
          // KÄLLA: https://tidtabeller.vasttrafik.se/4847__0__LINE__20261213__20271211__44e04bac-4d0d-4adb-9cfa-d94edeb2c650__1,0__2827813.html (läst 2026-12-14)
          "text": "Turen måste förbeställas på tel: 0706-775861, senast kl. 18.00, den 23 december. Helst via SMS."
        }
      ],
      "via": "Tel: 0706-775861, helst via SMS",
      "telefon": "+46706775861",
      "tabell": {
        "namn": "tidtabellen för linje 847",
        "url": "https://tidtabeller.vasttrafik.se/4847__0__LINE__20261213__20271211__44e04bac-4d0d-4adb-9cfa-d94edeb2c650__1,0__2827813.html"
      },
      "operatorUrl": "https://www.vasttrafik.se/reseplanering/tidtabeller/linje/9011014484700000/",
      "operator": "Västtrafik",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-12-11",
      "kalla": "https://tidtabeller.vasttrafik.se/4847__0__LINE__20261213__20271211__44e04bac-4d0d-4adb-9cfa-d94edeb2c650__1,0__2827813.html",
      "kontrollerad": "2026-12-14",
      "utom": [
        {
          "fran": "2027-06-14",
          "till": "2027-08-15"
        }
      ]
    },
  ],
  "moja": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w14.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 14",
      "krav": "vissa",
      "galler": "Under isfri period ska alla turer mellan Sollenkroka och bryggorna på Möja i tabell 14C och 14D beställas i sin helhet (B, C). På turerna via Vaxholm och Sollenkroka (14A och 14B) stannar några turer vid Möjaström eller Berg bara efter beställning (b), och en onsdagstur ska beställas i sin helhet (B).",
      "senast": [
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w14.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w14.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w14.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 14",
        "url": "https://kund.printhuset-sthlm.se/wa/w14.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w14.pdf",
      "kontrollerad": "2026-12-14"
    },
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 10",
      "krav": "vissa",
      "galler": "Linje 10 angör Dragedet och Långvik på Möja bara på fredagar, lördagar och söndagar under isfri period. Alla turer mot Åsättra och flera turer från Åsättra stannar där bara efter beställning (b).",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w10.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 10",
        "url": "https://kund.printhuset-sthlm.se/wa/w10.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w10.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "nattaro": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w22.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 22",
      "krav": "alla",
      "galler": "Alla turer till och från Nåttarö. Till Nåttarö stannar båten bara efter beställning (b). Från Nåttarö ska onsdags- och fredagsturerna beställas i sin helhet (B), och på lördagar och söndagar stannar båten bara efter beställning (b). Båten går onsdagar, fredagar, lördagar och söndagar.",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w22.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w22.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 22",
        "url": "https://kund.printhuset-sthlm.se/wa/w22.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w22.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "norrora": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 28",
      "krav": "vissa",
      "galler": "Måndag–fredag ska morgonturerna åt båda hållen (C) och flera turer på eftermiddagen och kvällen (B, C) beställas, och fredagens sista tur från Furusund stannar vid Norröra bara efter beställning (b). Lördag och söndag stannar den första turen från Furusund vid Norröra bara efter beställning (b), och morgonturen från Norröra ska beställas (C).",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 28",
        "url": "https://kund.printhuset-sthlm.se/wa/w28.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w28.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "orno": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w19.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 19",
      "krav": "vissa",
      "galler": "Från Dalarö: på tisdagar, fredagar, lördagar och söndagar stannar båten vid Ornöboda och, utom på tisdagens första tur, vid Söderviken bara efter beställning (b). Måndagsturerna, som bara går under isfri period, ska beställas i sin helhet åt båda hållen (C, B). Mot Dalarö ska också en tisdagstur och en fredagstur beställas i sin helhet (B), och tisdagens sista tur stannar vid Söderviken och Ornöboda bara efter beställning (b).",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w19.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w19.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w19.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 19",
        "url": "https://kund.printhuset-sthlm.se/wa/w19.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w19.pdf",
      "kontrollerad": "2026-12-14"
    },
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w20.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 20",
      "krav": "vissa",
      "galler": "Måndagsturerna, som bara går under isfri period, ska beställas åt båda hållen (C, B). Från Dalarö stannar tisdagens första tur vid Hässelmara och en söndagstur vid Björkösund bara efter beställning (b). Alla turer från Björkösund mot Dalarö ska beställas (b, B, C). Bilfärjans turer (O) är inte märkta för beställning.",
      "senast": [
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w20.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w20.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w20.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 20",
        "url": "https://kund.printhuset-sthlm.se/wa/w20.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w20.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "rodloga": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 28",
      "krav": "vissa",
      "galler": "Fredagsturen åt båda hållen ska beställas i sin helhet (B) och går bara under isfri period. På lördagar och söndagar stannar båten vid Rödlöga på vägen ut utan beställning, men turen tillbaka stannar där bara efter beställning (b).",
      "senast": [
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 28",
        "url": "https://kund.printhuset-sthlm.se/wa/w28.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w28.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "runmaro": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 16",
      "krav": "vissa",
      "galler": "Morgonturen från Stavsnäs måndag–fredag angör Gatan bara efter beställning (b). Torsdagens sista tur från Sandhamn mot Stavsnäs, som angör Långvik, Gatan och Styrsvik, ska beställas i sin helhet (B). Övriga turer till Styrsvik och Långvik är inte märkta för beställning.",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w16.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 16",
        "url": "https://kund.printhuset-sthlm.se/wa/w16.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w16.pdf",
      "kontrollerad": "2026-12-14"
    },
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w17.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 17",
      "krav": "vissa",
      "galler": "En torsdagstur från Stavsnäs stannar vid Styrsvik bara efter beställning (b). Morgonturerna mot Stavsnäs måndag–fredag, där man vid Styrsvik bara kan stiga av, ska beställas dagen före (C).",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w17.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w17.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 17",
        "url": "https://kund.printhuset-sthlm.se/wa/w17.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w17.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "svartloga": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 28",
      "krav": "vissa",
      "galler": "Lördagens tur ut och söndagens tur hem stannar vid Svartlöga bara efter beställning (b), lördagens tur hem och söndagens tur ut likaså men med beställning dagen före (c). På fredagar under isfri period ska båda turerna beställas i sin helhet (B). Under isperiod stannar fredagsturen ut utan beställning, men turen hem bara efter beställning (b).",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "c (söndag ut)",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag. Vid isläggning kan bryggan komma att trafikeras efter Rödlöga."
        },
        {
          "kod": "c (lördag hem)",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag. Vid isläggning kan bryggan komma att trafikeras före Rödlöga och avgångstiden tidigareläggas till kl. 13.10."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w28.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 28",
        "url": "https://kund.printhuset-sthlm.se/wa/w28.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w28.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "tynningo": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w4.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 4",
      "krav": "vissa",
      "galler": "Flera kvällsturer från Strömkajen via Vaxholm stannar vid Norra Tynningö bara efter beställning (b), och flera kvällsturer mot Vaxholm och Stockholm ska beställas i sin helhet (B). Linje 2 till Höganäs är inte märkt för beställning.",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w4.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w4.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 4",
        "url": "https://kund.printhuset-sthlm.se/wa/w4.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w4.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
  "uto": [
    // KÄLLA: https://kund.printhuset-sthlm.se/wa/w21.pdf (läst 2026-12-14; kontrollerad av Kontrollant, faktagranskningen 2026-12-14)
    {
      "linje": "Waxholmsbolaget linje 21",
      "krav": "vissa",
      "galler": "Från Årsta brygga stannar flera turer vid Gruvbryggan, Näsudden eller Spränga bara efter beställning (b), och en torsdagstur ska beställas i sin helhet (B). Från Utö ska morgonturen från Gruvbryggan måndag–fredag (C) och en torsdagstur (B) beställas.",
      "senast": [
        {
          "kod": "b",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w21.pdf (läst 2026-12-14)
          "text": "minst 1 timme innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "B",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w21.pdf (läst 2026-12-14)
          "text": "minst 2 timmar innan avgång från aktuell brygga, dock senast kl. 17.00."
        },
        {
          "kod": "C",
          // KÄLLA: https://kund.printhuset-sthlm.se/wa/w21.pdf (läst 2026-12-14)
          "text": "senast kl. 19.00 dag före resdag."
        }
      ],
      "via": "i SL-appen, på Waxholmsbolagets webb eller via kundtjänst 08-600 10 00",
      "telefon": "+4686001000",
      "tabell": {
        "namn": "tabell 21",
        "url": "https://kund.printhuset-sthlm.se/wa/w21.pdf"
      },
      "operatorUrl": "https://waxholmsbolaget.se/",
      "operator": "Waxholmsbolaget",
      "giltigFran": "2026-12-13",
      "giltigTill": "2027-04-11",
      "kalla": "https://kund.printhuset-sthlm.se/wa/w21.pdf",
      "kontrollerad": "2026-12-14"
    },
  ],
}

/**
 * Öar vars trafiktext nämner beställning men som inte ska ha en ruta, med skälet (t.ex. att det gäller en taxibåt
 * eller att texten säger att ingen beställning behövs). Testet i bestallning.test.ts kräver post eller undantag.
 */
export const BESTALLNING_UNDANTAG: Record<string, string> = {
  "getskar-renskar": "Ingen linje med tidtabell: man tar sig hit med egen båt eller med båttaxi, där varje resa avtalas direkt med företaget. Företaget anger inte Getskärsviken som fast resmål, så det finns ingen tabell eller beställningsregel för ön att visa i rutan.",
  "sparo": "Ingen linje med tidtabell: varken skärgårdsbåtarna till Idö och Hasselö eller Kalmar länstrafiks båt från Horns udde stannar vid Spårö (tabellerna för 2026 och 2027, lästa 2026-12-29). Taxibåten från Idö Skärgårdskrog och den guidade kajakturen bokas direkt hos företagen, som inte anger någon bokningsgräns för Spårö, så det finns ingen regel eller giltighetstid att visa i rutan.",
  "torne-furo": "Turbåten från Cementkajen i Haparanda (Laponia Rederi) krävde ingen förbokning sommaren 2026, eftersom rederiet tog emot resenärer utan bokning i mån av plats. Trafiken gick 1 juli till 2 augusti 2026 och inga turer för 2027 var publicerade 29 december 2026, så det finns ingen gällande tabell eller beställningsregel att visa i rutan.",
  "gran": "Ingen linje med tidtabell: Länsstyrelsen anger att man tar sig hit med egen båt eller med bokad båttransport och hänvisar till Nordanstigs turistbyrå, så det finns inga turer med beställningsregel att visa.",
  "kobba-klintar": "Ingen gällande tabell: de fasta turerna med förbindelsebåten från museifartyget Pommern gick 20 juni till 16 augusti 2026, och ingen turlista för 2027 var publicerad hos föreningen 29 december 2026. Föreningen ställer inget krav på förbokning av de fasta turerna. Ordet gäller turer på andra tider, som beställs direkt hos skepparen när vädret tillåter och saknar beställningsgräns.",
  "silverskar": "Ingen linje med tidtabell: ön hyrs ut till en grupp i taget, och anläggningens egen båt från Skatan i Saltvik hämtar bara gäster som har bokat vistelsen. Det finns inga turer med beställningsregel att visa.",
  "hallo": "Från Kungshamn måste både utresan och hemresan bokas hos skepparen utanför högsommaren, enligt Utpost Hållö (utposthallo.se/transport) och HållöExpressen (halloexpressen.se): Zitabåten på våren, och HållöExpressen i juni före midsommar och från slutet av augusti till slutet av november. I högsommartrafiken, vecka 26 till 34, behövs ingen förbokning. Hållöfärjan från Smögen kör dagligen på sommaren och lördagar i maj, juni och september, och anger inget krav på bokning. Datumen på Utpostens sida saknar årtal och ingen tabell för 2027 var publicerad den 29 december 2026, så det finns ingen giltighetstid att visa i rutan.",
  "baggen": "Ingen linje med tidtabell: enda kollektiva vägen hit är Nordisk Sjötaxis båttaxi från Bondökanalen på sommaren, där varje tur bokas direkt hos företaget (070-646 29 57, nordisk-sjotaxi.se). Turbåten från Piteå gick 2026 till Stenskär, inte hit. Företaget anger ingen bokningsgräns för turer i Piteå skärgård, så det finns ingen regel eller giltighetstid att visa i rutan.",
  "bramon": "Ingen linje med tidtabell: Länsstyrelsen anger att man tar sig hit med egen båt eller själv ordnar båttransport i Lörudden, så det finns inga turer med beställningsregel att visa. Kontaktuppgifter till dem som kör finns på Brämö hamnlags sida.",
  "haradskar": "Ordet gäller taxibåt, som saknar tidtabell och beställningsregel att visa i rutan. Skärgårdskompaniets kvällsturer på torsdagar i juli och augusti kan bokas men kräver ingen förbokning: utan bokning åker man med i mån av plats (skargardskompaniet.se/vanliga-fragor, läst 2026-12-29).",
  "hinderson": "Turbåten M/S Symfoni kräver ingen förbokning, den rekommenderas bara, och turlistan för 2026 slutade gälla 20 september 2026. Ordet gäller taxibåten, som måste bokas i förväg och går i mån av plats utan tidtabell. Kommunens pendelbåt från Hindersöstallarna till de norra öarna kräver platsbokning 48 timmar före avresa, men kommunens sida namnger inte Hindersön och de folkbokförda på öarna går före.",
  "klaveron": "Ingen linje med tidtabell: Länsstyrelsen anger att fast färjeförbindelse saknas. Fiskahummers taxibåt från Marstrand kör på tidsbokning året runt (fiskahummer.nu), och Elin af Marstrands badtur till Utkäften körs bara på beställning per telefon 0708-740500 (elinmarstrand.se). Ingen av dem anger någon bokningsgräns, så det finns ingen regel eller giltighetstid att visa i rutan.",
  "kungsholmen-karlskrona": "Ingen gällande tabell: båten från Fisktorget har uppehåll till sommaren 2027. Den som ska i land måste boka en guidad tur hos Karlskrona Turistcenter, telefon 0455-30 34 90. Turistcentret skriver att tiderna för 2027 inte är fastställda och att bokningen publiceras omkring mars och april.",
  "pite-ronnskar": "Ordet gäller Nordisk Sjötaxis sjötaxi måndag till torsdag, som enligt turlistan måste bokas minst tre dagar i förväg. För den vanliga turbåten från Kinnbäck säljs biljetter på webben, men turlistan ställer inget krav på förbokning. Turlistan gällde 26 juni till 2 augusti 2026, och ingen för 2027 var publicerad 29 december 2026.",
  "sandon-lulea": "Bara den sista turen med M/S Stella Marina på fredagar och lördagar, åt båda hållen, krävde förbokning sommaren 2026 (\"Trafikeras endast vid förbokning senast 20.00 samma dag\"). Den turlistan gällde 20 juni till 9 augusti 2026, och ingen turlista för 2027 var publicerad 29 december 2026, så det finns ingen gällande tabell att visa i rutan. På övriga turer är förbokning en rekommendation. Båttaxin från Klubbviken bokas direkt hos Klubbviken.",
  "siarofortet": "Ingen gällande tabell: Waxholmsbolagets linje 24 finns inte i vintertabellerna 13 december 2026 till 11 april 2027, och ingen tabell för våren eller sommaren 2027 var publicerad 29 december 2026. I sommartabellen 2026 krävde bara söndagskvällens sista tur till Siaröfortet beställning. Ordet beställa i trafiktexten gäller privat båttransport genom pensionatet.",
  "stenskar-pitea": "Resan med M/S Laponia bokas som en kryssning hos Laponia Rederi. Datumen för 2026 (7 juni, 4 juli, 18 juli och 5 augusti) har passerat, och inga datum för 2027 var publicerade 29 december 2026, så det finns ingen gällande tabell att visa i rutan. Nordisk Sjötaxi är en taxibåt som bokas utan tidtabell.",
  "stor-rabben": "Ingen linje med tidtabell: enda kollektiva vägen hit är Nordisk Sjötaxis båttaxi från Bondökanalen på sommaren, där varje tur bokas direkt hos företaget (070-646 29 57, nordisk-sjotaxi.se). Turbåten från Piteå gick 2026 till Stenskär, inte hit. Företaget anger ingen bokningsgräns för turer i Piteå skärgård, så det finns ingen regel eller giltighetstid att visa i rutan.",
  "agon": "Ingen linje med tidtabell: Länsstyrelsen anger att man tar sig hit med egen båt eller beställer en båt från fastlandet, så det finns inga turer med beställningsregel att visa.",
  "djuro-nationalpark": "Taxibåt: det finns ingen reguljär båttrafik till nationalparken, bara aktörer som kör taxibåt.",
  "fjardlang": "Waxholmsbolaget angör inte Fjärdlång 13 december 2026 till 11 april 2027; stangd i transit-stops.ts",
  "karingon": "Ordet gäller Anders Båts båttaxi (andersbat.se/battaxi), där förbeställning bara behövs för att vara säker på en ledig båt. Ingen tidtabellstur till Käringön hade beställningskrav i genomgången 13–14 december 2026.",
  "hallands-vadero": "Enligt Länsstyrelsen går Väderötrafikens turbåtar på sommaren från Torekov och Båstad till Sandhamn på ön, och övrig tid på året måste du beställa båttur. Det finns ingen tabell med turer och beställningsregel att visa i rutan."
}

export type BestallningsLage =
  | { lage: 'giltig'; post: Bestallning }
  | { lage: 'utgangen'; post: Bestallning }

/** Svensk datumtext, t.ex. "13 december 2026". */
export function datumText(iso: string): string {
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number)
  const man = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']
  return `${d} ${man[m - 1]} ${y}`
}

/** Dagens datum i Sverige som YYYY-MM-DD. */
export function idagISverige(nu: Date = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit' }).format(nu)
}

/**
 * Posterna för en ö med läge: "giltig" när dagens datum ligger inom tabellens giltighet (och inte i en utom-period),
 * annars "utgangen". En post vars tabell ännu inte börjat gälla räknas som utgången (vi visar aldrig regler för fel period).
 */
export function bestallningFor(slug: string, idag: string = idagISverige()): BestallningsLage[] {
  return (BESTALLNING[slug] ?? []).map(post =>
    idag >= post.giltigFran && idag <= post.giltigTill && !(post.utom ?? []).some(u => idag >= u.fran && idag <= u.till)
      ? { lage: 'giltig', post }
      : { lage: 'utgangen', post },
  )
}
