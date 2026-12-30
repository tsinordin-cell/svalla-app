/**
 * Text och ljud för linje16, gjort från de klippta inspelningarna (klipp.json, 2026-12-30). Texten är exakt den som läses in.
 * Ändra inte texten utan en ny inspelning.
 */
import type { Riktning, Sprak } from './data'

export type Inspelat = { src: string; tider: number[]; sek: number; text: string[] }
/** Ett språk läggs till här när det är inspelat. Då syns det av sig självt i valet av språk. */
export type Inspelningar = { sv: Record<string, Record<Riktning, Inspelat>> } & Partial<Record<Sprak, Record<string, Record<Riktning, Inspelat>>>>

// Eknö: filnamnen säger tvärtom. Kursen går söder om ön, så den ligger till vänster på väg ut.
export const LJUD16: Inspelningar = {
  sv: {
  hej: {
    ut: {
      src: '/ombord/linje16/sv/hej-ut.mp3', tider: [0.05, 4.42], sek: 12.1,
      text: [
        "Hej och hjärtligt välkommen ombord! Thorkel heter jag.",
        "Jag säger till när det finns något att titta på. Däremellan är jag tyst, så att du får njuta och speja ut över skärgården i lugn och ro.",
      ],
    },
    hem: {
      src: '/ombord/linje16/sv/hej-ut.mp3', tider: [0.05, 4.42], sek: 12.1,
      text: [
        "Hej och hjärtligt välkommen ombord! Thorkel heter jag.",
        "Jag säger till när det finns något att titta på. Däremellan är jag tyst, så att du får njuta och speja ut över skärgården i lugn och ro.",
      ],
    },
  },
  gata: {
    ut: {
      src: '/ombord/linje16/sv/gata-ut.mp3', tider: [0.05, 14.11], sek: 16.5,
      text: [
        "Men du ska få något att klura på medan vi åker. Tänk dig att du seglar in mot Sandhamn, för tvåhundra år sen. Det är natt och kolsvart, och det finns ingen fyr inne i hamnen. Hur hittar du rätt?",
        "Jag säger inget förrän vi är framme.",
      ],
    },
    hem: {
      src: '/ombord/linje16/sv/gata-ut.mp3', tider: [0.05, 14.11], sek: 16.5,
      text: [
        "Men du ska få något att klura på medan vi åker. Tänk dig att du seglar in mot Sandhamn, för tvåhundra år sen. Det är natt och kolsvart, och det finns ingen fyr inne i hamnen. Hur hittar du rätt?",
        "Jag säger inget förrän vi är framme.",
      ],
    },
  },
  berghamn: {
    ut: {
      src: '/ombord/linje16/sv/berghamn-ut.mp3', tider: [0.05, 6.04, 10.89, 18.53], sek: 24.6,
      text: [
        "Ser du holmarna där till vänster? På den ena bodde det lotsar förr. Berghamn heter det.",
        "En lots, det är han som kliver ombord och visar fartygen vägen mellan grunden.",
        "Fast just här var det rätt lugnt på jobbet. Ett år på sjuttonhundratalet kom det två fartyg. På hela året!",
        "Men det gällde att köra rätt. En av dem gick på grund, och fick åtta dagar på vatten och bröd.",
      ],
    },
    hem: {
      src: '/ombord/linje16/sv/berghamn-hem.mp3', tider: [0.05, 5.84, 10.69, 18.33], sek: 24.3,
      text: [
        "Ser du holmarna där till höger? På den ena bodde det lotsar förr. Berghamn heter det.",
        "En lots, det är han som kliver ombord och visar fartygen vägen mellan grunden.",
        "Fast just här var det rätt lugnt på jobbet. Ett år på sjuttonhundratalet kom det två fartyg. På hela året!",
        "Men det gällde att köra rätt. En av dem gick på grund, och fick åtta dagar på vatten och bröd.",
      ],
    },
  },
  runmaro: {
    ut: {
      src: '/ombord/linje16/sv/runmaro-ut.mp3', tider: [0.05, 7.04, 17.55], sek: 20.9,
      text: [
        "Runmarö, det är den stora ön till höger. Hit kom August Strindberg och hyrde sommarhus, tre år i rad.",
        "Och varje år fick han leta upp ett nytt. Han lär ha varit en riktigt jobbig hyresgäst. Betalade dåligt, och ville ha posten hämtad i Sandhamn. Varje dag!",
        "Vi är inte framme på ett tag än, så du förstår.",
      ],
    },
    hem: {
      src: '/ombord/linje16/sv/runmaro-hem.mp3', tider: [0.05, 6.96], sek: 17.2,
      text: [
        "Runmarö, det är den stora ön till vänster. Hit kom August Strindberg och hyrde sommarhus, tre år i rad.",
        "Och varje år fick han leta upp ett nytt. Han lär ha varit en riktigt jobbig hyresgäst. Betalade dåligt, och ville ha posten hämtad i Sandhamn. Varje dag!",
      ],
    },
  },
  ryssarna: {
    ut: {
      src: '/ombord/linje16/sv/ryssarna-ut.mp3', tider: [0.05, 6.58, 15.55, 22.41], sek: 33.4,
      text: [
        "Nu ska du få titta ut över det öppna vattnet, Kanholmsfjärden, och tänka bort alla motorbåtar.",
        "Det är en tisdagsmorgon i juli, sjuttonhundranitton. Från norr kommer den ryska flottan. De ror, och de är på väg hit.",
        "Till kvällen är nästan alla gårdar på Runmarö nedbrända. Eknö brinner, och krogen i Sandhamn också.",
        "Men mitt inne på Runmarö finns en sjö, och i sjön en liten ö. Där bodde det en gumma. Dit kom de aldrig, och hon klarade sig. Det berättar de på ön än i dag.",
      ],
    },
    hem: {
      src: '/ombord/linje16/sv/ryssarna-ut.mp3', tider: [0.05, 6.58, 15.55, 22.41], sek: 33.4,
      text: [
        "Nu ska du få titta ut över det öppna vattnet, Kanholmsfjärden, och tänka bort alla motorbåtar.",
        "Det är en tisdagsmorgon i juli, sjuttonhundranitton. Från norr kommer den ryska flottan. De ror, och de är på väg hit.",
        "Till kvällen är nästan alla gårdar på Runmarö nedbrända. Eknö brinner, och krogen i Sandhamn också.",
        "Men mitt inne på Runmarö finns en sjö, och i sjön en liten ö. Där bodde det en gumma. Dit kom de aldrig, och hon klarade sig. Det berättar de på ön än i dag.",
      ],
    },
  },
  kalk: {
    ut: {
      src: '/ombord/linje16/sv/kalk-ut.mp3', tider: [0.05, 4.6], sek: 11.2,
      text: [
        "Har du sett Riddarholmskyrkan inne i stan? Då har du sett en bit av Runmarö.",
        "De bröt kalk på ön redan på tolvhundratalet, och den gick till bygget. Till slottet också, det gamla som brann.",
      ],
    },
    hem: {
      src: '/ombord/linje16/sv/kalk-ut.mp3', tider: [0.05, 4.6], sek: 11.2,
      text: [
        "Har du sett Riddarholmskyrkan inne i stan? Då har du sett en bit av Runmarö.",
        "De bröt kalk på ön redan på tolvhundratalet, och den gick till bygget. Till slottet också, det gamla som brann.",
      ],
    },
  },
  kvinnorna: {
    ut: {
      src: '/ombord/linje16/sv/kvinnorna-ut.mp3', tider: [0.05, 8.12, 10.61], sek: 18.3,
      text: [
        "Vad gör man om lotsarna tar slut, då? Det hände faktiskt i Sandhamn, på artonhundrafemtiotalet eller strax efter. De räckte inte till.",
        "Då gick kvinnorna ut och lotsade.",
        "Det står en enda mening om det, i en gammal minnesbok. En mening! Jag hade velat ha hela boken om dem.",
      ],
    },
    hem: {
      src: '/ombord/linje16/sv/kvinnorna-ut.mp3', tider: [0.05, 8.12, 10.61], sek: 18.3,
      text: [
        "Vad gör man om lotsarna tar slut, då? Det hände faktiskt i Sandhamn, på artonhundrafemtiotalet eller strax efter. De räckte inte till.",
        "Då gick kvinnorna ut och lotsade.",
        "Det står en enda mening om det, i en gammal minnesbok. En mening! Jag hade velat ha hela boken om dem.",
      ],
    },
  },
  strindberg: {
    ut: {
      src: '/ombord/linje16/sv/strindberg-ut.mp3', tider: [0.05, 9.26], sek: 18.7,
      text: [
        "Strindberg igen, men nu är han ung och bor hos en lots i Sandhamn. Så kommer det dit en skeppare som har förlist, och berättar om alltihop.",
        "Strindberg vill inte visa att han skriver upp det. Så han antecknar bakom ryggen, utan att se vad han skriver. Barnen i huset undrade nog vad han höll på med.",
      ],
    },
    hem: {
      src: '/ombord/linje16/sv/strindberg-ut.mp3', tider: [0.05, 9.26], sek: 18.7,
      text: [
        "Strindberg igen, men nu är han ung och bor hos en lots i Sandhamn. Så kommer det dit en skeppare som har förlist, och berättar om alltihop.",
        "Strindberg vill inte visa att han skriver upp det. Så han antecknar bakom ryggen, utan att se vad han skriver. Barnen i huset undrade nog vad han höll på med.",
      ],
    },
  },
  ekno: {
    ut: {
      src: '/ombord/linje16/sv/ekno-hem.mp3', tider: [0.05, 7.65], sek: 11.7,
      text: [
        "Där har du Eknö, till vänster. Sandhamns lotsar bodde här från början, och ute på Sandhamn gick det bara ett par kor.",
        "Ville de se om det kom något fartyg fick de klättra upp i en stor tall.",
      ],
    },
    hem: {
      src: '/ombord/linje16/sv/ekno-ut.mp3', tider: [0.05, 7.48], sek: 11.5,
      text: [
        "Där har du Eknö, till höger. Sandhamns lotsar bodde här från början, och ute på Sandhamn gick det bara ett par kor.",
        "Ville de se om det kom något fartyg fick de klättra upp i en stor tall.",
      ],
    },
  },
  lotsliv: {
    ut: {
      src: '/ombord/linje16/sv/lotsliv-ut.mp3', tider: [0.05, 8.56], sek: 20.6,
      text: [
        "Men det hade sina fördelar att vara lots. Man slapp en del skatt. Och när resten av bygden skulle ut och jaga varg, då slapp man det också.",
        "Och ibland fick man vänta. Artonhundratrettio skulle kronprinsen hem från Ryssland, och lotsen som skulle ta in honom hade varit med på fartyget hela tiden. I fyrtionio dagar.",
      ],
    },
    hem: {
      src: '/ombord/linje16/sv/lotsliv-ut.mp3', tider: [0.05, 8.56], sek: 20.6,
      text: [
        "Men det hade sina fördelar att vara lots. Man slapp en del skatt. Och när resten av bygden skulle ut och jaga varg, då slapp man det också.",
        "Och ibland fick man vänta. Artonhundratrettio skulle kronprinsen hem från Ryssland, och lotsen som skulle ta in honom hade varit med på fartyget hela tiden. I fyrtionio dagar.",
      ],
    },
  },
  sandhamn: {
    ut: {
      src: '/ombord/linje16/sv/sandhamn-ut.mp3', tider: [0.05, 6.58], sek: 17.1,
      text: [
        "Titta framåt nu. Där är Sandhamn. Det stora gula stenhuset vid hamnen, det är tullhuset.",
        "Där satt Elias Sehlstedt och var tullchef i sjutton år. Han skrev visor, och folk älskade dem. Men havet tyckte han inte om. Han kände sig förvisad.",
      ],
    },
    hem: {
      src: '/ombord/linje16/sv/sandhamn-hem.mp3', tider: [0.05, 4.04], sek: 14.6,
      text: [
        "Det stora gula stenhuset vid hamnen, det är tullhuset.",
        "Där satt Elias Sehlstedt och var tullchef i sjutton år. Han skrev visor, och folk älskade dem. Men havet tyckte han inte om. Han kände sig förvisad.",
      ],
    },
  },
  svar: {
    ut: {
      src: '/ombord/linje16/sv/svar-ut.mp3', tider: [0.05, 3.51, 7.42, 16.23, 21.78, 26.52], sek: 29.6,
      text: [
        "Jo, gåtan! Hur hittade man in i mörkret?",
        "Man tände ett ljus i ett av fönstren. I tullhuset där.",
        "Hade de sett ett fartyg på kvällen, så fick ljuset brinna hela natten. Det stod till och med i lotsverkets egen bok, så att sjöfolk skulle veta.",
        "En av dem som skrev om Sandhamn säger att det var ett stearinljus. I ett handfat.",
        "Vilket fönster det var vet jag inte. Men titta gärna när du går förbi.",
        "Tack för sällskapet! Välkommen till Sandhamn.",
      ],
    },
    hem: {
      src: '/ombord/linje16/sv/svar-hem.mp3', tider: [0.05, 3.51, 7.42, 16.23, 21.78], sek: 24.9,
      text: [
        "Jo, gåtan! Hur hittade man in i mörkret?",
        "Man tände ett ljus i ett av fönstren. I tullhuset där.",
        "Hade de sett ett fartyg på kvällen, så fick ljuset brinna hela natten. Det stod till och med i lotsverkets egen bok, så att sjöfolk skulle veta.",
        "En av dem som skrev om Sandhamn säger att det var ett stearinljus. I ett handfat.",
        "Tack för sällskapet! Välkommen till Stavsnäs.",
      ],
    },
  },
  },
  en: {
  hej: {
    ut: {
      src: '/ombord/linje16/en/hej-ut.mp3', tider: [0.05, 3.54], sek: 10.1,
      text: [
        "Hej, and welcome aboard! I am Thorkel.",
        "I talk when there is something to look at. In between I am quiet, so you can enjoy the archipelago in peace.",
      ],
    },
    hem: {
      src: '/ombord/linje16/en/hej-ut.mp3', tider: [0.05, 3.54], sek: 10.1,
      text: [
        "Hej, and welcome aboard! I am Thorkel.",
        "I talk when there is something to look at. In between I am quiet, so you can enjoy the archipelago in peace.",
      ],
    },
  },
  gata: {
    ut: {
      src: '/ombord/linje16/en/gata-ut.mp3', tider: [0.05, 13.11], sek: 15.5,
      text: [
        "But you will get something to think about on the way. Imagine you sail in to Sandhamn, two hundred years ago. It is night, it is pitch dark, and there is no lighthouse inside the harbour. How do you find your way?",
        "I say nothing until we are there.",
      ],
    },
    hem: {
      src: '/ombord/linje16/en/gata-ut.mp3', tider: [0.05, 13.11], sek: 15.5,
      text: [
        "But you will get something to think about on the way. Imagine you sail in to Sandhamn, two hundred years ago. It is night, it is pitch dark, and there is no lighthouse inside the harbour. How do you find your way?",
        "I say nothing until we are there.",
      ],
    },
  },
  berghamn: {
    ut: {
      src: '/ombord/linje16/en/berghamn-ut.mp3', tider: [0.05, 6.51, 11.56, 19.13], sek: 24.3,
      text: [
        "You see the small islands there on your left? On one of them there lived pilots before. Berghamn, it is called.",
        "A pilot, that is the man who climbs aboard and shows the ship the way between the rocks.",
        "But just here it was quite calm at work. One year in the seventeen hundreds there came two ships. In the whole year!",
        "But you had to steer right. One of them hit a rock, and got eight days on water and bread.",
      ],
    },
    hem: {
      src: '/ombord/linje16/en/berghamn-hem.mp3', tider: [0.05, 6.37, 11.42, 18.99], sek: 24.2,
      text: [
        "You see the small islands there on your right? On one of them there lived pilots before. Berghamn, it is called.",
        "A pilot, that is the man who climbs aboard and shows the ship the way between the rocks.",
        "But just here it was quite calm at work. One year in the seventeen hundreds there came two ships. In the whole year!",
        "But you had to steer right. One of them hit a rock, and got eight days on water and bread.",
      ],
    },
  },
  runmaro: {
    ut: {
      src: '/ombord/linje16/en/runmaro-ut.mp3', tider: [0.05, 8.84, 18.67], sek: 21.7,
      text: [
        "Runmarö, that is the big island on your right. August Strindberg, our most famous writer, rented a summer house here, three years in a row.",
        "And every year he had to find a new one. They say he was a really difficult tenant. He paid badly, and he wanted his post fetched from Sandhamn. Every day!",
        "And we are not there for a while yet, so you understand.",
      ],
    },
    hem: {
      src: '/ombord/linje16/en/runmaro-hem.mp3', tider: [0.05, 8.79], sek: 18.3,
      text: [
        "Runmarö, that is the big island on your left. August Strindberg, our most famous writer, rented a summer house here, three years in a row.",
        "And every year he had to find a new one. They say he was a really difficult tenant. He paid badly, and he wanted his post fetched from Sandhamn. Every day!",
      ],
    },
  },
  ryssarna: {
    ut: {
      src: '/ombord/linje16/en/ryssarna-ut.mp3', tider: [0.05, 6.02, 14.47, 21.55], sek: 32.1,
      text: [
        "Now look out over the open water, Kanholmsfjärden, and think away all the motorboats.",
        "It is a Tuesday morning in July, seventeen nineteen. From the north comes the Russian fleet. They are rowing, and they are on their way here.",
        "By evening almost all the farms on Runmarö are burned down. Eknö is burning, and the inn at Sandhamn too.",
        "But in the middle of Runmarö there is a lake, and in the lake a tiny island. An old woman lived there. They never got to her, and she was fine. They still tell that story on the island.",
      ],
    },
    hem: {
      src: '/ombord/linje16/en/ryssarna-ut.mp3', tider: [0.05, 6.02, 14.47, 21.55], sek: 32.1,
      text: [
        "Now look out over the open water, Kanholmsfjärden, and think away all the motorboats.",
        "It is a Tuesday morning in July, seventeen nineteen. From the north comes the Russian fleet. They are rowing, and they are on their way here.",
        "By evening almost all the farms on Runmarö are burned down. Eknö is burning, and the inn at Sandhamn too.",
        "But in the middle of Runmarö there is a lake, and in the lake a tiny island. An old woman lived there. They never got to her, and she was fine. They still tell that story on the island.",
      ],
    },
  },
  kalk: {
    ut: {
      src: '/ombord/linje16/en/kalk-ut.mp3', tider: [0.05, 6.79], sek: 14.4,
      text: [
        "Have you seen Riddarholmen Church in Stockholm, the one with the iron spire? Then you have seen a bit of Runmarö.",
        "They dug limestone here already in the twelve hundreds, and it went into the church. Into the royal castle too, the old one that burned.",
      ],
    },
    hem: {
      src: '/ombord/linje16/en/kalk-ut.mp3', tider: [0.05, 6.79], sek: 14.4,
      text: [
        "Have you seen Riddarholmen Church in Stockholm, the one with the iron spire? Then you have seen a bit of Runmarö.",
        "They dug limestone here already in the twelve hundreds, and it went into the church. Into the royal castle too, the old one that burned.",
      ],
    },
  },
  kvinnorna: {
    ut: {
      src: '/ombord/linje16/en/kvinnorna-ut.mp3', tider: [0.05, 8.33, 10.8], sek: 17.3,
      text: [
        "So what do you do if you run out of pilots? It really happened in Sandhamn, in the eighteen fifties or a little later. There were not enough of them.",
        "Then the women went out and did it.",
        "There is one single sentence about it, in an old book. One sentence! I would have liked the whole book about them.",
      ],
    },
    hem: {
      src: '/ombord/linje16/en/kvinnorna-ut.mp3', tider: [0.05, 8.33, 10.8], sek: 17.3,
      text: [
        "So what do you do if you run out of pilots? It really happened in Sandhamn, in the eighteen fifties or a little later. There were not enough of them.",
        "Then the women went out and did it.",
        "There is one single sentence about it, in an old book. One sentence! I would have liked the whole book about them.",
      ],
    },
  },
  strindberg: {
    ut: {
      src: '/ombord/linje16/en/strindberg-ut.mp3', tider: [0.05, 9.49], sek: 18.9,
      text: [
        "Strindberg again, but now he is young and lives with a pilot in Sandhamn. Then a skipper comes to the house. He has lost his ship, and he tells them everything.",
        "Strindberg does not want to show that he is writing it down. So he takes notes behind his back, without seeing what he writes. The children in the house must have wondered what he was doing.",
      ],
    },
    hem: {
      src: '/ombord/linje16/en/strindberg-ut.mp3', tider: [0.05, 9.49], sek: 18.9,
      text: [
        "Strindberg again, but now he is young and lives with a pilot in Sandhamn. Then a skipper comes to the house. He has lost his ship, and he tells them everything.",
        "Strindberg does not want to show that he is writing it down. So he takes notes behind his back, without seeing what he writes. The children in the house must have wondered what he was doing.",
      ],
    },
  },
  ekno: {
    ut: {
      src: '/ombord/linje16/en/ekno-hem.mp3', tider: [0.05, 7.46], sek: 11.5,
      text: [
        "There you have Eknö, on your left. The Sandhamn pilots lived here at first, and out on Sandhamn there were only a couple of cows.",
        "If they wanted to see if a ship was coming, they had to climb a big pine tree.",
      ],
    },
    hem: {
      src: '/ombord/linje16/en/ekno-ut.mp3', tider: [0.05, 7.44], sek: 11.5,
      text: [
        "There you have Eknö, on your right. The Sandhamn pilots lived here at first, and out on Sandhamn there were only a couple of cows.",
        "If they wanted to see if a ship was coming, they had to climb a big pine tree.",
      ],
    },
  },
  lotsliv: {
    ut: {
      src: '/ombord/linje16/en/lotsliv-ut.mp3', tider: [0.05, 7.55], sek: 18.1,
      text: [
        "But it was not bad to be a pilot. You paid less tax. And when all the others had to go out and hunt wolves, you did not have to do that either.",
        "And sometimes you had to wait. In eighteen thirty the crown prince was going home from Russia, and the pilot who would take him in had been on the ship the whole time. For forty nine days.",
      ],
    },
    hem: {
      src: '/ombord/linje16/en/lotsliv-ut.mp3', tider: [0.05, 7.55], sek: 18.1,
      text: [
        "But it was not bad to be a pilot. You paid less tax. And when all the others had to go out and hunt wolves, you did not have to do that either.",
        "And sometimes you had to wait. In eighteen thirty the crown prince was going home from Russia, and the pilot who would take him in had been on the ship the whole time. For forty nine days.",
      ],
    },
  },
  sandhamn: {
    ut: {
      src: '/ombord/linje16/en/sandhamn-ut.mp3', tider: [0.05, 6.64], sek: 17.7,
      text: [
        "Look ahead now. There is Sandhamn. The big yellow stone house by the harbour, that is the old customs house.",
        "Elias Sehlstedt sat there, and was head of the customs for seventeen years. He wrote songs, and people loved them. But the sea, he did not like it. He felt like he had been sent away.",
      ],
    },
    hem: {
      src: '/ombord/linje16/en/sandhamn-hem.mp3', tider: [0.05, 4.28], sek: 15.3,
      text: [
        "The big yellow stone house by the harbour, that is the old customs house.",
        "Elias Sehlstedt sat there, and was head of the customs for seventeen years. He wrote songs, and people loved them. But the sea, he did not like it. He felt like he had been sent away.",
      ],
    },
  },
  svar: {
    ut: {
      src: '/ombord/linje16/en/svar-ut.mp3', tider: [0.05, 3.58, 7.94, 16.98, 22.71, 27.46], sek: 30.1,
      text: [
        "Yes, the riddle! How did they find the way in the dark?",
        "They lit a candle in one of the windows. In the customs house there.",
        "If they had seen a ship in the evening, the light had to burn all night. It was even written in the official book of lighthouses, so that sailors would know.",
        "One of the people who wrote about Sandhamn says it was a normal candle. In a wash basin.",
        "Which window it was, I do not know. But have a look when you walk past.",
        "Tack for the company! Welcome to Sandhamn.",
      ],
    },
    hem: {
      src: '/ombord/linje16/en/svar-hem.mp3', tider: [0.05, 3.58, 7.94, 16.98, 22.71], sek: 25.6,
      text: [
        "Yes, the riddle! How did they find the way in the dark?",
        "They lit a candle in one of the windows. In the customs house there.",
        "If they had seen a ship in the evening, the light had to burn all night. It was even written in the official book of lighthouses, so that sailors would know.",
        "One of the people who wrote about Sandhamn says it was a normal candle. In a wash basin.",
        "Tack for the company! Welcome to Stavsnäs.",
      ],
    },
  },
  },
  de: {
  hej: {
    ut: {
      src: '/ombord/linje16/de/hej-ut.mp3', tider: [0.05, 3.76], sek: 9.8,
      text: [
        "Hej, und herzlich willkommen an Bord! Ich bin Thorkel.",
        "Ich melde mich, wenn es etwas zu sehen gibt. Dazwischen bin ich still, dann kannst du in Ruhe die Schären genießen.",
      ],
    },
    hem: {
      src: '/ombord/linje16/de/hej-ut.mp3', tider: [0.05, 3.76], sek: 9.8,
      text: [
        "Hej, und herzlich willkommen an Bord! Ich bin Thorkel.",
        "Ich melde mich, wenn es etwas zu sehen gibt. Dazwischen bin ich still, dann kannst du in Ruhe die Schären genießen.",
      ],
    },
  },
  gata: {
    ut: {
      src: '/ombord/linje16/de/gata-ut.mp3', tider: [0.05, 13.97], sek: 16.3,
      text: [
        "Aber du bekommst etwas zum Nachdenken mit auf den Weg. Stell dir vor, du segelst nach Sandhamn, vor zweihundert Jahren. Es ist Nacht, es ist stockdunkel, und drinnen im Hafen gibt es keinen Leuchtturm. Wie findest du den Weg?",
        "Ich sage nichts, bis wir da sind.",
      ],
    },
    hem: {
      src: '/ombord/linje16/de/gata-ut.mp3', tider: [0.05, 13.97], sek: 16.3,
      text: [
        "Aber du bekommst etwas zum Nachdenken mit auf den Weg. Stell dir vor, du segelst nach Sandhamn, vor zweihundert Jahren. Es ist Nacht, es ist stockdunkel, und drinnen im Hafen gibt es keinen Leuchtturm. Wie findest du den Weg?",
        "Ich sage nichts, bis wir da sind.",
      ],
    },
  },
  berghamn: {
    ut: {
      src: '/ombord/linje16/de/berghamn-ut.mp3', tider: [0.05, 6.34, 12.09, 19.79], sek: 26.5,
      text: [
        "Siehst du die kleinen Inseln da links? Auf einer davon haben früher Lotsen gewohnt. Berghamn heißt sie.",
        "Ein Lotse, das ist der Mann, der an Bord klettert und dem Schiff den Weg zwischen den Felsen zeigt.",
        "Nur war hier nicht besonders viel los. In einem Jahr, im achtzehnten Jahrhundert, kamen zwei Schiffe. Im ganzen Jahr!",
        "Aber man musste richtig steuern. Einer von ihnen ist auf Grund gelaufen, und bekam acht Tage Wasser und Brot.",
      ],
    },
    hem: {
      src: '/ombord/linje16/de/berghamn-hem.mp3', tider: [0.05, 6.23, 11.98, 19.68], sek: 26.4,
      text: [
        "Siehst du die kleinen Inseln da rechts? Auf einer davon haben früher Lotsen gewohnt. Berghamn heißt sie.",
        "Ein Lotse, das ist der Mann, der an Bord klettert und dem Schiff den Weg zwischen den Felsen zeigt.",
        "Nur war hier nicht besonders viel los. In einem Jahr, im achtzehnten Jahrhundert, kamen zwei Schiffe. Im ganzen Jahr!",
        "Aber man musste richtig steuern. Einer von ihnen ist auf Grund gelaufen, und bekam acht Tage Wasser und Brot.",
      ],
    },
  },
  runmaro: {
    ut: {
      src: '/ombord/linje16/de/runmaro-ut.mp3', tider: [0.05, 9.46, 20.31], sek: 24.0,
      text: [
        "Runmarö, das ist die große Insel rechts. August Strindberg, unser berühmtester Schriftsteller, hat hier ein Sommerhaus gemietet, drei Jahre hintereinander.",
        "Und jedes Jahr musste er sich ein neues suchen. Er soll ein ziemlich schwieriger Mieter gewesen sein. Er hat schlecht bezahlt, und seine Post wollte er aus Sandhamn geholt haben. Jeden Tag!",
        "Und wir sind noch eine ganze Weile nicht da, nur damit du es weißt.",
      ],
    },
    hem: {
      src: '/ombord/linje16/de/runmaro-hem.mp3', tider: [0.05, 9.36], sek: 19.9,
      text: [
        "Runmarö, das ist die große Insel links. August Strindberg, unser berühmtester Schriftsteller, hat hier ein Sommerhaus gemietet, drei Jahre hintereinander.",
        "Und jedes Jahr musste er sich ein neues suchen. Er soll ein ziemlich schwieriger Mieter gewesen sein. Er hat schlecht bezahlt, und seine Post wollte er aus Sandhamn geholt haben. Jeden Tag!",
      ],
    },
  },
  ryssarna: {
    ut: {
      src: '/ombord/linje16/de/ryssarna-ut.mp3', tider: [0.05, 6.65, 15.28, 22.23], sek: 35.4,
      text: [
        "Jetzt schau mal hinaus auf das offene Wasser, Kanholmsfjärden, und denk dir alle Motorboote weg.",
        "Es ist ein Dienstagmorgen im Juli, siebzehnhundertneunzehn. Von Norden kommt die russische Flotte. Sie rudern, und sie sind auf dem Weg hierher.",
        "Am Abend sind fast alle Höfe auf Runmarö niedergebrannt. Eknö brennt, und das Wirtshaus in Sandhamn auch.",
        "Aber mitten auf Runmarö gibt es einen See, und in dem See eine winzige Insel. Da wohnte eine alte Frau. Dorthin sind sie nie gekommen, und ihr ist nichts passiert. Das erzählt man sich auf der Insel bis heute.",
      ],
    },
    hem: {
      src: '/ombord/linje16/de/ryssarna-ut.mp3', tider: [0.05, 6.65, 15.28, 22.23], sek: 35.4,
      text: [
        "Jetzt schau mal hinaus auf das offene Wasser, Kanholmsfjärden, und denk dir alle Motorboote weg.",
        "Es ist ein Dienstagmorgen im Juli, siebzehnhundertneunzehn. Von Norden kommt die russische Flotte. Sie rudern, und sie sind auf dem Weg hierher.",
        "Am Abend sind fast alle Höfe auf Runmarö niedergebrannt. Eknö brennt, und das Wirtshaus in Sandhamn auch.",
        "Aber mitten auf Runmarö gibt es einen See, und in dem See eine winzige Insel. Da wohnte eine alte Frau. Dorthin sind sie nie gekommen, und ihr ist nichts passiert. Das erzählt man sich auf der Insel bis heute.",
      ],
    },
  },
  kalk: {
    ut: {
      src: '/ombord/linje16/de/kalk-ut.mp3', tider: [0.05, 6.85], sek: 14.6,
      text: [
        "Hast du die Riddarholmskirche in Stockholm gesehen, die mit der Spitze aus Eisen? Dann hast du ein Stück Runmarö gesehen.",
        "Hier hat man schon im dreizehnten Jahrhundert Kalk abgebaut, und der ging in die Kirche. Und ins Schloss, in das alte, das abgebrannt ist.",
      ],
    },
    hem: {
      src: '/ombord/linje16/de/kalk-ut.mp3', tider: [0.05, 6.85], sek: 14.6,
      text: [
        "Hast du die Riddarholmskirche in Stockholm gesehen, die mit der Spitze aus Eisen? Dann hast du ein Stück Runmarö gesehen.",
        "Hier hat man schon im dreizehnten Jahrhundert Kalk abgebaut, und der ging in die Kirche. Und ins Schloss, in das alte, das abgebrannt ist.",
      ],
    },
  },
  kvinnorna: {
    ut: {
      src: '/ombord/linje16/de/kvinnorna-ut.mp3', tider: [0.05, 9.46, 12.89], sek: 19.4,
      text: [
        "Und was macht man, wenn die Lotsen ausgehen? Das ist in Sandhamn wirklich passiert, in den achtzehnhundertfünfziger Jahren oder kurz danach. Es waren einfach zu wenige.",
        "Da sind die Frauen hinausgefahren und haben gelotst.",
        "Darüber gibt es einen einzigen Satz, in einem alten Buch. Einen Satz! Ich hätte gern das ganze Buch über sie.",
      ],
    },
    hem: {
      src: '/ombord/linje16/de/kvinnorna-ut.mp3', tider: [0.05, 9.46, 12.89], sek: 19.4,
      text: [
        "Und was macht man, wenn die Lotsen ausgehen? Das ist in Sandhamn wirklich passiert, in den achtzehnhundertfünfziger Jahren oder kurz danach. Es waren einfach zu wenige.",
        "Da sind die Frauen hinausgefahren und haben gelotst.",
        "Darüber gibt es einen einzigen Satz, in einem alten Buch. Einen Satz! Ich hätte gern das ganze Buch über sie.",
      ],
    },
  },
  strindberg: {
    ut: {
      src: '/ombord/linje16/de/strindberg-ut.mp3', tider: [0.05, 9.91], sek: 19.1,
      text: [
        "Noch mal Strindberg, aber jetzt ist er jung und wohnt bei einem Lotsen in Sandhamn. Da kommt ein Kapitän ins Haus. Er hat sein Schiff verloren, und er erzählt alles.",
        "Strindberg will nicht zeigen, dass er mitschreibt. Also schreibt er hinter dem Rücken, ohne zu sehen, was er schreibt. Die Kinder im Haus haben sich bestimmt gewundert, was er da macht.",
      ],
    },
    hem: {
      src: '/ombord/linje16/de/strindberg-ut.mp3', tider: [0.05, 9.91], sek: 19.1,
      text: [
        "Noch mal Strindberg, aber jetzt ist er jung und wohnt bei einem Lotsen in Sandhamn. Da kommt ein Kapitän ins Haus. Er hat sein Schiff verloren, und er erzählt alles.",
        "Strindberg will nicht zeigen, dass er mitschreibt. Also schreibt er hinter dem Rücken, ohne zu sehen, was er schreibt. Die Kinder im Haus haben sich bestimmt gewundert, was er da macht.",
      ],
    },
  },
  ekno: {
    ut: {
      src: '/ombord/linje16/de/ekno-hem.mp3', tider: [0.05, 7.9], sek: 12.1,
      text: [
        "Da hast du Eknö, links. Hier haben die Lotsen von Sandhamn am Anfang gewohnt, und draußen auf Sandhamn standen nur ein paar Kühe.",
        "Wenn sie sehen wollten, ob ein Schiff kommt, mussten sie auf eine hohe Kiefer klettern.",
      ],
    },
    hem: {
      src: '/ombord/linje16/de/ekno-ut.mp3', tider: [0.05, 7.89], sek: 12.1,
      text: [
        "Da hast du Eknö, rechts. Hier haben die Lotsen von Sandhamn am Anfang gewohnt, und draußen auf Sandhamn standen nur ein paar Kühe.",
        "Wenn sie sehen wollten, ob ein Schiff kommt, mussten sie auf eine hohe Kiefer klettern.",
      ],
    },
  },
  lotsliv: {
    ut: {
      src: '/ombord/linje16/de/lotsliv-ut.mp3', tider: [0.05, 8.68], sek: 20.6,
      text: [
        "Aber Lotse sein hatte auch Vorteile. Man zahlte weniger Steuern. Und wenn alle anderen hinausmussten, um Wölfe zu jagen, musste man auch da nicht mit.",
        "Und manchmal musste man warten. Achtzehnhundertdreißig wollte der Kronprinz aus Russland nach Hause, und der Lotse, der ihn hereinbringen sollte, war die ganze Zeit mit auf dem Schiff gewesen. Neunundvierzig Tage lang.",
      ],
    },
    hem: {
      src: '/ombord/linje16/de/lotsliv-ut.mp3', tider: [0.05, 8.68], sek: 20.6,
      text: [
        "Aber Lotse sein hatte auch Vorteile. Man zahlte weniger Steuern. Und wenn alle anderen hinausmussten, um Wölfe zu jagen, musste man auch da nicht mit.",
        "Und manchmal musste man warten. Achtzehnhundertdreißig wollte der Kronprinz aus Russland nach Hause, und der Lotse, der ihn hereinbringen sollte, war die ganze Zeit mit auf dem Schiff gewesen. Neunundvierzig Tage lang.",
      ],
    },
  },
  sandhamn: {
    ut: {
      src: '/ombord/linje16/de/sandhamn-ut.mp3', tider: [0.05, 6.82], sek: 19.1,
      text: [
        "Jetzt schau nach vorn. Da ist Sandhamn. Das große gelbe Steinhaus am Hafen, das ist das alte Zollhaus.",
        "Da saß Elias Sehlstedt, siebzehn Jahre lang, als Chef vom Zoll. Er hat Lieder geschrieben, und die Leute haben sie geliebt. Aber das Meer, das mochte er nicht. Er kam sich vor wie verbannt.",
      ],
    },
    hem: {
      src: '/ombord/linje16/de/sandhamn-hem.mp3', tider: [0.05, 4.32], sek: 16.6,
      text: [
        "Das große gelbe Steinhaus am Hafen, das ist das alte Zollhaus.",
        "Da saß Elias Sehlstedt, siebzehn Jahre lang, als Chef vom Zoll. Er hat Lieder geschrieben, und die Leute haben sie geliebt. Aber das Meer, das mochte er nicht. Er kam sich vor wie verbannt.",
      ],
    },
  },
  svar: {
    ut: {
      src: '/ombord/linje16/de/svar-ut.mp3', tider: [0.05, 4.44, 8.36, 17.35, 23.47, 27.93], sek: 30.7,
      text: [
        "Ach ja, das Rätsel! Wie hat man im Dunkeln den Weg gefunden?",
        "Man hat ein Licht in eins der Fenster gestellt. Im Zollhaus da.",
        "Hatte man am Abend ein Schiff gesehen, dann musste das Licht die ganze Nacht brennen. Das stand sogar im amtlichen Buch der Leuchttürme, damit die Seeleute Bescheid wussten.",
        "Eine, die über Sandhamn geschrieben hat, sagt, es war eine ganz normale Kerze. In einer Waschschüssel.",
        "Welches Fenster es war, weiß ich nicht. Aber schau mal hin, wenn du vorbeigehst.",
        "Tack für die Gesellschaft! Willkommen in Sandhamn.",
      ],
    },
    hem: {
      src: '/ombord/linje16/de/svar-hem.mp3', tider: [0.05, 4.44, 8.36, 17.35, 23.47], sek: 26.4,
      text: [
        "Ach ja, das Rätsel! Wie hat man im Dunkeln den Weg gefunden?",
        "Man hat ein Licht in eins der Fenster gestellt. Im Zollhaus da.",
        "Hatte man am Abend ein Schiff gesehen, dann musste das Licht die ganze Nacht brennen. Das stand sogar im amtlichen Buch der Leuchttürme, damit die Seeleute Bescheid wussten.",
        "Eine, die über Sandhamn geschrieben hat, sagt, es war eine ganz normale Kerze. In einer Waschschüssel.",
        "Tack für die Gesellschaft! Willkommen in Stavsnäs.",
      ],
    },
  },
  },
}
