/**
 * Tyskan till Vaxholm: text och ljud, gjort från de klippta inspelningarna (klipp-de.json, 2026-12-30). Texten är exakt den som läses in,
 * med höger och vänster utskrivet för varje håll. Ändra inte texten utan en ny inspelning.
 */
import type { Riktning } from './data'
import type { Inspelat } from './linje16ljud'

export const VAXHOLM_DE: Record<string, Record<Riktning, Inspelat>> = {
  hej: {
    ut: {
      src: '/ombord/de/hej-ut.mp3', tider: [0.05, 3.91], sek: 10.6,
      text: [
        "Hej, und herzlich willkommen an Bord! Ich bin Thorkel.",
        "Ich melde mich, wenn es etwas zu sehen gibt. Dazwischen bin ich still, dann kannst du in Ruhe das schöne Stockholm genießen.",
      ],
    },
    hem: {
      src: '/ombord/de/hej-ut.mp3', tider: [0.05, 3.91], sek: 10.6,
      text: [
        "Hej, und herzlich willkommen an Bord! Ich bin Thorkel.",
        "Ich melde mich, wenn es etwas zu sehen gibt. Dazwischen bin ich still, dann kannst du in Ruhe das schöne Stockholm genießen.",
      ],
    },
  },
  gata: {
    ut: {
      src: '/ombord/de/gata-ut.mp3', tider: [0.05, 9.45, 12.26], sek: 17.4,
      text: [
        "Aber du bekommst etwas zum Nachdenken mit auf den Weg. Wenn du Stockholm abschließen müsstest, sodass keiner vom Meer hereinkommt, wie würdest du das machen?",
        "Ich sage nichts, bis wir da sind.",
        "Und du, es gibt auf beiden Seiten etwas zu sehen. Also wechsel ruhig mal den Platz.",
      ],
    },
    hem: {
      src: '/ombord/de/gata-ut.mp3', tider: [0.05, 9.45, 12.26], sek: 17.4,
      text: [
        "Aber du bekommst etwas zum Nachdenken mit auf den Weg. Wenn du Stockholm abschließen müsstest, sodass keiner vom Meer hereinkommt, wie würdest du das machen?",
        "Ich sage nichts, bis wir da sind.",
        "Und du, es gibt auf beiden Seiten etwas zu sehen. Also wechsel ruhig mal den Platz.",
      ],
    },
  },
  kastell: {
    ut: {
      src: '/ombord/de/kastell-ut.mp3', tider: [0.05, 5.36, 15.56, 20.25], sek: 29.5,
      text: [
        "Siehst du das rote Schloss da links, mit der Flagge auf dem Turm? Das ist Kastellholmen.",
        "Seit den sechzehnhundertsechziger Jahren hat man dort die Flagge der Marine gehisst. Neunzehnhundertneunzig ist die Marine ausgezogen, und man hat die Flagge für immer eingeholt.",
        "Dachte man. Die Leute waren so sauer, dass sie bald wieder oben war.",
        "Das alte Kastell, das vorher da stand, ist achtzehnhundertfünfundvierzig in die Luft geflogen. Man hat mit Munition experimentiert, und das ging nicht so gut.",
      ],
    },
    hem: {
      src: '/ombord/de/kastell-hem.mp3', tider: [0.05, 5.28, 15.48, 20.17], sek: 29.4,
      text: [
        "Siehst du das rote Schloss da rechts, mit der Flagge auf dem Turm? Das ist Kastellholmen.",
        "Seit den sechzehnhundertsechziger Jahren hat man dort die Flagge der Marine gehisst. Neunzehnhundertneunzig ist die Marine ausgezogen, und man hat die Flagge für immer eingeholt.",
        "Dachte man. Die Leute waren so sauer, dass sie bald wieder oben war.",
        "Das alte Kastell, das vorher da stand, ist achtzehnhundertfünfundvierzig in die Luft geflogen. Man hat mit Munition experimentiert, und das ging nicht so gut.",
      ],
    },
  },
  beck: {
    ut: {
      src: '/ombord/de/beck-ut.mp3', tider: [0.05, 3.52, 7.41, 15.79], sek: 20.6,
      text: [
        "Die Werft links, mit den Docks, das ist Beckholmen.",
        "Vor zweihundert Jahren hättest du dir hier die Nase zugehalten.",
        "Da hat man nämlich Pech gekocht und Teer gelagert. Es hat gestunken und leicht gebrannt, deshalb musste das ein Stück außerhalb der Stadt liegen.",
        "Aber der Teer wurde im Ausland berühmt. Dort nannte man ihn Stockholm Tar.",
      ],
    },
    hem: {
      src: '/ombord/de/beck-hem.mp3', tider: [0.05, 3.34, 7.23, 15.61], sek: 20.5,
      text: [
        "Die Werft rechts, mit den Docks, das ist Beckholmen.",
        "Vor zweihundert Jahren hättest du dir hier die Nase zugehalten.",
        "Da hat man nämlich Pech gekocht und Teer gelagert. Es hat gestunken und leicht gebrannt, deshalb musste das ein Stück außerhalb der Stadt liegen.",
        "Aber der Teer wurde im Ausland berühmt. Dort nannte man ihn Stockholm Tar.",
      ],
    },
  },
  waldemar: {
    ut: {
      src: '/ombord/de/waldemar-ut.mp3', tider: [0.05, 5.01, 9.5, 14.69], sek: 21.1,
      text: [
        "Siehst du die Windmühle da drüben links? Das Schloss daneben heißt Waldemarsudde.",
        "Was macht man, wenn der Vater König ist, aber man lieber malen will?",
        "Prinz Eugen hat trotzdem gemalt. Landschaften. Und er wurde richtig gut.",
        "Als er starb, bekam der Staat alles, das Haus und die Kunst. Du darfst also hineingehen und schauen.",
      ],
    },
    hem: {
      src: '/ombord/de/waldemar-hem.mp3', tider: [0.05, 4.91, 9.4, 14.59], sek: 21.0,
      text: [
        "Siehst du die Windmühle da drüben rechts? Das Schloss daneben heißt Waldemarsudde.",
        "Was macht man, wenn der Vater König ist, aber man lieber malen will?",
        "Prinz Eugen hat trotzdem gemalt. Landschaften. Und er wurde richtig gut.",
        "Als er starb, bekam der Staat alles, das Haus und die Kunst. Du darfst also hineingehen und schauen.",
      ],
    },
  },
  finnboda: {
    ut: {
      src: '/ombord/de/finnboda-ut.mp3', tider: [0.05, 3.93, 9.81], sek: 14.2,
      text: [
        "Die Häuser rechts, da unter dem Berg, das ist Finnboda.",
        "Hierher musste man mit der Werft umziehen, weil die Schiffe zu groß für die Schleuse in der Stadt geworden waren.",
        "Hundert Jahre später hat man hier Rümpfe für Bohrinseln gebaut. Hier!",
      ],
    },
    hem: {
      src: '/ombord/de/finnboda-hem.mp3', tider: [0.05, 4.12, 10.0], sek: 14.4,
      text: [
        "Die Häuser links, da unter dem Berg, das ist Finnboda.",
        "Hierher musste man mit der Werft umziehen, weil die Schiffe zu groß für die Schleuse in der Stadt geworden waren.",
        "Hundert Jahre später hat man hier Rümpfe für Bohrinseln gebaut. Hier!",
      ],
    },
  },
  kvarn: {
    ut: {
      src: '/ombord/de/kvarn-ut.mp3', tider: [0.05, 4.2, 14.11, 19.01, 25.12, 29.17], sek: 31.8,
      text: [
        "Jetzt kommt Kvarnholmen rechts, mit der großen Mühle Tre Kronor.",
        "Es ist ein Morgen im Juli, neunzehnhunderteins. Auf der anderen Seite der Insel liegt ein amerikanisches Schiff. Es ist gerade angekommen, mit sechzehnhundert Fässern Öl.",
        "Zwei Zollbeamte stehen an Deck und unterhalten sich. Und dann knallt es.",
        "Sie fliegen mehrere Meter in die Luft, landen wieder auf dem Deck und können noch abspringen. Fast unverletzt!",
        "Zehn Menschen sind noch unten im Schiff. Keiner von ihnen kommt herauf.",
        "Und das Wrack liegt immer noch da, gleich dahinter.",
      ],
    },
    hem: {
      src: '/ombord/de/kvarn-hem.mp3', tider: [0.05, 4.36, 14.27, 19.17, 25.28, 29.33], sek: 31.9,
      text: [
        "Jetzt kommt Kvarnholmen links, mit der großen Mühle Tre Kronor.",
        "Es ist ein Morgen im Juli, neunzehnhunderteins. Auf der anderen Seite der Insel liegt ein amerikanisches Schiff. Es ist gerade angekommen, mit sechzehnhundert Fässern Öl.",
        "Zwei Zollbeamte stehen an Deck und unterhalten sich. Und dann knallt es.",
        "Sie fliegen mehrere Meter in die Luft, landen wieder auf dem Deck und können noch abspringen. Fast unverletzt!",
        "Zehn Menschen sind noch unten im Schiff. Keiner von ihnen kommt herauf.",
        "Und das Wrack liegt immer noch da, gleich dahinter.",
      ],
    },
  },
  blockhus: {
    ut: {
      src: '/ombord/de/blockhus-ut.mp3', tider: [0.05, 6.79, 12.79], sek: 18.1,
      text: [
        "Das gelbe Haus unten am Wasser links, das ist der alte Zoll. Wer mit dem Schiff nach Stockholm kam, musste hierher.",
        "Aber lange vorher, zur Zeit von König Gustav Vasa, stand hier ein Blockhaus, um die Einfahrt zu schützen.",
        "Man hatte also schon Angst, wer da vom Meer kommen könnte. Denk weiter über das Rätsel nach, du.",
      ],
    },
    hem: {
      src: '/ombord/de/blockhus-hem.mp3', tider: [0.05, 6.59, 12.59], sek: 17.9,
      text: [
        "Das gelbe Haus unten am Wasser rechts, das ist der alte Zoll. Wer mit dem Schiff nach Stockholm kam, musste hierher.",
        "Aber lange vorher, zur Zeit von König Gustav Vasa, stand hier ein Blockhaus, um die Einfahrt zu schützen.",
        "Man hatte also schon Angst, wer da vom Meer kommen könnte. Denk weiter über das Rätsel nach, du.",
      ],
    },
  },
  milles: {
    ut: {
      src: '/ombord/de/milles-ut.mp3', tider: [0.05, 5.18, 14.14], sek: 21.6,
      text: [
        "Und der da oben rechts, ganz außen auf dem Bogen? Das ist Gott, tatsächlich.",
        "Gottvater auf dem Himmelsbogen heißt das. Carl Milles hatte die Idee neunzehnhundertsechsundvierzig, als Friedensdenkmal, als die Vereinten Nationen neu waren.",
        "Diesen großen hier hat sein alter Assistent gemacht, viel später. Als der König zur Einweihung kam, war Milles schon vierzig Jahre tot.",
      ],
    },
    hem: {
      src: '/ombord/de/milles-hem.mp3', tider: [0.05, 5.1, 14.06], sek: 21.5,
      text: [
        "Und der da oben links, ganz außen auf dem Bogen? Das ist Gott, tatsächlich.",
        "Gottvater auf dem Himmelsbogen heißt das. Carl Milles hatte die Idee neunzehnhundertsechsundvierzig, als Friedensdenkmal, als die Vereinten Nationen neu waren.",
        "Diesen großen hier hat sein alter Assistent gemacht, viel später. Als der König zur Einweihung kam, war Milles schon vierzig Jahre tot.",
      ],
    },
  },
  fjader: {
    ut: {
      src: '/ombord/de/fjader-ut.mp3', tider: [0.05, 3.5, 14.72, 19.5, 24.46], sek: 30.9,
      text: [
        "Die roten Holzhäuser links, das ist Fjäderholmarna.",
        "Ende der achtzehnhundertsiebziger Jahre durfte in Stockholm nur eine Firma Schnaps verkaufen. Aber ein Mann namens L O Smith hat gemerkt, dass diese Insel außerhalb der Stadtgrenze lag.",
        "Also hat er den billigen Schnaps eben hier verkauft. Und die Bootsfahrt war umsonst!",
        "Die Leute sind also denselben Weg gefahren wie du, gratis, um Schnaps zu kaufen.",
        "Neunzehnhundertvierzig wurde es verboten, an Land zu gehen. Aber jetzt darf man wieder. Im Sommer steigst du einfach aus.",
      ],
    },
    hem: {
      src: '/ombord/de/fjader-hem.mp3', tider: [0.05, 3.74, 14.96, 19.74, 24.7], sek: 31.1,
      text: [
        "Die roten Holzhäuser rechts, das ist Fjäderholmarna.",
        "Ende der achtzehnhundertsiebziger Jahre durfte in Stockholm nur eine Firma Schnaps verkaufen. Aber ein Mann namens L O Smith hat gemerkt, dass diese Insel außerhalb der Stadtgrenze lag.",
        "Also hat er den billigen Schnaps eben hier verkauft. Und die Bootsfahrt war umsonst!",
        "Die Leute sind also denselben Weg gefahren wie du, gratis, um Schnaps zu kaufen.",
        "Neunzehnhundertvierzig wurde es verboten, an Land zu gehen. Aber jetzt darf man wieder. Im Sommer steigst du einfach aus.",
      ],
    },
  },
  oar: {
    ut: {
      src: '/ombord/de/oar-ut.mp3', tider: [0.05, 7.53], sek: 10.5,
      text: [
        "Weißt du, wie viele Inseln es in den Stockholmer Schären gibt? Mehr als dreißigtausend, wenn man jeden kleinen Felsen mitzählt.",
        "Wenn du die heute alle schaffen willst, musst du dich beeilen.",
      ],
    },
    hem: {
      src: '/ombord/de/oar-ut.mp3', tider: [0.05, 7.53], sek: 10.5,
      text: [
        "Weißt du, wie viele Inseln es in den Stockholmer Schären gibt? Mehr als dreißigtausend, wenn man jeden kleinen Felsen mitzählt.",
        "Wenn du die heute alle schaffen willst, musst du dich beeilen.",
      ],
    },
  },
  hasselud: {
    ut: {
      src: '/ombord/de/hasselud-ut.mp3', tider: [0.05, 5.25, 13.79, 17.11], sek: 18.7,
      text: [
        "Schau mal hoch in den Wald rechts. Das lange, dunkle Haus da, was glaubst du, was das ist?",
        "Ein japanischer Architekt hat es gezeichnet. Aber gebaut hat es der schwedische Gewerkschaftsbund, in den siebziger Jahren, als Schule für seine Mitglieder.",
        "Da oben sind also die Gewerkschafter zur Schule gegangen.",
        "Heute ist es ein Spa.",
      ],
    },
    hem: {
      src: '/ombord/de/hasselud-hem.mp3', tider: [0.05, 5.3, 13.84, 17.16], sek: 18.7,
      text: [
        "Schau mal hoch in den Wald links. Das lange, dunkle Haus da, was glaubst du, was das ist?",
        "Ein japanischer Architekt hat es gezeichnet. Aber gebaut hat es der schwedische Gewerkschaftsbund, in den siebziger Jahren, als Schule für seine Mitglieder.",
        "Da oben sind also die Gewerkschafter zur Schule gegangen.",
        "Heute ist es ein Spa.",
      ],
    },
  },
  semafor: {
    ut: {
      src: '/ombord/de/semafor-ut.mp3', tider: [0.05, 5.12, 10.41], sek: 13.3,
      text: [
        "An vielen Anlegern sitzt ganz außen ein rundes Schild. Das heißt Semafor.",
        "Wenn dich das Boot mitnehmen soll, klappst du es hoch. Sonst weiß der Kapitän nicht, dass du da stehst.",
        "Und wenn es dunkel ist, musst du mit einer Lampe leuchten.",
      ],
    },
    hem: {
      src: '/ombord/de/semafor-ut.mp3', tider: [0.05, 5.12, 10.41], sek: 13.3,
      text: [
        "An vielen Anlegern sitzt ganz außen ein rundes Schild. Das heißt Semafor.",
        "Wenn dich das Boot mitnehmen soll, klappst du es hoch. Sonst weiß der Kapitän nicht, dass du da stehst.",
        "Und wenn es dunkel ist, musst du mit einer Lampe leuchten.",
      ],
    },
  },
  gashaga: {
    ut: {
      src: '/ombord/de/gashaga-ut.mp3', tider: [0.05, 3.54, 11.33], sek: 17.3,
      text: [
        "Die hellen Häuser am Wasser links, das ist Gåshaga.",
        "Und was hat man in den dreißiger Jahren gemacht, wenn man keine Arbeit hatte? Man ist hier herausgefahren und hat seine eigenen Kartoffeln angebaut.",
        "Damals standen hier kleine Gartenhäuser, zwischen den Werften und den Öltanks. Jetzt ist das meiste weg.",
      ],
    },
    hem: {
      src: '/ombord/de/gashaga-hem.mp3', tider: [0.05, 3.53, 11.32], sek: 17.3,
      text: [
        "Die hellen Häuser am Wasser rechts, das ist Gåshaga.",
        "Und was hat man in den dreißiger Jahren gemacht, wenn man keine Arbeit hatte? Man ist hier herausgefahren und hat seine eigenen Kartoffeln angebaut.",
        "Damals standen hier kleine Gartenhäuser, zwischen den Werften und den Öltanks. Jetzt ist das meiste weg.",
      ],
    },
  },
  stromming: {
    ut: {
      src: '/ombord/de/stromming-ut.mp3', tider: [0.05, 7.81, 14.52, 19.02], sek: 21.7,
      text: [
        "Stell dir vor, du ruderst den ganzen Weg zwischen Vaxholm und Stockholm. Das haben die Fischer gemacht, Ende des neunzehnten Jahrhunderts.",
        "Der Hering sollte frisch sein, also haben sie ihn jeden Morgen zum Markt gerudert. Strömming sagen wir dazu.",
        "Und um ihn zu fangen, sind sie manchmal bis nach Sandhamn hinausgerudert.",
        "Also bleib sitzen und genieß es, sage ich.",
      ],
    },
    hem: {
      src: '/ombord/de/stromming-ut.mp3', tider: [0.05, 7.81, 14.52, 19.02], sek: 21.7,
      text: [
        "Stell dir vor, du ruderst den ganzen Weg zwischen Vaxholm und Stockholm. Das haben die Fischer gemacht, Ende des neunzehnten Jahrhunderts.",
        "Der Hering sollte frisch sein, also haben sie ihn jeden Morgen zum Markt gerudert. Strömming sagen wir dazu.",
        "Und um ihn zu fangen, sind sie manchmal bis nach Sandhamn hinausgerudert.",
        "Also bleib sitzen und genieß es, sage ich.",
      ],
    },
  },
  hoggarn: {
    ut: {
      src: '/ombord/de/hoggarn-ut.mp3', tider: [0.05, 7.18, 18.13, 23.51], sek: 28.1,
      text: [
        "Die großen runden Tanks rechts, das ist Stora Höggarn. Ein paar davon waren zu ihrer Zeit die größten in Schweden.",
        "Im siebzehnten Jahrhundert gab es auf der Insel ein Wirtshaus, für alle, die nach Stockholm gesegelt sind. Dann hat ein Kaufmann sie gekauft, neunzehnhundertdrei, und danach kam stattdessen das Öl.",
        "Und da haben Leute gewohnt! Ungefähr sechzig. Sie hatten sogar eine eigene Schule.",
        "Aber von außen durfte keiner hin. Erst seit neunzehnhundertzweiundneunzig.",
      ],
    },
    hem: {
      src: '/ombord/de/hoggarn-hem.mp3', tider: [0.05, 7.25, 18.2, 23.58], sek: 28.2,
      text: [
        "Die großen runden Tanks links, das ist Stora Höggarn. Ein paar davon waren zu ihrer Zeit die größten in Schweden.",
        "Im siebzehnten Jahrhundert gab es auf der Insel ein Wirtshaus, für alle, die nach Stockholm gesegelt sind. Dann hat ein Kaufmann sie gekauft, neunzehnhundertdrei, und danach kam stattdessen das Öl.",
        "Und da haben Leute gewohnt! Ungefähr sechzig. Sie hatten sogar eine eigene Schule.",
        "Aber von außen durfte keiner hin. Erst seit neunzehnhundertzweiundneunzig.",
      ],
    },
  },
  orn: {
    ut: {
      src: '/ombord/de/orn-ut.mp3', tider: [0.05, 8.18], sek: 11.2,
      text: [
        "Schau mal eine Weile nach oben. Die Stockholmer Schären sind eins der wichtigsten Gebiete in Schweden für den Seeadler. Havsörn sagen wir.",
        "Wenn du einen siehst, sag nichts. Zeig einfach hin.",
      ],
    },
    hem: {
      src: '/ombord/de/orn-ut.mp3', tider: [0.05, 8.18], sek: 11.2,
      text: [
        "Schau mal eine Weile nach oben. Die Stockholmer Schären sind eins der wichtigsten Gebiete in Schweden für den Seeadler. Havsörn sagen wir.",
        "Wenn du einen siehst, sag nichts. Zeig einfach hin.",
      ],
    },
  },
  hallander: {
    ut: {
      src: '/ombord/de/hallander-ut.mp3', tider: [0.05, 4.4, 16.74, 24.92, 31.67, 38.84, 44.12], sek: 47.6,
      text: [
        "Jetzt hörst du von einem Kapitän, der nicht aufhören konnte anzugeben.",
        "Hallander hieß er. Er fuhr das Dampfschiff Express zwischen Vaxholm und der Stadt, und das war das schnellste von allen. Motorboote konnte er nicht leiden, und er fuhr gern so nah an ihnen vorbei, dass alle nass wurden.",
        "Irgendwann hatten ein paar Bootsbesitzer genug. Sie haben ein Rennboot bauen lassen, es in Vaxholm hinter einem Steg versteckt und auf ihn gewartet.",
        "Als die Express ablegte, sind sie hinterher. Und hier draußen, wo das Wasser breiter wird, haben sie Vollgas gegeben!",
        "Überholen war ihnen nicht genug. Sie sind um ihn herumgefahren. Drei Runden! Und dann haben sie zum Abschied gewinkt.",
        "Am Abend haben sie alle zusammen im Grand Hôtel gegessen. Hallander war der Ehrengast.",
        "So wird es jedenfalls erzählt. Das war neunzehnhundertsieben.",
      ],
    },
    hem: {
      src: '/ombord/de/hallander-ut.mp3', tider: [0.05, 4.4, 16.74, 24.92, 31.67, 38.84, 44.12], sek: 47.6,
      text: [
        "Jetzt hörst du von einem Kapitän, der nicht aufhören konnte anzugeben.",
        "Hallander hieß er. Er fuhr das Dampfschiff Express zwischen Vaxholm und der Stadt, und das war das schnellste von allen. Motorboote konnte er nicht leiden, und er fuhr gern so nah an ihnen vorbei, dass alle nass wurden.",
        "Irgendwann hatten ein paar Bootsbesitzer genug. Sie haben ein Rennboot bauen lassen, es in Vaxholm hinter einem Steg versteckt und auf ihn gewartet.",
        "Als die Express ablegte, sind sie hinterher. Und hier draußen, wo das Wasser breiter wird, haben sie Vollgas gegeben!",
        "Überholen war ihnen nicht genug. Sie sind um ihn herumgefahren. Drei Runden! Und dann haben sie zum Abschied gewinkt.",
        "Am Abend haben sie alle zusammen im Grand Hôtel gegessen. Hallander war der Ehrengast.",
        "So wird es jedenfalls erzählt. Das war neunzehnhundertsieben.",
      ],
    },
  },
  bad: {
    ut: {
      src: '/ombord/de/bad-ut.mp3', tider: [0.05, 10.46, 17.13], sek: 19.6,
      text: [
        "In den achtzehnhundertsechziger Jahren sind die Stockholmer nach Vaxholm gefahren, wegen der frischen Luft. Das war auch nötig. Die Stadt hat gestunken, und keiner hat den Müll abgeholt.",
        "In Vaxholm konnte man kalt und warm baden, in Salz, in Malz, in Dampf und in Schlamm.",
        "In Schlamm, ja. Im Urlaub.",
      ],
    },
    hem: {
      src: '/ombord/de/bad-ut.mp3', tider: [0.05, 10.46, 17.13], sek: 19.6,
      text: [
        "In den achtzehnhundertsechziger Jahren sind die Stockholmer nach Vaxholm gefahren, wegen der frischen Luft. Das war auch nötig. Die Stadt hat gestunken, und keiner hat den Müll abgeholt.",
        "In Vaxholm konnte man kalt und warm baden, in Salz, in Malz, in Dampf und in Schlamm.",
        "In Schlamm, ja. Im Urlaub.",
      ],
    },
  },
  tynningo: {
    ut: {
      src: '/ombord/de/tynningo-ut.mp3', tider: [0.05, 6.62, 13.72, 21.35], sek: 25.3,
      text: [
        "Die Insel mit dem vielen Wald rechts ist Tynningö. Achte mal auf die alten Sommervillen auf den Felsen.",
        "Ein Zimmermeister hat achtzehnhundertvierundsiebzig ein Stück davon gekauft und angefangen, Grundstücke zu verkaufen.",
        "Aber richtig los ging es erst, als das Boot hierherfuhr, drei Jahre später. Ein Boot zum Sommerhaus, das hilft.",
        "Zu ihrer besten Zeit hatte die Insel ungefähr zwanzig Anleger.",
      ],
    },
    hem: {
      src: '/ombord/de/tynningo-hem.mp3', tider: [0.05, 6.69, 13.79, 21.42], sek: 25.4,
      text: [
        "Die Insel mit dem vielen Wald links ist Tynningö. Achte mal auf die alten Sommervillen auf den Felsen.",
        "Ein Zimmermeister hat achtzehnhundertvierundsiebzig ein Stück davon gekauft und angefangen, Grundstücke zu verkaufen.",
        "Aber richtig los ging es erst, als das Boot hierherfuhr, drei Jahre später. Ein Boot zum Sommerhaus, das hilft.",
        "Zu ihrer besten Zeit hatte die Insel ungefähr zwanzig Anleger.",
      ],
    },
  },
  vaxholm: {
    ut: {
      src: '/ombord/de/vaxholm-ut.mp3', tider: [0.05, 6.15, 18.57, 27.47], sek: 30.9,
      text: [
        "Und da, geradeaus, auf einer eigenen kleinen Insel. Da hast du die Festung von Vaxholm.",
        "König Gustav Vasa hat hier eine Festung bauen lassen, um Stockholm zu schützen. Dann wollten die Dänen vorbei, sechzehnhundertzwölf, und die Russen, siebzehnhundertneunzehn. Keiner von beiden hat es geschafft.",
        "Die, die du jetzt siehst, hat dreißig Jahre gedauert. Die Mauern sind über zwei Meter dick, und sie bekam hundertsechsundfünfzig Kanonen.",
        "Und als sie endlich fertig war, da war sie schon veraltet.",
      ],
    },
    hem: {
      src: '/ombord/de/vaxholm-hem.mp3', tider: [0.05, 6.38, 18.8, 27.7], sek: 31.1,
      text: [
        "Die Burg aus Stein links, auf einer eigenen kleinen Insel. Das ist die Festung von Vaxholm.",
        "König Gustav Vasa hat hier eine Festung bauen lassen, um Stockholm zu schützen. Dann wollten die Dänen vorbei, sechzehnhundertzwölf, und die Russen, siebzehnhundertneunzehn. Keiner von beiden hat es geschafft.",
        "Die, die du jetzt siehst, hat dreißig Jahre gedauert. Die Mauern sind über zwei Meter dick, und sie bekam hundertsechsundfünfzig Kanonen.",
        "Und als sie endlich fertig war, da war sie schon veraltet.",
      ],
    },
  },
  svar: {
    ut: {
      src: '/ombord/de/svar-ut.mp3', tider: [0.05, 4.03, 6.31, 23.92, 32.6, 37.79, 43.55], sek: 46.7,
      text: [
        "Ach ja, das Rätsel! Wie hat man Stockholm abgeschlossen?",
        "Man hat das Wasser zugeschüttet.",
        "Doch, das stimmt! Der tiefe Weg in die Stadt heißt Oxdjupet, und da hat Gustav Vasa angefangen, Steine zu versenken. Also mussten alle durch die enge Stelle an Vaxholm vorbei, und da warteten die Kanonen. Man nannte die Festung das Schloss von Stockholm, eins zum Abschließen.",
        "Später hat man in Oxdjupet auch alte Kriegsschiffe versenkt. Eins davon hieß Äpplet, der Apfel, und das war die Schwester der Vasa.",
        "Sie liegt immer noch da unten. Die Taucher haben sie zweitausendeinundzwanzig gefunden.",
        "Die Vasa, die ist aus Versehen gesunken. Die Schwester hat man mit Absicht versenkt.",
        "Tack für die Gesellschaft! Willkommen in Vaxholm.",
      ],
    },
    hem: {
      src: '/ombord/de/svar-hem.mp3', tider: [0.05, 4.03, 6.31, 23.92, 32.6, 37.79, 43.55], sek: 46.7,
      text: [
        "Ach ja, das Rätsel! Wie hat man Stockholm abgeschlossen?",
        "Man hat das Wasser zugeschüttet.",
        "Doch, das stimmt! Der tiefe Weg in die Stadt heißt Oxdjupet, und da hat Gustav Vasa angefangen, Steine zu versenken. Also mussten alle durch die enge Stelle an Vaxholm vorbei, und da warteten die Kanonen. Man nannte die Festung das Schloss von Stockholm, eins zum Abschließen.",
        "Später hat man in Oxdjupet auch alte Kriegsschiffe versenkt. Eins davon hieß Äpplet, der Apfel, und das war die Schwester der Vasa.",
        "Sie liegt immer noch da unten. Die Taucher haben sie zweitausendeinundzwanzig gefunden.",
        "Die Vasa, die ist aus Versehen gesunken. Die Schwester hat man mit Absicht versenkt.",
        "Tack für die Gesellschaft! Willkommen in Stockholm.",
      ],
    },
  },
}
