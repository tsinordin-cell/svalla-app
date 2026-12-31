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
