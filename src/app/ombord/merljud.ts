/**
 * Text och ljud som inte hör till en plats: mellansnacket och de elva extra historierna (klipp.json, 2026-12-31).
 * Texten är exakt den som läses in, i stycken. Ändra den inte utan en ny inspelning.
 */
export type Los = { src: string; tider: number[]; sek: number; text: string[] }

export const SNACK: Record<string, Los & { kvar: boolean }> = {
  tyst1: {
    src: '/ombord/mer/snack-tyst1.mp3', tider: [0.05, 2.03], sek: 6.2, kvar: true,
    text: [
      "Nu blir jag tyst en stund. Det är inget fel på hörlurarna, jag tittar bara på vattnet.",
    ],
  },
  tyst2: {
    src: '/ombord/mer/snack-tyst2.mp3', tider: [0.05, 3.34], sek: 5.1, kvar: true,
    text: [
      "Det dröjer några minuter till nästa ö. Jag är kvar, och jag säger till.",
    ],
  },
  tyst3: {
    src: '/ombord/mer/snack-tyst3.mp3', tider: [0.05, 2.13], sek: 4.4, kvar: true,
    text: [
      "Så, nu får du vila öronen lite. Jag hör av mig när det händer något.",
    ],
  },
  tyst4: {
    src: '/ombord/mer/snack-tyst4.mp3', tider: [0.05, 1.83], sek: 3.6, kvar: true,
    text: [
      "Passa på att titta ut nu. Jag kommer tillbaka om en liten stund.",
    ],
  },
  tyst5: {
    src: '/ombord/mer/snack-tyst5.mp3', tider: [0.05, 2.25], sek: 3.8, kvar: true,
    text: [
      "Nej, jag har inte somnat. Det är bara en bit kvar.",
    ],
  },
  kvar: {
    src: '/ombord/mer/snack-kvar.mp3', tider: [0.05], sek: 2.4, kvar: true,
    text: [
      "Jo då, jag är kvar här.",
    ],
  },
  knop: {
    src: '/ombord/mer/snack-knop.mp3', tider: [0.05, 2.36, 5.09, 9.51], sek: 11.0, kvar: false,
    text: [
      "Vet du varför det heter knop? Förr hade man ett rep med knutar på. Man släppte ut det bakom båten och räknade hur många knutar som hann åka ut. Så många knop gick det.",
    ],
  },
  styrbord: {
    src: '/ombord/mer/snack-styrbord.mp3', tider: [0.05, 3.56, 6.31, 9.41], sek: 10.8, kvar: false,
    text: [
      "Styrbord är höger, och babord är vänster. Styråran satt på höger sida förr i tiden. Och då stod den som styrde med ryggen åt andra hållet. Bakbord, alltså.",
    ],
  },
  kobbe: {
    src: '/ombord/mer/snack-kobbe.mp3', tider: [0.05, 3.29], sek: 6.7, kvar: false,
    text: [
      "Vad är det för skillnad på en kobbe och ett skär? Fråga tre skärgårdsbor, så får du nog fyra svar.",
    ],
  },
  salt: {
    src: '/ombord/mer/snack-salt.mp3', tider: [0.05, 3.33, 6.11], sek: 8.4, kvar: false,
    text: [
      "Vattnet runt Sverige är inte lika salt överallt. På västkusten är det nästan som i Atlanten. Längst upp i norr är det nästan sött.",
    ],
  },
  sjomil: {
    src: '/ombord/mer/snack-sjomil.mp3', tider: [0.05, 2.49, 5.02], sek: 8.5, kvar: false,
    text: [
      "Till sjöss räknar man i sjömil. En sådan är nästan två kilometer. Så säger någon att det bara är tio kvar, då har du gott om tid.",
    ],
  },
  vinka: {
    src: '/ombord/mer/snack-vinka.mp3', tider: [0.05, 1.59, 2.5], sek: 5.7, kvar: false,
    text: [
      "Kommer det en båt emot oss? Vinka. Det gör man på sjön, och nästan alla vinkar tillbaka.",
    ],
  },
  hus: {
    src: '/ombord/mer/snack-hus.mp3', tider: [0.05, 2.32], sek: 3.9, kvar: false,
    text: [
      "Välj ett hus du skulle vilja bo i. Du har tills vi har åkt förbi.",
    ],
  },
  flaggstang: {
    src: '/ombord/mer/snack-flaggstang.mp3', tider: [0.05, 1.91], sek: 4.3, kvar: false,
    text: [
      "Räkna flaggstänger en stund. Den som hittar flest slipper bära väskan.",
    ],
  },
  lukt: {
    src: '/ombord/mer/snack-lukt.mp3', tider: [0.05, 1.4, 4.21], sek: 5.1, kvar: false,
    text: [
      "Är du ute på däck? Blunda en stund och känn hur det luktar. Sådär ja.",
    ],
  },
  horisont: {
    src: '/ombord/mer/snack-horisont.mp3', tider: [0.05, 2.26], sek: 6.6, kvar: false,
    text: [
      "Titta så långt bort du kan. Där vattnet tar slut och himlen börjar, dit är det flera kilometer.",
    ],
  },
  kaffe: {
    src: '/ombord/mer/snack-kaffe.mp3', tider: [0.05, 2.06], sek: 3.0, kvar: false,
    text: [
      "Har du kaffe med dig? Då är det dags nu.",
    ],
  },
  motor: {
    src: '/ombord/mer/snack-motor.mp3', tider: [0.05, 1.97], sek: 5.3, kvar: false,
    text: [
      "Lyssna på motorn en stund. Den låter likadant hela vägen, och det är meningen.",
    ],
  },
}

export const FLER: Record<string, Los> = {
  sopbaten: {
    src: '/ombord/mer/fler-sopbaten.mp3', tider: [0.05, 1.81, 4.49, 9.43, 14.81, 19.25], sek: 21.0,
    text: [
      "Vem hämtar soporna på en ö utan vägar? Jo, sopbåten!",
      "I en enda kommun här i skärgården åker de runt till över hundra öar. Först med en liten båt till bryggan, sen över till en större.",
      "Och en soppåse kan få lyftas för hand tre gånger innan den är ombord. Så släng inte för mycket.",
    ],
  },
  isen: {
    src: '/ombord/mer/fler-isen.mp3', tider: [0.05, 2.63, 6.49, 9.73, 13.33], sek: 15.9,
    text: [
      "Tänk dig samma resa i februari. Det är is, och det bor folk på öarna som ska till jobbet.",
      "Då går vissa av båtarna rakt igenom isen. En av dem klarar is som är tjugofem centimeter tjock.",
      "Då lär det nog dåna lite i skrovet.",
    ],
  },
  spriten: {
    src: '/ombord/mer/fler-spriten.mp3', tider: [0.05, 5.64, 9.41, 11.84, 14.29], sek: 15.7,
    text: [
      "En natt i mars, nittonhundratrettio, slog tull och polis till ute i skärgården.",
      "De hittade över tjugotusen liter smuggelsprit! Det är hundra fulla badkar.",
      "Den fick åka båt in till Stockholm ändå. Fast till polisen.",
    ],
  },
  transtromer: {
    src: '/ombord/mer/fler-transtromer.mp3', tider: [0.05, 3.72, 5.62, 9.43, 11.73, 14.96], sek: 16.8,
    text: [
      "En pojke som hette Tomas var på Runmarö varje sommar. Hans morfar var lots där.",
      "Han samlade på insekter, och sen började han skriva dikter. Flera av dem handlar om skärgården här.",
      "Tjugohundraelva fick han Nobelpriset. Tomas Tranströmer hette han.",
    ],
  },
  melkorka: {
    src: '/ombord/mer/fler-melkorka.mp3', tider: [0.05, 4.85, 6.46, 7.9, 11.9, 14.03, 18.31, 21.22], sek: 25.1,
    text: [
      "På Brännö, en av öarna här, höll man marknad redan på vikingatiden. Där såldes det mesta. Människor också.",
      "I en isländsk saga köper en hövding en kvinna på Brännö. Hon är stum, säger säljaren. Men ett par år senare hör han henne sitta och prata med deras lille son!",
      "Hon var prinsessa från Irland, visade det sig. Och sonen blev så grann att de kallade honom Olov Påfågel.",
    ],
  },
  kungarna: {
    src: '/ombord/mer/fler-kungarna.mp3', tider: [0.05, 1.86, 6.7, 8.78, 10.49, 14.2], sek: 15.6,
    text: [
      "Hur stoppar man ett krig? För nästan tusen år sen stod två kungar här vid kusten med var sin armé.",
      "Den ene var inte ens arton. Den andre var tolv!",
      "De fick träffas på Brännö och lova att vara vänner, sägs det. Så gick det också.",
    ],
  },
  lotsracet: {
    src: '/ombord/mer/fler-lotsracet.mp3', tider: [0.05, 2.3, 4.97, 8.33, 11.66, 13.75, 14.89], sek: 16.7,
    text: [
      "Förr var det kapplöpning här ute. Lotsen är han som visar fartygen vägen. Den som hann först fram fick jobbet, och pengarna.",
      "De kom från Brännö, från Vrångö, från Hönö. Och alla ville vara först.",
      "Och tvåan? Han fick vända om och åka hem.",
    ],
  },
  bremer: {
    src: '/ombord/mer/fler-bremer.mp3', tider: [0.05, 3.02, 6.75, 9.89, 13.56, 15.57], sek: 17.3,
    text: [
      "Västkusten hade en egen smugglarkung. Ernst Bremer hette han, och det var sprit han smugglade.",
      "Själv drack han nästan inget, berättas det.",
      "När han blev gammal gjorde de en film om honom, med Loffe Carlsson. Bremer tyckte inte om den. Han blev nittionio år.",
    ],
  },
  teet: {
    src: '/ombord/mer/fler-teet.mp3', tider: [0.05, 4.21, 6.48, 8.13, 9.83, 12.72], sek: 15.9,
    text: [
      "På sjuttonhundratalet gick det skepp från Göteborg ända till Kina. Resan tog mer än ett år.",
      "Och vad hade de med sig hem? Te, mest av allt.",
      "Hundratrettiotvå resor blev det. Så ha det i tankarna nästa gång du slänger en tepåse.",
    ],
  },
  huset: {
    src: '/ombord/mer/fler-huset.mp3', tider: [0.05, 3.26, 5.94, 10.88], sek: 14.3,
    text: [
      "Det finns hus på Brännö som har åkt båt!",
      "Man byggde dem i skogen, långt inåt land. Sen plockade man isär dem, flottade virket nedför älven och drog ut det till ön.",
      "Som ett platt paket, fast utan ritning.",
    ],
  },
  salen: {
    src: '/ombord/mer/fler-salen.mp3', tider: [0.05, 1.95, 4.0], sek: 8.4,
    text: [
      "Håll ett öga på skären nu. Det finns knubbsäl här omkring.",
      "De ser ut som stenar, tills en av stenarna tittar på dig.",
    ],
  },
}

/** I början av den första långa pausen, när skeppsklockan är på (2026-12-31). */
export const KLOCKAN: Record<'sv' | 'en' | 'de', Los> = {
  sv: { src: '/ombord/mer/klocka-sv.mp3', tider: [0, 5.21], sek: 7.2, text: ["Nu är jag tyst en stund, så att du får titta ut i lugn och ro. När klockan ringer, då är jag tillbaka."] },
  en: { src: '/ombord/mer/klocka-en.mp3', tider: [0.05, 4.14], sek: 6.1, text: ["Now I will be quiet for a while, so you can look out in peace. When the bell rings, I am back."] },
  de: { src: '/ombord/mer/klocka-de.mp3', tider: [0.05, 4.16], sek: 6.2, text: ["Jetzt bin ich eine Weile still, damit du in Ruhe rausschauen kannst. Wenn die Glocke läutet, bin ich wieder da."] },
}

/** Vaxholm på vägen hem: kastellet ligger bakom båten. Bara det första stycket är nytt. */
export const VAXHOLM_BAKAT: Record<'sv' | 'en' | 'de', { src: string; tider: number[]; sek: number; forst: string }> = {
  sv: { src: '/ombord/sv/vaxholm-bakat-hem.mp3', tider: [0, 1.82, 5.02, 7.26, 11.12, 16.7, 18.8, 22.03, 27.31], sek: 30.5, forst: "Titta bakåt en stund! Stenborgen där, på en egen liten ö. Det är Vaxholms kastell." },
  en: { src: '/ombord/en/vaxholm-bakat-hem.mp3', tider: [0.05, 1.93, 5.11, 7.46, 11.21, 16.78, 18.35, 21.48, 26.74], sek: 29.9, forst: "Look behind us for a moment! The stone fortress there, on its own little island. That is Vaxholm Fortress." },
  de: { src: '/ombord/de/vaxholm-bakat-hem.mp3', tider: [0.05, 1.73, 5.4, 7.51, 12.32, 17.77, 19.93, 23.33, 28.83], sek: 32.2, forst: "Schau mal kurz nach hinten! Die Burg aus Stein da, auf einer eigenen kleinen Insel. Das ist die Festung von Vaxholm." },
}

/** Samma klipp på engelska och tyska (klipp-en.json och klipp-de.json, 2026-12-31). */
export const SNACK_SPRAK: Record<'en' | 'de', Record<string, Los>> = {
  en: {
    tyst1: {
      src: '/ombord/mer/en-snack-tyst1.mp3', tider: [0.05, 2.48], sek: 6.1,
      text: [
        "Now I will be quiet for a while. Nothing is wrong with your headphones, I am just looking at the water.",
      ],
    },
    tyst2: {
      src: '/ombord/mer/en-snack-tyst2.mp3', tider: [0.16, 3.08], sek: 5.1,
      text: [
        "It is a few minutes to the next island. I am still here, and I will tell you.",
      ],
    },
    tyst3: {
      src: '/ombord/mer/en-snack-tyst3.mp3', tider: [0.05, 2.83], sek: 4.9,
      text: [
        "So, now you can rest your ears a little. You will hear from me when something happens.",
      ],
    },
    tyst4: {
      src: '/ombord/mer/en-snack-tyst4.mp3', tider: [0.05, 1.84], sek: 3.3,
      text: [
        "Take the chance to look out now. I will be back in a little while.",
      ],
    },
    tyst5: {
      src: '/ombord/mer/en-snack-tyst5.mp3', tider: [0.1, 2.26], sek: 4.3,
      text: [
        "No, I have not fallen asleep. There is just a bit left to go.",
      ],
    },
    kvar: {
      src: '/ombord/mer/en-snack-kvar.mp3', tider: [0.17], sek: 2.5,
      text: [
        "Oh yes, I am still here.",
      ],
    },
    knop: {
      src: '/ombord/mer/en-snack-knop.mp3', tider: [0.05, 2.3, 5.03, 9.18], sek: 11.4,
      text: [
        "Do you know why it is called a knot? In the old days they had a rope with knots in it. They let it out behind the boat, and counted how many knots went over the side. That many knots, that was the speed.",
      ],
    },
    styrbord: {
      src: '/ombord/mer/en-snack-styrbord.mp3', tider: [0.05, 4.31, 7.15, 10.09], sek: 12.4,
      text: [
        "Starboard is right, and in Swedish left is called babord. The steering oar was on the right side in the old days. So the man who steered had his back to the other side. The back side, that is babord.",
      ],
    },
    kobbe: {
      src: '/ombord/mer/en-snack-kobbe.mp3', tider: [0.05, 3.59, 5.47], sek: 9.6,
      text: [
        "In Swedish we have two words for a small rock in the sea, kobbe and skär. What is the difference? Ask three islanders, and you will get four answers.",
      ],
    },
    salt: {
      src: '/ombord/mer/en-snack-salt.mp3', tider: [0.05, 3.69, 6.57], sek: 9.3,
      text: [
        "The water around Sweden is not equally salty everywhere. On the west coast it is almost like the Atlantic. Far up in the north it is almost fresh water.",
      ],
    },
    sjomil: {
      src: '/ombord/mer/en-snack-sjomil.mp3', tider: [0.05, 2.56, 4.95], sek: 8.8,
      text: [
        "At sea we count in nautical miles. One of those is almost two kilometres. So if somebody says it is only ten to go, you have plenty of time.",
      ],
    },
    vinka: {
      src: '/ombord/mer/en-snack-vinka.mp3', tider: [0.05, 1.93, 2.82], sek: 6.1,
      text: [
        "Is there a boat coming towards us? Wave. That is what you do at sea, and almost everybody waves back.",
      ],
    },
    hus: {
      src: '/ombord/mer/en-snack-hus.mp3', tider: [0.05, 1.87], sek: 3.5,
      text: [
        "Pick a house you would like to live in. You have until we have passed it.",
      ],
    },
    flaggstang: {
      src: '/ombord/mer/en-snack-flaggstang.mp3', tider: [0.05, 1.89], sek: 4.7,
      text: [
        "Count flagpoles for a while. The one who finds the most does not have to carry the bag.",
      ],
    },
    lukt: {
      src: '/ombord/mer/en-snack-lukt.mp3', tider: [0.05, 1.32, 4.05], sek: 5.3,
      text: [
        "Are you out on deck? Close your eyes for a while and feel how it smells. There you go.",
      ],
    },
    horisont: {
      src: '/ombord/mer/en-snack-horisont.mp3', tider: [0.06, 2.25], sek: 6.6,
      text: [
        "Look as far away as you can. Where the water ends and the sky begins, that is several kilometres away.",
      ],
    },
    kaffe: {
      src: '/ombord/mer/en-snack-kaffe.mp3', tider: [0.05, 1.92], sek: 3.1,
      text: [
        "Do you have coffee with you? Then now is the time.",
      ],
    },
    motor: {
      src: '/ombord/mer/en-snack-motor.mp3', tider: [0.05, 1.93], sek: 5.2,
      text: [
        "Listen to the engine for a while. It sounds the same all the way, and that is how it should be.",
      ],
    },
  },
  de: {
    tyst1: {
      src: '/ombord/mer/de-snack-tyst1.mp3', tider: [0.05, 2.27], sek: 5.5,
      text: [
        "Jetzt bin ich eine Weile still. Deine Kopfhörer sind nicht kaputt, ich schaue nur aufs Wasser.",
      ],
    },
    tyst2: {
      src: '/ombord/mer/de-snack-tyst2.mp3', tider: [0.05, 3.35], sek: 5.4,
      text: [
        "Es dauert ein paar Minuten bis zur nächsten Insel. Ich bin noch da, und ich sage Bescheid.",
      ],
    },
    tyst3: {
      src: '/ombord/mer/de-snack-tyst3.mp3', tider: [0.05, 3.38], sek: 5.1,
      text: [
        "So, jetzt dürfen deine Ohren sich ein bisschen ausruhen. Ich melde mich, wenn was passiert.",
      ],
    },
    tyst4: {
      src: '/ombord/mer/de-snack-tyst4.mp3', tider: [0.05, 1.74], sek: 2.9,
      text: [
        "Schau jetzt mal in Ruhe raus. Ich komme gleich wieder.",
      ],
    },
    tyst5: {
      src: '/ombord/mer/de-snack-tyst5.mp3', tider: [0.05, 2.14], sek: 3.4,
      text: [
        "Nein, ich bin nicht eingeschlafen. Es ist nur noch ein Stück.",
      ],
    },
    kvar: {
      src: '/ombord/mer/de-snack-kvar.mp3', tider: [0.05], sek: 2.2,
      text: [
        "Doch, doch, ich bin noch da.",
      ],
    },
    knop: {
      src: '/ombord/mer/de-snack-knop.mp3', tider: [0.05, 2.27, 4.76, 8.96], sek: 10.8,
      text: [
        "Weißt du, warum es Knoten heißt? Früher hatte man ein Seil mit Knoten drin. Das ließ man hinter dem Boot raus und zählte, wie viele Knoten rausliefen. So viele Knoten schnell war man.",
      ],
    },
    styrbord: {
      src: '/ombord/mer/de-snack-styrbord.mp3', tider: [0.05, 3.42, 6.4, 9.67], sek: 13.3,
      text: [
        "Steuerbord ist rechts, und Backbord ist links. Das Steuerruder saß früher auf der rechten Seite. Und wer steuerte, stand mit dem Rücken zur anderen Seite. Im Schwedischen steckt da der Rücken drin, bak, babord.",
      ],
    },
    kobbe: {
      src: '/ombord/mer/de-snack-kobbe.mp3', tider: [0.05, 4.95, 7.26], sek: 10.9,
      text: [
        "Im Schwedischen gibt es zwei Wörter für einen kleinen Felsen im Meer, kobbe und skär. Was ist der Unterschied? Frag drei Leute von den Inseln, dann bekommst du vier Antworten.",
      ],
    },
    salt: {
      src: '/ombord/mer/de-snack-salt.mp3', tider: [0.05, 3.32, 6.14], sek: 8.8,
      text: [
        "Das Wasser um Schweden ist nicht überall gleich salzig. An der Westküste ist es fast wie im Atlantik. Ganz oben im Norden ist es fast süß.",
      ],
    },
    sjomil: {
      src: '/ombord/mer/de-snack-sjomil.mp3', tider: [0.05, 2.4, 4.95], sek: 8.9,
      text: [
        "Auf See zählt man in Seemeilen. Eine davon ist fast zwei Kilometer. Wenn also einer sagt, es sind nur noch zehn, dann hast du viel Zeit.",
      ],
    },
    vinka: {
      src: '/ombord/mer/de-snack-vinka.mp3', tider: [0.05, 1.67, 2.69], sek: 5.9,
      text: [
        "Kommt uns ein Boot entgegen? Dann wink mal. Das macht man so auf dem Wasser, und fast alle winken zurück.",
      ],
    },
    hus: {
      src: '/ombord/mer/de-snack-hus.mp3', tider: [0.05, 3.12], sek: 4.8,
      text: [
        "Such dir ein Haus aus, in dem du gern wohnen würdest. Du hast Zeit, bis wir vorbei sind.",
      ],
    },
    flaggstang: {
      src: '/ombord/mer/de-snack-flaggstang.mp3', tider: [0.05, 2.23], sek: 4.9,
      text: [
        "Zähl mal eine Weile Fahnenmasten. Wer die meisten findet, muss die Tasche nicht tragen.",
      ],
    },
    lukt: {
      src: '/ombord/mer/de-snack-lukt.mp3', tider: [0.05, 1.52, 4.73], sek: 5.7,
      text: [
        "Bist du draußen an Deck? Mach mal kurz die Augen zu und riech, wie es duftet. Genau so.",
      ],
    },
    horisont: {
      src: '/ombord/mer/de-snack-horisont.mp3', tider: [0.06, 2.31], sek: 7.3,
      text: [
        "Schau so weit weg, wie du kannst. Wo das Wasser aufhört und der Himmel anfängt, bis dahin sind es mehrere Kilometer.",
      ],
    },
    kaffe: {
      src: '/ombord/mer/de-snack-kaffe.mp3', tider: [0.05, 1.91], sek: 3.7,
      text: [
        "Hast du Kaffee dabei? Dann ist jetzt der richtige Moment.",
      ],
    },
    motor: {
      src: '/ombord/mer/de-snack-motor.mp3', tider: [0.05, 2.02], sek: 5.1,
      text: [
        "Hör mal eine Weile auf den Motor. Der klingt den ganzen Weg gleich, und so soll es auch sein.",
      ],
    },
  },
}

/** Samma klipp på engelska och tyska (klipp-en.json och klipp-de.json, 2026-12-31). */
export const FLER_SPRAK: Record<'en' | 'de', Record<string, Los>> = {
  en: {
    sopbaten: {
      src: '/ombord/mer/en-fler-sopbaten.mp3', tider: [0.06, 3.21, 5.29, 11.11, 14.96, 19.81], sek: 21.9,
      text: [
        "Who picks up the rubbish on an island with no roads? Well, the rubbish boat!",
        "In just one municipality here in the archipelago, they go around to more than a hundred islands. First with a small boat to the jetty, and then over to a bigger one.",
        "And one bag of rubbish can be lifted by hand three times before it is on board. So do not throw away too much.",
      ],
    },
    isen: {
      src: '/ombord/mer/en-fler-isen.mp3', tider: [0.05, 2.45, 6.42, 9.39, 13.06], sek: 15.6,
      text: [
        "Imagine the same trip in February. There is ice, and people live on the islands and have to get to work.",
        "Then some of the boats go straight through the ice. One of them can take ice that is twenty five centimetres thick.",
        "I think it rumbles a bit in the hull then.",
      ],
    },
    spriten: {
      src: '/ombord/mer/en-fler-spriten.mp3', tider: [0.05, 5.58, 9.27, 11.85, 14.06], sek: 15.3,
      text: [
        "One night in March, nineteen thirty, customs and police made a raid out in the archipelago.",
        "They found more than twenty thousand litres of smuggled liquor! That is a hundred full bathtubs.",
        "It got a boat ride in to Stockholm anyway. But to the police.",
      ],
    },
    transtromer: {
      src: '/ombord/mer/en-fler-transtromer.mp3', tider: [0.05, 3.17, 6.8, 10.29, 12.77, 15.68], sek: 17.7,
      text: [
        "A boy called Tomas was on Runmarö every summer. His grandfather was a pilot there, the kind who guides ships.",
        "He collected insects, and then he started to write poems. Several of them are about the archipelago here.",
        "In twenty eleven he got the Nobel Prize. Tomas Tranströmer was his name.",
      ],
    },
    melkorka: {
      src: '/ombord/mer/en-fler-melkorka.mp3', tider: [0.05, 4.31, 6.24, 7.42, 11.48, 13.57, 17.86, 20.54], sek: 24.1,
      text: [
        "On Brännö, one of the islands here, there was a market already in the Viking Age. Most things were sold there. People too.",
        "In an Icelandic saga, a chieftain buys a woman on Brännö. She cannot speak, says the seller. But a couple of years later he hears her sitting and talking to their little son!",
        "She was a princess from Ireland, it turned out. And the son was so handsome that they called him Olaf the Peacock.",
      ],
    },
    kungarna: {
      src: '/ombord/mer/en-fler-kungarna.mp3', tider: [0.05, 1.9, 7.06, 9.05, 10.8, 14.7], sek: 15.7,
      text: [
        "How do you stop a war? Almost a thousand years ago two kings stood here on the coast, with one army each.",
        "One of them was not even eighteen. The other one was twelve!",
        "They got to meet on Brännö and promise to be friends, they say. And so they were.",
      ],
    },
    lotsracet: {
      src: '/ombord/mer/en-fler-lotsracet.mp3', tider: [0.05, 2.46, 5.27, 8.35, 11.68, 14.01, 15.19], sek: 17.0,
      text: [
        "In the old days there was a race out here. The pilot is the man who shows the ships the way. The one who got there first got the job, and the money.",
        "They came from Brännö, from Vrångö, from Hönö. And everybody wanted to be first.",
        "And number two? He had to turn around and go home.",
      ],
    },
    bremer: {
      src: '/ombord/mer/en-fler-bremer.mp3', tider: [0.05, 2.71, 6.58, 8.94, 11.33, 12.96], sek: 14.6,
      text: [
        "The west coast had its own smuggler king. Ernst Bremer was his name, and liquor was what he smuggled.",
        "He hardly drank himself, they say.",
        "When he was old, they made a film about him. Bremer did not like it. He lived to be ninety nine.",
      ],
    },
    teet: {
      src: '/ombord/mer/en-fler-teet.mp3', tider: [0.05, 4.24, 6.11, 7.71, 9.28, 12.45], sek: 15.1,
      text: [
        "In the eighteenth century ships went from Gothenburg all the way to China. The trip took more than a year.",
        "And what did they bring home? Tea, most of all.",
        "It became a hundred and thirty two voyages. So think of that the next time you throw away a tea bag.",
      ],
    },
    huset: {
      src: '/ombord/mer/en-fler-huset.mp3', tider: [0.05, 3.32, 5.78, 10.52], sek: 13.3,
      text: [
        "There are houses on Brännö that have travelled by boat!",
        "They built them in the forest, far inland. Then they took them apart, floated the timber down the river and pulled it out to the island.",
        "Like a flat pack, but with no instructions.",
      ],
    },
    salen: {
      src: '/ombord/mer/en-fler-salen.mp3', tider: [0.06, 1.65, 3.9], sek: 7.2,
      text: [
        "Keep an eye on the rocks now. There are harbour seals around here.",
        "They look like stones, until one of the stones looks at you.",
      ],
    },
  },
  de: {
    sopbaten: {
      src: '/ombord/mer/de-fler-sopbaten.mp3', tider: [0.06, 3.21, 4.91, 9.62, 13.93, 18.1], sek: 19.9,
      text: [
        "Wer holt den Müll auf einer Insel ohne Straßen? Na, das Müllboot!",
        "In einer einzigen Gemeinde hier in den Schären fahren sie zu über hundert Inseln. Erst mit einem kleinen Boot zum Steg, und dann rüber auf ein größeres.",
        "Und ein Müllsack wird manchmal dreimal mit der Hand gehoben, bis er an Bord ist. Also wirf nicht zu viel weg.",
      ],
    },
    isen: {
      src: '/ombord/mer/de-fler-isen.mp3', tider: [0.06, 2.73, 7.08, 10.28, 14.35], sek: 16.9,
      text: [
        "Stell dir dieselbe Fahrt im Februar vor. Da ist Eis, und auf den Inseln wohnen Leute, die zur Arbeit müssen.",
        "Dann fahren manche Boote einfach mitten durch das Eis. Eins davon schafft Eis, das fünfundzwanzig Zentimeter dick ist.",
        "Da rumpelt es wohl ein bisschen im Rumpf.",
      ],
    },
    spriten: {
      src: '/ombord/mer/de-fler-spriten.mp3', tider: [0.05, 6.34, 10.11, 12.56, 15.0], sek: 16.2,
      text: [
        "In einer Nacht im März, neunzehnhundertdreißig, schlugen Zoll und Polizei zu, draußen in den Schären.",
        "Sie fanden über zwanzigtausend Liter geschmuggelten Schnaps! Das sind hundert volle Badewannen.",
        "Der durfte trotzdem mit dem Boot nach Stockholm. Aber zur Polizei.",
      ],
    },
    transtromer: {
      src: '/ombord/mer/de-fler-transtromer.mp3', tider: [0.05, 3.37, 5.48, 9.27, 11.93, 14.98], sek: 16.9,
      text: [
        "Ein Junge namens Tomas war jeden Sommer auf Runmarö. Sein Großvater war dort Lotse.",
        "Er sammelte Insekten, und dann fing er an, Gedichte zu schreiben. Einige davon handeln von den Schären hier.",
        "Zweitausendelf bekam er den Nobelpreis. Tomas Tranströmer hieß er.",
      ],
    },
    melkorka: {
      src: '/ombord/mer/de-fler-melkorka.mp3', tider: [0.05, 4.68, 6.18, 7.9, 12.09, 14.32, 18.66, 21.73], sek: 25.5,
      text: [
        "Auf Brännö, einer von den Inseln hier, war schon in der Wikingerzeit Markt. Da wurde fast alles verkauft. Auch Menschen.",
        "In einer isländischen Saga kauft ein Häuptling auf Brännö eine Frau. Sie ist stumm, sagt der Verkäufer. Aber ein paar Jahre später hört er, wie sie mit ihrem kleinen Sohn redet!",
        "Sie war eine Prinzessin aus Irland, stellte sich raus. Und der Sohn wurde so schön, dass man ihn Olaf Pfau nannte.",
      ],
    },
    kungarna: {
      src: '/ombord/mer/de-fler-kungarna.mp3', tider: [0.05, 1.99, 7.16, 9.31, 11.18, 16.02], sek: 17.1,
      text: [
        "Wie hält man einen Krieg auf? Vor fast tausend Jahren standen zwei Könige hier an der Küste, jeder mit seiner Armee.",
        "Der eine war noch nicht mal achtzehn. Der andere war zwölf!",
        "Sie durften sich auf Brännö treffen und versprechen, Freunde zu sein, sagt man. Und so kam es auch.",
      ],
    },
    lotsracet: {
      src: '/ombord/mer/de-fler-lotsracet.mp3', tider: [0.05, 2.26, 5.4, 8.86, 12.21, 14.51, 15.64], sek: 17.8,
      text: [
        "Früher gab es hier draußen Wettrennen. Der Lotse, das ist der Mann, der den Schiffen den Weg zeigt. Wer zuerst da war, bekam die Arbeit und das Geld.",
        "Sie kamen von Brännö, von Vrångö, von Hönö. Und alle wollten die Ersten sein.",
        "Und der Zweite? Der musste umdrehen und nach Hause fahren.",
      ],
    },
    bremer: {
      src: '/ombord/mer/de-fler-bremer.mp3', tider: [0.05, 3.25, 6.87, 9.74, 12.55, 14.21], sek: 16.3,
      text: [
        "Die Westküste hatte ihren eigenen Schmugglerkönig. Ernst Bremer hieß er, und geschmuggelt hat er Schnaps.",
        "Selbst hat er kaum was getrunken, erzählt man.",
        "Als er alt war, wurde ein Film über ihn gedreht. Bremer mochte ihn nicht. Er wurde neunundneunzig Jahre alt.",
      ],
    },
    teet: {
      src: '/ombord/mer/de-fler-teet.mp3', tider: [0.05, 4.14, 6.61, 8.68, 10.13, 13.39], sek: 16.8,
      text: [
        "Im achtzehnten Jahrhundert fuhren Schiffe von Göteborg bis nach China. Die Reise dauerte mehr als ein Jahr.",
        "Und was brachten sie mit nach Hause? Tee, vor allem.",
        "Hundertzweiunddreißig Reisen wurden es. Denk also dran, wenn du das nächste Mal einen Teebeutel wegwirfst.",
      ],
    },
    huset: {
      src: '/ombord/mer/de-fler-huset.mp3', tider: [0.05, 4.07, 6.8, 12.3], sek: 15.3,
      text: [
        "Es gibt Häuser auf Brännö, die mit dem Boot gefahren sind!",
        "Man hat sie im Wald gebaut, weit im Land. Dann hat man sie auseinandergenommen, das Holz den Fluss runter geflößt und zur Insel gezogen.",
        "Wie ein Möbelpaket, nur ohne Anleitung.",
      ],
    },
    salen: {
      src: '/ombord/mer/de-fler-salen.mp3', tider: [0.05, 2.32, 4.16], sek: 8.5,
      text: [
        "Behalt jetzt mal die Felsen im Auge. Hier gibt es Seehunde.",
        "Die sehen aus wie Steine, bis einer von den Steinen dich anschaut.",
      ],
    },
  },
}
