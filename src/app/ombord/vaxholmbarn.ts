/**
 * Barnspåret till Vaxholm på svenska: text och ljud, gjort från de klippta inspelningarna (klipp-sv-barn.json, 2026-12-30). Texten är exakt den som läses in,
 * med höger och vänster utskrivet för varje håll. Ändra inte texten utan en ny inspelning.
 */
import type { Riktning } from './data'
import type { Inspelat } from './linje16ljud'

export const VAXHOLM_BARN: Record<string, Record<Riktning, Inspelat>> = {
  hej: {
    ut: {
      src: '/ombord/sv-barn/hej-ut.mp3', tider: [0.05, 2.84, 5.81, 6.99, 7.59, 12.15], sek: 15.6,
      text: [
        "Hej och hjärtligt välkommen ombord! Thorkel heter jag, och jag behöver en spanare.",
        "Är det du?",
        "Bra! När du ser det jag letar efter trycker du på knappen, så får du en stämpel. Däremellan är jag tyst, så du kan spana i lugn och ro.",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/hej-ut.mp3', tider: [0.05, 2.84, 5.81, 6.99, 7.59, 12.15], sek: 15.6,
      text: [
        "Hej och hjärtligt välkommen ombord! Thorkel heter jag, och jag behöver en spanare.",
        "Är det du?",
        "Bra! När du ser det jag letar efter trycker du på knappen, så får du en stämpel. Däremellan är jag tyst, så du kan spana i lugn och ro.",
      ],
    },
  },
  gata: {
    ut: {
      src: '/ombord/sv-barn/gata-ut.mp3', tider: [0.05, 2.1, 5.87, 7.72], sek: 11.2,
      text: [
        "Men först en gåta. Hur låser man en hel stad, om den ligger vid havet?",
        "Det finns ju ingen dörr! Du får tre ledtrådar på vägen, så håll öronen öppna.",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/gata-ut.mp3', tider: [0.05, 2.1, 5.87, 7.72], sek: 11.2,
      text: [
        "Men först en gåta. Hur låser man en hel stad, om den ligger vid havet?",
        "Det finns ju ingen dörr! Du får tre ledtrådar på vägen, så håll öronen öppna.",
      ],
    },
  },
  kastell: {
    ut: {
      src: '/ombord/sv-barn/kastell-ut.mp3', tider: [0.05, 1.45, 3.4, 5.26, 6.44, 10.3], sek: 12.3,
      text: [
        "Spana till vänster! Ett rött slott med ett torn. Vad är det som sitter på toppen?",
        "En flagga, ja. Där har det hissats flagga i mer än trehundra år.",
        "Inte samma flagga, hoppas jag.",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/kastell-hem.mp3', tider: [0.05, 1.43, 3.39, 5.29, 6.47, 10.33], sek: 12.3,
      text: [
        "Spana till höger! Ett rött slott med ett torn. Vad är det som sitter på toppen?",
        "En flagga, ja. Där har det hissats flagga i mer än trehundra år.",
        "Inte samma flagga, hoppas jag.",
      ],
    },
  },
  beck: {
    ut: {
      src: '/ombord/sv-barn/beck-ut.mp3', tider: [0.05, 1.95, 4.64, 6.23, 8.23, 11.36, 12.96], sek: 16.1,
      text: [
        "Ser du varvet till vänster? Dit får båtar åka när de har gått sönder.",
        "Och håll för näsan! Förr kokade de beck här. Det är svart och kladdigt, och det stank.",
        "Nu kommer en ledtråd. Vad kan man göra med ett gammalt skepp som ingen vill ha?",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/beck-hem.mp3', tider: [0.05, 1.72, 4.35, 5.94, 7.94, 11.07, 12.67], sek: 15.8,
      text: [
        "Ser du varvet till höger? Dit får båtar åka när de har gått sönder.",
        "Och håll för näsan! Förr kokade de beck här. Det är svart och kladdigt, och det stank.",
        "Nu kommer en ledtråd. Vad kan man göra med ett gammalt skepp som ingen vill ha?",
      ],
    },
  },
  waldemar: {
    ut: {
      src: '/ombord/sv-barn/waldemar-ut.mp3', tider: [0.05, 2.53, 3.66, 6.18, 10.13], sek: 11.5,
      text: [
        "Leta efter en väderkvarn till vänster. Hittar du den?",
        "I slottet bredvid bodde en prins. Hans pappa var kung, men själv ville han hellre måla tavlor.",
        "Så det gjorde han.",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/waldemar-hem.mp3', tider: [0.05, 2.51, 3.65, 6.17, 10.12], sek: 11.5,
      text: [
        "Leta efter en väderkvarn till höger. Hittar du den?",
        "I slottet bredvid bodde en prins. Hans pappa var kung, men själv ville han hellre måla tavlor.",
        "Så det gjorde han.",
      ],
    },
  },
  finnboda: {
    ut: {
      src: '/ombord/sv-barn/finnboda-ut.mp3', tider: [0.05, 2.98, 4.55, 8.49, 10.48, 11.69, 13.99], sek: 16.1,
      text: [
        "Under berget till höger byggde de fartyg förr. Riktigt stora.",
        "Så stora att de inte fick plats i Slussen, inne i stan! Då fick hela varvet flytta hit.",
        "Nu bor det folk där. Hur många balkonger hinner du räkna? Klara, färdiga, gå!",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/finnboda-hem.mp3', tider: [0.05, 3.32, 4.89, 8.84, 10.82, 12.02, 14.33], sek: 16.4,
      text: [
        "Under berget till vänster byggde de fartyg förr. Riktigt stora.",
        "Så stora att de inte fick plats i Slussen, inne i stan! Då fick hela varvet flytta hit.",
        "Nu bor det folk där. Hur många balkonger hinner du räkna? Klara, färdiga, gå!",
      ],
    },
  },
  kvarn: {
    ut: {
      src: '/ombord/sv-barn/kvarn-ut.mp3', tider: [0.05, 2.8, 4.35, 5.94, 8.84], sek: 9.7,
      text: [
        "De höga husen till höger, det är en kvarn. En jättestor en. Där malde de mjöl.",
        "Och på andra sidan ön ligger ett skepp. På botten.",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/kvarn-hem.mp3', tider: [0.05, 3.01, 4.56, 6.13, 9.03], sek: 9.9,
      text: [
        "De höga husen till vänster, det är en kvarn. En jättestor en. Där malde de mjöl.",
        "Och på andra sidan ön ligger ett skepp. På botten.",
      ],
    },
  },
  blockhus: {
    ut: {
      src: '/ombord/sv-barn/blockhus-ut.mp3', tider: [0.05, 3.31, 6.87, 8.58, 11.52], sek: 14.2,
      text: [
        "Hittar du ett gult hus till vänster, nere vid vattnet? Kom man hit med båt förr i tiden, så var det där tullen låg.",
        "Här får du en ledtråd. För länge sen stod det ett försvarshus här. De var rädda för vem som kunde komma från havet.",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/blockhus-hem.mp3', tider: [0.05, 3.28, 6.84, 8.55, 11.49], sek: 14.2,
      text: [
        "Hittar du ett gult hus till höger, nere vid vattnet? Kom man hit med båt förr i tiden, så var det där tullen låg.",
        "Här får du en ledtråd. För länge sen stod det ett försvarshus här. De var rädda för vem som kunde komma från havet.",
      ],
    },
  },
  milles: {
    ut: {
      src: '/ombord/sv-barn/milles-ut.mp3', tider: [0.05, 1.78, 5.3, 7.49], sek: 8.4,
      text: [
        "Titta högt upp till höger! En jättehög båge, och längst ut står det någon.",
        "Det är Gud, faktiskt. Vinka!",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/milles-hem.mp3', tider: [0.05, 1.86, 5.35, 7.54], sek: 8.5,
      text: [
        "Titta högt upp till vänster! En jättehög båge, och längst ut står det någon.",
        "Det är Gud, faktiskt. Vinka!",
      ],
    },
  },
  fjader: {
    ut: {
      src: '/ombord/sv-barn/fjader-ut.mp3', tider: [0.05, 3.55, 6.69, 7.78], sek: 9.9,
      text: [
        "De röda husen till vänster, det är Fjäderholmarna.",
        "En gång var det förbjudet att gå i land där.",
        "Men inte nu längre. På sommaren är det bara att hoppa av.",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/fjader-hem.mp3', tider: [0.05, 3.24, 6.38, 7.47], sek: 9.6,
      text: [
        "De röda husen till höger, det är Fjäderholmarna.",
        "En gång var det förbjudet att gå i land där.",
        "Men inte nu längre. På sommaren är det bara att hoppa av.",
      ],
    },
  },
  oar: {
    ut: {
      src: '/ombord/sv-barn/oar-ut.mp3', tider: [0.05, 2.83, 4.36, 6.15], sek: 12.1,
      text: [
        "Gissa hur många öar det finns i skärgården. Säg en siffra högt!",
        "Över trettiotusen! Räknar du en ö i sekunden, utan att äta eller sova, så är du klar om mer än åtta timmar.",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/oar-ut.mp3', tider: [0.05, 2.83, 4.36, 6.15], sek: 12.1,
      text: [
        "Gissa hur många öar det finns i skärgården. Säg en siffra högt!",
        "Över trettiotusen! Räknar du en ö i sekunden, utan att äta eller sova, så är du klar om mer än åtta timmar.",
      ],
    },
  },
  hasselud: {
    ut: {
      src: '/ombord/sv-barn/hasselud-ut.mp3', tider: [0.05, 4.36, 5.35, 7.19, 8.56, 10.39], sek: 11.4,
      text: [
        "Uppe i skogen till höger gömmer sig ett långt, mörkt hus. Ser du det?",
        "Vad tror du att det var från början? Ett spökhus?",
        "Nej, en skola. För vuxna!",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/hasselud-hem.mp3', tider: [0.05, 4.41, 5.39, 7.23, 8.6, 10.43], sek: 11.4,
      text: [
        "Uppe i skogen till vänster gömmer sig ett långt, mörkt hus. Ser du det?",
        "Vad tror du att det var från början? Ett spökhus?",
        "Nej, en skola. För vuxna!",
      ],
    },
  },
  semafor: {
    ut: {
      src: '/ombord/sv-barn/semafor-ut.mp3', tider: [0.05, 3.24, 5.06, 8.62, 10.54], sek: 11.1,
      text: [
        "Titta efter en rund skylt, längst ut på bryggan. Den kallas semafor.",
        "Vill man åka med så fäller man upp den, och då stannar båten.",
        "Säg semafor tre gånger. Fort!",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/semafor-ut.mp3', tider: [0.05, 3.24, 5.06, 8.62, 10.54], sek: 11.1,
      text: [
        "Titta efter en rund skylt, längst ut på bryggan. Den kallas semafor.",
        "Vill man åka med så fäller man upp den, och då stannar båten.",
        "Säg semafor tre gånger. Fort!",
      ],
    },
  },
  gashaga: {
    ut: {
      src: '/ombord/sv-barn/gashaga-ut.mp3', tider: [0.05, 4.46, 8.76, 10.81], sek: 11.5,
      text: [
        "De ljusa husen till vänster, precis vid vattnet, det är Gåshaga.",
        "Förr låg det små stugor här, och folk odlade sin egen potatis.",
        "Några gäss ser jag inte. Gör du?",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/gashaga-hem.mp3', tider: [0.05, 4.34, 8.64, 10.69], sek: 11.3,
      text: [
        "De ljusa husen till höger, precis vid vattnet, det är Gåshaga.",
        "Förr låg det små stugor här, och folk odlade sin egen potatis.",
        "Några gäss ser jag inte. Gör du?",
      ],
    },
  },
  stromming: {
    ut: {
      src: '/ombord/sv-barn/stromming-ut.mp3', tider: [0.05, 3.71, 5.18, 7, 7.59, 8.62, 9.77], sek: 11.2,
      text: [
        "Förr rodde fiskarna hela vägen in till Stockholm med sin fisk. Varje morgon!",
        "Kom, så provar vi. Ro! Ett, två. Ett, två.",
        "Är du trött redan?",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/stromming-ut.mp3', tider: [0.05, 3.71, 5.18, 7, 7.59, 8.62, 9.77], sek: 11.2,
      text: [
        "Förr rodde fiskarna hela vägen in till Stockholm med sin fisk. Varje morgon!",
        "Kom, så provar vi. Ro! Ett, två. Ett, två.",
        "Är du trött redan?",
      ],
    },
  },
  hoggarn: {
    ut: {
      src: '/ombord/sv-barn/hoggarn-ut.mp3', tider: [0.05, 2.5, 4.65, 7.59], sek: 9.6,
      text: [
        "Vad är det för stora runda burkar till höger? Jo, i dem hade man olja.",
        "Och folk bodde där, mitt bland burkarna! De hade till och med en egen skola.",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/hoggarn-hem.mp3', tider: [0.05, 2.82, 4.97, 7.91], sek: 9.9,
      text: [
        "Vad är det för stora runda burkar till vänster? Jo, i dem hade man olja.",
        "Och folk bodde där, mitt bland burkarna! De hade till och med en egen skola.",
      ],
    },
  },
  orn: {
    ut: {
      src: '/ombord/sv-barn/orn-ut.mp3', tider: [0.05, 1.67, 3.07, 5.05, 8.67], sek: 9.6,
      text: [
        "Nu måste vi vara tysta. Titta upp i himlen. Här bor havsörnen.",
        "Kommer det en jättestor fågel, så säg ingenting. Peka bara.",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/orn-ut.mp3', tider: [0.05, 1.67, 3.07, 5.05, 8.67], sek: 9.6,
      text: [
        "Nu måste vi vara tysta. Titta upp i himlen. Här bor havsörnen.",
        "Kommer det en jättestor fågel, så säg ingenting. Peka bara.",
      ],
    },
  },
  hallander: {
    ut: {
      src: '/ombord/sv-barn/hallander-ut.mp3', tider: [0.05, 5.2, 7.26, 9.45, 10.26, 11.15, 12.5, 14.06], sek: 15.6,
      text: [
        "Det var en gång en kapten som skröt om att hans båt var snabbast av alla.",
        "Då byggde några andra en racerbåt. Och här ute körde de runt honom. Ett varv! Två varv! Tre varv!",
        "Så berättas det i alla fall. Och så vinkade de hejdå.",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/hallander-ut.mp3', tider: [0.05, 5.2, 7.26, 9.45, 10.26, 11.15, 12.5, 14.06], sek: 15.6,
      text: [
        "Det var en gång en kapten som skröt om att hans båt var snabbast av alla.",
        "Då byggde några andra en racerbåt. Och här ute körde de runt honom. Ett varv! Två varv! Tre varv!",
        "Så berättas det i alla fall. Och så vinkade de hejdå.",
      ],
    },
  },
  bad: {
    ut: {
      src: '/ombord/sv-barn/bad-ut.mp3', tider: [0.05, 3.19, 4.64, 6], sek: 7.1,
      text: [
        "För länge sen åkte folk till Vaxholm för att bada. I gyttja!",
        "Det är som lera. Skulle du våga?",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/bad-ut.mp3', tider: [0.05, 3.19, 4.64, 6], sek: 7.1,
      text: [
        "För länge sen åkte folk till Vaxholm för att bada. I gyttja!",
        "Det är som lera. Skulle du våga?",
      ],
    },
  },
  tynningo: {
    ut: {
      src: '/ombord/sv-barn/tynningo-ut.mp3', tider: [0.05, 2.93, 5.47, 9.61, 10.23, 11.35, 13.89], sek: 17.3,
      text: [
        "Ön med all skog till höger heter Tynningö. Leta efter gamla sommarhus på klipporna.",
        "Förr fanns det ett tjugotal bryggor här, som ångbåten kunde stanna vid. Tut! Tut!",
        "Och så en ledtråd till dig, spanare. Vad händer med en sten, om du släpper den i vattnet?",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/tynningo-hem.mp3', tider: [0.05, 3.11, 5.7, 9.84, 10.46, 11.58, 14.12], sek: 17.6,
      text: [
        "Ön med all skog till vänster heter Tynningö. Leta efter gamla sommarhus på klipporna.",
        "Förr fanns det ett tjugotal bryggor här, som ångbåten kunde stanna vid. Tut! Tut!",
        "Och så en ledtråd till dig, spanare. Vad händer med en sten, om du släpper den i vattnet?",
      ],
    },
  },
  vaxholm: {
    ut: {
      src: '/ombord/sv-barn/vaxholm-ut.mp3', tider: [0.05, 1.25, 4.65, 7.54, 10.73], sek: 12.3,
      text: [
        "Ser du borgen? Mitt i vattnet, på en alldeles egen ö!",
        "Murarna är tjockare än vad en vuxen är lång. Och den fick etthundrafemtiosex kanoner.",
        "Bra spanat!",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/vaxholm-ut.mp3', tider: [0.05, 1.25, 4.65, 7.54, 10.73], sek: 12.3,
      text: [
        "Ser du borgen? Mitt i vattnet, på en alldeles egen ö!",
        "Murarna är tjockare än vad en vuxen är lång. Och den fick etthundrafemtiosex kanoner.",
        "Bra spanat!",
      ],
    },
  },
  svar: {
    ut: {
      src: '/ombord/sv-barn/svar-ut.mp3', tider: [0.05, 1.55, 3.7, 5.41, 6.8, 9.13, 11.26, 12.23, 13.69, 17.84, 20.6, 22.13, 23.89], sek: 25.4,
      text: [
        "Nu, spanare. Hur låste man Stockholm? Tänk på ledtrådarna. Ett gammalt skepp. Någon som kan komma från havet. Och en sten som sjunker.",
        "Vet du?",
        "Man fyllde vattnet! Med stenar och gamla skepp, så att ingen kom fram den vägen.",
        "Ett av skeppen ligger kvar där nere än i dag. Det heter Äpplet.",
        "Tack för hjälpen, spanaren! Välkommen till Vaxholm.",
      ],
    },
    hem: {
      src: '/ombord/sv-barn/svar-hem.mp3', tider: [0.05, 1.55, 3.7, 5.41, 6.8, 9.13, 11.26, 12.23, 13.69, 17.84, 20.6, 22.13, 23.9], sek: 25.5,
      text: [
        "Nu, spanare. Hur låste man Stockholm? Tänk på ledtrådarna. Ett gammalt skepp. Någon som kan komma från havet. Och en sten som sjunker.",
        "Vet du?",
        "Man fyllde vattnet! Med stenar och gamla skepp, så att ingen kom fram den vägen.",
        "Ett av skeppen ligger kvar där nere än i dag. Det heter Äpplet.",
        "Tack för hjälpen, spanaren! Välkommen till Stockholm.",
      ],
    },
  },
}
