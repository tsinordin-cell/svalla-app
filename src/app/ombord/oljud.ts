/**
 * Thorkel på öar längs hela kusten, gjort från de klippta inspelningarna (klipp.json, 2026-12-31). Texten är exakt den som läses in.
 * Inga riktningar: de går att lyssna på var som helst. Ändra inte texten utan en ny inspelning.
 *
 * KÄLLA: Arholma, Muskö, Utö, Marstrand, Vinga och Koster: faktagranskningen till Svallas öfilmer. Siaröfortet och Landsort:
 *   filmernas påståendelistor (Statens fastighetsverk). Dalarö: Dalarö hembygdsförening, bildanalys 4560.
 * EJ LÄST KÄLLA: jordgubbarna på Möja bygger bara på sökträffar. Ska läsas före lansering.
 */
import type { Los } from './merljud'

export const OLJUD: Record<string, Los> = {
  arholma: {
    src: '/ombord/mer/o-arholma.mp3', tider: [0.05, 3.52, 6.34, 11.5, 15.14], sek: 18.7,
    text: [
      "Arholma ser ut som en helt vanlig skärgårdsö. Kor, hagar och en gammal båk.",
      "Men inne i berget finns det plats för hundratio man, i fyra våningar! Där satt de för att kunna stoppa en flotta på väg mot Stockholm.",
      "Så den lugna ön var kanske inte så lugn.",
    ],
  },
  dalaro: {
    src: '/ombord/mer/o-dalaro.mp3', tider: [0.05, 4.01, 6.13, 8.6, 12.72, 15.57, 22.65], sek: 23.6,
    text: [
      "På Dalarö fanns det en kustvakt som kallades Dalarö Olle. Han hade ett smart knep, sägs det. Han skrev sina rapporter i förväg.",
      "Så i tullen kallades vaktböckerna för sagoböcker.",
      "Men smugglare fick han se ändå. Det finns ett foto där han kommer gående med Algoth Niska, en av Östersjöns stora spritsmugglare. Nyss gripen!",
    ],
  },
  landsort: {
    src: '/ombord/mer/o-landsort.mp3', tider: [0.05, 3.1, 7.16, 11.89, 15.81, 18.69, 22.15, 23.66], sek: 25.5,
    text: [
      "Landsort heter egentligen inte Landsort. Ön heter Öja, men det är det nästan ingen som säger.",
      "Och inne i berget står det ett hus av stål, i fyra våningar. Ovanpå sitter en kanon på hundrafemtio ton. Det enda som stack upp var själva röret.",
      "Den kunde skjuta en gång varannan sekund. Länge var det hemligt. Nu får vem som helst komma och titta.",
    ],
  },
  uto: {
    src: '/ombord/mer/o-uto.mp3', tider: [0.05, 3.59, 8.13, 12.26, 16.35], sek: 18.7,
    text: [
      "På Utö bröt man järn i flera hundra år. Sen kom ryssarna, sjuttonhundranitton, och brände hela gruvbyn.",
      "Och för att vara riktigt säkra fyllde de gruvorna med sten.",
      "Det tog över fyrtio år innan två av dem var igång igen! Nu är gruvorna fulla med vatten i stället.",
    ],
  },
  musko: {
    src: '/ombord/mer/o-musko.mp3', tider: [0.05, 2.38, 5.11, 8.66, 11.92, 13.84], sek: 16.8,
    text: [
      "Var gömmer man ett krigsfartyg? På Muskö körde man in det i berget.",
      "Där inne finns dockor för både jagare och ubåtar. Nästan fem tusen personer kunde jobba där nere.",
      "Och marinen är kvar. Så just den här ön får du titta på från utsidan.",
    ],
  },
  siaro: {
    src: '/ombord/mer/o-siaro.mp3', tider: [0.05, 3.07, 6.73, 8.6, 13.54, 16.82, 18.54], sek: 21.3,
    text: [
      "Siaröfortet ligger inte på Siarö. Det skulle byggas där, men militären hittade en bättre ö. Fast namnet fick hänga med.",
      "De sprängde in ett helt fort i berget, och det skulle ligga som ett bakhåll. Och så visade det sig att fienden redan var där inne.",
      "Det var fukten. Det var så rått att soldaterna inte fick sova där.",
    ],
  },
  marstrand: {
    src: '/ombord/mer/o-marstrand.mp3', tider: [0.05, 4.58, 6.15, 11.21, 13.13, 15.44, 18.14], sek: 20.3,
    text: [
      "Lasse Maja var en tjuv som klädde ut sig till kvinna när han stal. Det gick bra länge.",
      "Sen åkte han fast, och fick livstid på Carlstens fästning här på Marstrand. Och vad gjorde han där inne? Jo, han blev fästningens kock.",
      "Efter många år benådade kungen honom. Så maten kan inte ha varit helt dålig.",
    ],
  },
  vinga: {
    src: '/ombord/mer/o-vinga.mp3', tider: [0.05, 4.06, 6.19, 10.19, 14.76, 17.41, 20.63], sek: 22.2,
    text: [
      "Evert Taube var bara några dagar gammal när han kom hit till Vinga. Hans pappa var fyrmästare.",
      "Han har berättat om en lekkamrat som drunknade när de var små. På begravningen sjöng de en psalm, och en rad fastnade hos honom. Jag kommer av ett brusand' hav.",
      "Många år senare skrev han en bok om sin barndom. Då fick den heta just så.",
    ],
  },
  koster: {
    src: '/ombord/mer/o-koster.mp3', tider: [0.05, 1.99, 3.67, 5.79, 9.38, 15.28], sek: 17.7,
    text: [
      "Var hittar man korallrev? I Australien, tänker du. Eller här, utanför Koster!",
      "Mer än åttio meter ner växer det ögonkorall. Man känner bara till två platser i hela Sverige där den fortfarande lever, och det här är den ena.",
      "Så snorkeln kan du lämna hemma.",
    ],
  },
  moja: {
    src: '/ombord/mer/o-moja.mp3', tider: [0.05, 3.85, 6.0, 10.33, 14.08, 16.1], sek: 20.7,
    text: [
      "Förr åkte det båtlaster med gubbar från Möja in till Stockholm. Jordgubbar, alltså.",
      "De odlades på öarna runt omkring, i flera generationer. Möjaborna fiskade också, långt in på åttiotalet.",
      "De odlingarna är borta nu. Så ser du en gubbe på Möja i dag, så är det nog en som bor där.",
    ],
  },
}
