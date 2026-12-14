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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
      "telefon": "+46860010000",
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
