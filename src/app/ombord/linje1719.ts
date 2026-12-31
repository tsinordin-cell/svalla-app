/**
 * Resan 1719: samma båt som linje 16, Stavsnäs till Sandhamn, men berättelsen handlar om tisdagen den 14 juli 1719.
 * Från 12 år, bara på svenska. Manuset är Max, inspelat 2026-12-31.
 *
 * KÄLLA anfallet, eldarna, Kanholmsfjärden, Runmarö, gumman på holmen, Eknö, krogen i Sandhamn, ryssugnarna, tsarens brev,
 *   prästens brev och "utom Vaxholm": 1719.se (runmar, anfalletfulltext, ekn-och-sandn, ryssugnar, pastor-helistadius-flykt).
 *   Där källan själv tvekar säger Thorkel "det sägs", "man tror" eller "lär ha sagt".
 * KÄLLA anfallet och kriget, oberoende: Stockholms läns museum, Frihetstiden. Poltava och Karl XII:s död: kungligaslotten.se.
 * KÄLLA kursen och tiderna: samma som linje16.ts. Minuterna är lagda så att det han pekar på ligger på rätt sida av båten.
 * KÄLLA Kanholmsfjärdens läge: samma karta som kursen.
 */
import type { Klipp } from './data'
import { SANDHAMN } from './linje16'
import { byggLjud, type Linje } from './linjetyp'
import { LJUD1719 } from './linje1719ljud'

const klipp = (id: string, sv: string, plats: Partial<Klipp> = {}): Klipp => {
  const k = LJUD1719.sv[id]!
  return { id, namn: { sv, en: sv, de: sv }, ...plats, sv: k.ut.text, svhem: k.hem.text, en: [] }
}
/** Platsen och fotot från dagens tur. */
const som16 = (id: string): Partial<Klipp> => {
  const { lat, lng, km, sida, o, foto } = SANDHAMN.klipp.find(k => k.id === id)!
  return { lat, lng, km, sida, o, foto }
}

const KLIPP: Klipp[] = [
  klipp('hej', 'Tisdag den 14 juli 1719'),
  klipp('eldar', 'Eldarna på öarna'),
  klipp('krig', 'Kriget'),
  klipp('prast', 'Prästen i Djurhamn'),
  klipp('brev', 'Brevet från tsaren'),
  klipp('fjard', 'Kanholmsfjärden', { lat: 59.329, lng: 18.79, km: 6.6, sida: 'v' }),
  klipp('flyr', 'Prästen flyr'),
  klipp('runmaro', 'Runmarö', { ...som16('runmaro'), km: 7.2, kmHem: 3.4, bakom: 'ut' }),
  klipp('gumma', 'Gumman på holmen'),
  klipp('skog', 'I skogen'),
  klipp('ekno', 'Eknö', som16('ekno')),
  klipp('ugnar', 'Ryssugnarna'),
  klipp('sandhamn', 'Sandhamn', som16('sandhamn')),
  klipp('svar', 'Gåtans svar'),
  klipp('tack', 'Tillbaka i din egen tid'),
]

export const RESAN1719: Linje = {
  ...SANDHAMN,
  id: 'resan1719', variantAv: 'sandhamn', mork: true, klipp: KLIPP,
  plan: {
    ut: {
      '60': [['hej', 0.3], ['eldar', 2], ['krig', 7], ['prast', 12.3], ['brev', 18], ['fjard', 22.9], ['flyr', 24.4], ['runmaro', 26], ['gumma', 31.8], ['skog', 36.7], ['ekno', 42], ['ugnar', 48.6], ['sandhamn', 54.5], ['svar', 57.3], ['tack', 59.4]],
      '65': [['hej', 0.3], ['eldar', 2], ['krig', 6.8], ['prast', 12], ['brev', 17.7], ['fjard', 22.9], ['flyr', 24.4], ['runmaro', 26], ['gumma', 31.9], ['skog', 37.7], ['ekno', 44], ['ugnar', 51.3], ['sandhamn', 59.5], ['svar', 61.3], ['tack', 64]],
    },
    hem: {
      '60': [['hej', 0.1], ['sandhamn', 1.4], ['eldar', 5.8], ['ekno', 10.3], ['krig', 13.1], ['prast', 16.2], ['brev', 21.8], ['fjard', 27.5], ['flyr', 29.5], ['runmaro', 36.5], ['gumma', 42.1], ['skog', 47.6], ['ugnar', 52.7], ['svar', 55.8], ['tack', 59.2]],
      '65': [['hej', 0.1], ['sandhamn', 2.5], ['eldar', 8.1], ['ekno', 13.7], ['krig', 19], ['prast', 24.8], ['brev', 29.9], ['fjard', 32.8], ['flyr', 34.8], ['runmaro', 41.5], ['gumma', 47], ['skog', 52.6], ['ugnar', 55.6], ['svar', 61.3], ['tack', 64.2]],
    },
  },
  ljud: byggLjud('resan1719', LJUD1719), sprak: ['sv'], barn: [],
  svar: { id: 'svar', fran: 1 },
  kannetecken: {
    fjard: { sv: 'Det öppna vattnet norr om Runmarö', en: '' },
    runmaro: SANDHAMN.kannetecken!.runmaro!, ekno: SANDHAMN.kannetecken!.ekno!,
    sandhamn: { sv: 'Husen runt hamnen', en: '' },
  },
}
