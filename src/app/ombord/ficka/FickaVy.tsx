'use client'

/**
 * Thorkel med telefonen i fickan, för alla turer (2026-12-31). Hela turen är ett enda ljud som telefonen syr ihop
 * och sparar före avgång. Klockan styr. Positionen rättar tiden, men bara när skärmen är tänd: släckt får sidan ingen.
 */
import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import Icon from '@/components/Icon'
import ThorkelAvatar from '@/components/thorkel/ThorkelAvatar'
import { trackEvent } from '@/lib/analytics'
import { kannetecken, kmVid, LANGT_BORT_KM, meningar, minutVid, motLinjen, omTid, ord, pekarRatt, rimligt, sidaFor, skrift, storText, framat, vartTitta, vykortUrl } from '../linje'
import { LJUD } from '../linjer'
import { ljudnyckel } from '../linjetyp'
import { Laddar, PausIkon, PlayIkon } from '../ikoner'
import Betyg from '../Betyg'
import { Facit } from '../Fragan'
import { FragaKort, FragaPaKartan, Lag, Resultat, SPORT_CSS, Stallning, useKvar, useSpel } from '../Fragesport'
import { GATA, klar, kortFor, type Kort, type Rad1, stallning } from '../sport'
import { GRUPP_CSS, PaKartan, Rum, useGrupp, Vantar } from '../Grupp'
import DagensBat, { DAGENS_CSS } from '../DagensBat'
import { DAGENS_PA } from '../dagens'
import { avgick, gemensam, VANTA, vantarPa } from '../sallskap'
import { FRAGA_FORE, FRAGOR } from '../fragor'
import Resekort from '../Resekort'
import Skargardspass, { PASS_CSS } from '../Skargardspass'
import Stamplar, { SerDen, useStamplar } from '../Stamplar'
import { planFor } from '../fardplan'
import { FICKMINNE as MINNE, nyligenHort, platsPa, sattPlats, sparaHort } from '../minne'
import type { Nal, Vy } from '../scen'
import type { Bat } from '../typer'
import { las, tyst } from '../rost'
import { OB_CSS } from '../stil'
import Landat from '../Landat'
import { hamtaSpar, type Spar } from './lager'
import { delar, type Del, efterAvbrott, rattaTill, SLARV, SLARV_PLATS } from './spar'
import { fast, malNu, nyKlocka, type Klocka } from './klocka'
import { lasVal, nyckelFor, planForVal, type Val } from './val'
import { sparaSidan } from './utannat'

const OmbordKarta = dynamic(() => import('../OmbordKarta'), { ssr: false, loading: () => <Laddar /> })

/** Stod ljudet still så här länge utan att någon tryckte på paus räknas det som ett avbrott, i sekunder. */
const STILLA = 5

const klocka = (sek: number) => `${Math.floor(sek / 60)}:${String(Math.floor(sek % 60)).padStart(2, '0')}`
const tid = (sek: number) => (sek < 60 ? `${Math.round(sek)} s` : `${Math.round(sek / 60)} min`)

const T = {
  sv: {
    titel: 'Thorkel ombord', tillbaka: 'Till startsidan', hur: 'Tryck när båten lägger ut. Sedan kan du följa med på kartan eller låsa telefonen. Du hör Thorkel ändå.', redan: 'Båten har redan lagt ut', karta: 'Karta över båtturen', folj: 'Följ båten',
    stangdes: 'Sidan stängdes mitt i turen.', fortsatt: 'Fortsätt där båten är', galler: (a: string) => `Båten ska gå från ${a}. Annars kommer historierna vid fel öar.`, nu: 'Vi lägger ut nu', spara: 'Spara turen i telefonen', sparar: 'Sparar', klart: 'Klart, du behöver inget nät', av: 'av',
    framme: 'Framme', harnast: 'Härnäst', las: 'Du kan låsa telefonen. Titta på skärmen när klockan ringer, så pekar han rätt.', lasUtan: 'Du kan låsa telefonen.', tack: 'Tack för sällskapet!', hemat: 'Ska du hem igen? Kolla sista båten i tid.', paus: 'Pausa', ratta: 'Rätta tiden efter var jag är',
    gps: { letar: 'Letar efter båten.', med: 'Tiden följer båten när skärmen är tänd.', borta: 'Du är inte på den här båtlinjen, så öarna kan komma fel. Klockan styr.', nej: 'Ingen position. Klockan styr.' },
    vantar: 'Båten är inte framme vid nästa ö än. Thorkel väntar och klockan ringer när det är dags.',
    hoppa: 'Hoppa till nästa historia', sluta: 'Avsluta', natfel: 'Det gick inte att spara. Kolla nätet och försök igen.', ljudfel: 'Telefonen släppte inte fram ljudet. Tryck en gång till.',
    fin: 'Ha sidan öppen i Safari eller Chrome och lås telefonen med knappen på sidan. Thorkels röst är gjord med AI.', du: 'Du', hang: 'Båten har lagt ut. Häng med', lyssnar: 'Thorkel tittar på vattnet', smaprat: 'Thorkel småpratar', barn: 'för barn', igen: 'Hör igen', missad: 'Den missade du', hinnsInte: 'Hinns inte före nästa', hemresan: 'Vad vill du höra på hemresan?', allt: 'Allt igen', bara: 'Det du missade',
  },
  en: {
    titel: 'Thorkel on board', tillbaka: 'To the start page', hur: 'Tap when the boat leaves. Then follow along on the map or lock your phone. You hear Thorkel either way.', redan: 'The boat has already left', karta: 'Map of the boat trip', folj: 'Follow the boat',
    stangdes: 'The page was closed during the trip.', fortsatt: 'Continue where the boat is', galler: (a: string) => `The boat must leave from ${a}. Otherwise the stories come at the wrong islands.`, nu: 'We are leaving now', spara: 'Save the trip on my phone', sparar: 'Saving', klart: 'Done, you do not need a connection', av: 'of',
    framme: 'We have arrived', harnast: 'Next', las: 'You can lock the phone. Look at the screen when the bell rings, and he points the right way.', lasUtan: 'You can lock the phone.', tack: 'Thank you for the company!', hemat: 'Going back? Check the last boat in good time.', paus: 'Pause', ratta: 'Adjust the time to where I am',
    gps: { letar: 'Looking for the boat.', med: 'The time follows the boat when the screen is on.', borta: 'You are not on this boat line, so the islands may come at the wrong time. The clock decides.', nej: 'No position. The clock decides.' },
    vantar: 'The boat has not reached the next island yet. Thorkel is waiting, and the bell rings when it is time.',
    hoppa: 'Skip to the next story', sluta: 'End the trip', natfel: 'It could not be saved. Check your connection and try again.', ljudfel: 'The phone did not let the sound through. Tap once more.',
    fin: 'Keep the page open in Safari or Chrome and lock the phone with the side button. Thorkel has an AI voice.', du: 'You', hang: 'The boat has left. Join in', lyssnar: 'Thorkel is looking at the water', smaprat: 'Thorkel is chatting', barn: 'for children', igen: 'Hear it again', missad: 'You missed this one', hinnsInte: 'No time before the next one', hemresan: 'What do you want to hear on the way back?', allt: 'Everything', bara: 'What you missed',
  },
  de: {
    titel: 'Thorkel an Bord', tillbaka: 'Zur Startseite', hur: 'Tippe, wenn das Schiff ablegt. Dann kannst du auf der Karte mitfahren oder das Telefon sperren. Thorkel hörst du trotzdem.', redan: 'Das Schiff hat schon abgelegt', karta: 'Karte der Bootsfahrt', folj: 'Dem Boot folgen',
    stangdes: 'Die Seite wurde während der Fahrt geschlossen.', fortsatt: 'Weiter, wo das Schiff ist', galler: (a: string) => `Das Schiff muss ab ${a} fahren. Sonst kommen die Geschichten bei den falschen Inseln.`, nu: 'Wir legen jetzt ab', spara: 'Fahrt im Telefon speichern', sparar: 'Speichert', klart: 'Fertig, du brauchst kein Netz', av: 'von',
    framme: 'Angekommen', harnast: 'Als Nächstes', las: 'Du kannst das Telefon sperren. Schau auf den Bildschirm, wenn die Glocke läutet, dann zeigt er richtig.', lasUtan: 'Du kannst das Telefon sperren.', tack: 'Danke für die Gesellschaft!', hemat: 'Fährst du zurück? Schau rechtzeitig nach dem letzten Boot.', paus: 'Pause', ratta: 'Zeit an meinen Standort anpassen',
    gps: { letar: 'Sucht das Schiff.', med: 'Die Zeit folgt dem Schiff, solange der Bildschirm an ist.', borta: 'Du bist nicht auf dieser Linie, die Inseln können also falsch kommen. Die Uhr entscheidet.', nej: 'Kein Standort. Die Uhr entscheidet.' },
    vantar: 'Das Schiff ist noch nicht an der nächsten Insel. Thorkel wartet, und die Glocke läutet, wenn es so weit ist.',
    hoppa: 'Zur nächsten Geschichte', sluta: 'Beenden', natfel: 'Speichern ging nicht. Prüf die Verbindung und versuch es noch mal.', ljudfel: 'Das Telefon hat den Ton nicht freigegeben. Tippe noch einmal.',
    fin: 'Lass die Seite in Safari oder Chrome offen und sperr das Telefon mit der Seitentaste. Thorkels Stimme ist mit KI gemacht.', du: 'Du', hang: 'Das Schiff hat abgelegt. Mitfahren', lyssnar: 'Thorkel schaut aufs Wasser', smaprat: 'Thorkel plaudert', barn: 'für Kinder', igen: 'Noch einmal hören', missad: 'Die hast du verpasst', hinnsInte: 'Keine Zeit vor der nächsten', hemresan: 'Was möchtest du auf der Rückfahrt hören?', allt: 'Alles', bara: 'Verpasste',
  },
} as const

/** Adressen läses i telefonen, inte på servern: sidan är densamma för alla. */
export default function FickaVy() {
  const [val, setVal] = useState<Val | null>(null)
  useEffect(() => setVal(lasVal(window.location.search)), [])
  if (!val) return <div className="ob"><style>{OB_CSS + CSS}</style></div>
  return <Ficka key={nyckelFor(val)} val={val} byt={setVal} />
}

function Ficka({ val, byt }: { val: Val; byt: (v: Val) => void }) {
  const { l: L, r: riktning, t: tur, s: sprak, barn } = val, t = T[sprak], nyckel = nyckelFor(val)
  const plan = useMemo(() => planForVal(val), [val])
  const klipp = useMemo(() => new Map([...L.klipp, ...(L.mer ?? []), ...(L.snack ?? [])].map(k => [k.id, k])), [L])
  const namn = (id: string) => { const k = klipp.get(id); return !k ? '' : k.lat === undefined && id.startsWith('snack-') ? t.smaprat : ord(k.namn, sprak) }
  /** Var allt hamnade när spåret syddes ihop. Innan dess gäller planen. */
  const [spar, setSpar] = useState<Spar | null>(null)
  const DELAR = useMemo(() => delar(spar?.stygn ?? plan.stygn), [spar, plan]), langd = spar?.langd ?? plan.langd
  const [fran, till] = riktning === 'ut' ? [L.start, L.mal] : [L.mal, L.start]
  const [andel, setAndel] = useState<number | null>(null)
  const [sparad, setSparad] = useState<string | null>(null)
  const matt = useRef({ DELAR, langd })
  matt.current = { DELAR, langd }
  const [fel, setFel] = useState('')
  const [pa, setPa] = useState(false)
  /** Hela turen är spelad. Då är man framme. */
  const [framme, setFramme] = useState(false)
  const [spelar, setSpelar] = useState(false)
  const [nu, setNu] = useState(0)
  /** Det ljudet hoppade förbi. Det har man inte hört, så det ska varken få betyg eller räknas som passerat. */
  const [forbi, setForbi] = useState<string[]>([])
  /** Så långt in i spåret man har hört. När han säger något igen är ljudet tidigare, men det hörda är fortfarande hört. */
  const hogst = useRef(0)
  const omigen = useRef(false)
  /** Slutet på det senaste han har sagt. Båten kan vara sen, men han säger inget två gånger av sig själv. */
  const golv = () => Math.max(0, ...matt.current.DELAR.filter(d => d.till <= hogst.current).map(d => d.till))
  const flytta = useCallback((a: HTMLAudioElement, till: number) => {
    const fran = Math.max(a.currentTime, hogst.current), over = matt.current.DELAR.filter(d => d.talar >= fran && d.till <= till).map(d => d.id)
    hogst.current = Math.max(hogst.current, till)
    if (over.length) setForbi(f => [...f, ...over])
    // Med tänd skärm backar han några sekunder i taget. Det är summan som märks.
    vantat.current = Math.max(0, vantat.current + a.currentTime - till)
    setVantar(vantat.current > SLARV)
    a.currentTime = till
  }, [])
  const [bruten, setBruten] = useState<number | null>(null)
  const [mitt, setMitt] = useState(false)
  // Har telefonen redan sagt ja till positionen rättas tiden av sig själv så fort skärmen tänds.
  const fragaPlats = () => {
    if (platsPa()) { setGps('letar'); return }
    navigator.permissions?.query({ name: 'geolocation' }).then(r => { if (r.state === 'granted') setGps('letar') }).catch(() => {})
  }
  const [gps, setGps] = useState<'av' | 'letar' | 'med' | 'borta' | 'nej'>('av')
  /** Båten är inte framme än, så ljudet väntar. Utan det här tror man att han är trasig. */
  const [vantar, setVantar] = useState(false)
  const vantat = useRef(0)
  const [logg, setLogg] = useState<string[]>([])
  const { spel, svar, namnge, omigen: nyttLag } = useSpel(`${L.id}-${riktning}${barn ? '-barn' : ''}`)
  const flera = spel.namn.length > 1, gissning = spel.svar[GATA]?.[0] ?? null
  const { har: stamplar, ge: geStampel, vand: vandStampel } = useStamplar()
  const bat = useRef<Bat>({ km: riktning === 'ut' ? 0 : L.langdKm, riktning })
  const ljud = useRef<HTMLAudioElement | null>(null)
  /** Klockslaget då båten lade ut, så som spåret räknar. Flyttas när positionen rättar. */
  const start = useRef(0)
  const takt = useRef<Klocka>(nyKlocka(0))
  const skriv = useCallback((rad: string) => {
    const n = new Date()
    setLogg(l => [`${n.getHours()}.${String(n.getMinutes()).padStart(2, '0')}  ${rad}`, ...l].slice(0, 30))
  }, [])
  const minns = () => { try { localStorage.setItem(MINNE, `${start.current} ${nyckel}`) } catch { /* privat läge */ } }
  const glom = () => { try { localStorage.removeItem(MINNE) } catch { /* privat läge */ } }

  const spara = useCallback(async (baraSparad: boolean) => {
    setFel('')
    if (!baraSparad) setAndel(0)
    try {
      const b = await hamtaSpar(nyckel, plan, baraSparad, setAndel)
      if (b) { setSpar(b); setSparad(URL.createObjectURL(b.blob)); void sparaSidan() }
    } catch { setFel(t.natfel) }
    setAndel(null)
  }, [nyckel, plan, t])

  // Ligger turen redan i telefonen behöver den inte hämtas igen. Pågick en tur har telefonen stängt sidan.
  useEffect(() => {
    // Från startsidan är valet redan gjort. Då sparas turen på en gång.
    const q = new URLSearchParams(window.location.search)
    void spara(q.get('spara') !== '1' && !q.has('g'))
    // Kommer man hit mitt i en resa vet länken när båten lade ut, i sekunder. Då är det bara att spara och fortsätta.
    const avgick = parseInt(new URLSearchParams(window.location.search).get('n') ?? '', 36) * 1000
    if (avgick && Date.now() - avgick > 0 && Date.now() - avgick < plan.langd * 1000) { setBruten(avgick); setMitt(true); return }
    try {
      const [nar, vilken] = (localStorage.getItem(MINNE) ?? '').split(' '), s = Number(nar), gatt = (Date.now() - s) / 1000
      if (s && vilken === nyckel && gatt > 0 && gatt < plan.langd) setBruten(s)
      else if (s && gatt > 2 * 3600) localStorage.removeItem(MINNE)
    } catch { /* privat läge */ }
  }, [spara, nyckel, plan])

  useEffect(() => {
    const a = new Audio()
    a.preload = 'auto'
    ljud.current = a
    let stannade = 0
    const gar = () => {
      setSpelar(true)
      if (!stannade) return
      const borta = (Date.now() - stannade) / 1000
      stannade = 0
      // Den som tryckte på Hör igen medan han var pausad ska få höra den, inte flyttas fram till båten.
      if (omigen.current) { omigen.current = false; return }
      const till = efterAvbrott(Math.max((Date.now() - start.current) / 1000, golv()), a.currentTime, matt.current.DELAR, matt.current.langd, hogst.current)
      if (till !== null) flytta(a, till)
      skriv(`Fortsatte efter ${tid(borta)}`)
    }
    const stannar = () => {
      setSpelar(false)
      if (a.ended) return
      stannade = Date.now()
      skriv('Ljudet pausades')
    }
    const slut = () => { hogst.current = matt.current.langd; setSpelar(false); setPa(false); setFramme(true); glom(); skriv('Hela turen spelad') }
    const tick = () => {
      setNu(a.currentTime)
      if (a.paused || a.seeking) return
      hogst.current = Math.max(hogst.current, a.currentTime)
      // Båten är där klockan räknar att den är. Var den sen förut är den nog det nu också.
      const mal = malNu(takt.current, Date.now())
      start.current = Date.now() - mal * 1000
      if (Math.abs(mal - a.currentTime) < SLARV) return
      const till = rattaTill(Math.max(mal, golv()), a.currentTime, matt.current.DELAR, matt.current.langd, SLARV, hogst.current)
      if (till === null) return
      if (Math.abs(till - a.currentTime) > 3 * SLARV) skriv(`Klockan flyttade ljudet ${tid(Math.abs(till - a.currentTime))} ${till > a.currentTime ? 'framåt' : 'bakåt'}`)
      flytta(a, till)
    }
    a.addEventListener('playing', gar); a.addEventListener('pause', stannar); a.addEventListener('ended', slut); a.addEventListener('timeupdate', tick)
    return () => {
      a.removeEventListener('playing', gar); a.removeEventListener('pause', stannar); a.removeEventListener('ended', slut); a.removeEventListener('timeupdate', tick)
      a.pause(); a.removeAttribute('src'); a.load()
    }
  }, [skriv, flytta])

  // Kvittot: hur länge skärmen var släckt, och om ljudet gick hela tiden.
  useEffect(() => {
    if (!pa) return
    let slackt = 0, da = 0
    const byt = () => {
      const a = ljud.current
      if (!a) return
      if (document.visibilityState === 'hidden') { slackt = Date.now(); da = a.currentTime; return }
      if (!slackt) return
      const borta = (Date.now() - slackt) / 1000, stilla = borta - (a.currentTime - da)
      slackt = 0
      setNu(a.currentTime)
      if (borta < STILLA) return
      skriv(`Sidan var borta i ${tid(borta)}. ${stilla > STILLA ? `Ljudet stod still i ${tid(stilla)}` : 'Ljudet gick hela tiden'}`)
    }
    document.addEventListener('visibilitychange', byt)
    return () => document.removeEventListener('visibilitychange', byt)
  }, [pa, skriv])

  const del = DELAR.find(d => nu >= d.fran && nu < d.till)
  useEffect(() => { if (del) { vantat.current = 0; setVantar(false) } }, [del])
  const nasta = DELAR.find(d => d.fran > nu && !d.id.startsWith('snack-'))
  const rad = useMemo(() => {
    const k = del && klipp.get(del.id)
    // Klockan klingar ut innan han börjar tala. Då finns ingen text än.
    if (!del || !k || nu < del.talar) return ''
    const egen = barn ? LJUD[ljudnyckel(L, sprak, `barn-${del.id}`, riktning)] : undefined
    const tider = (egen ?? LJUD[ljudnyckel(L, sprak, del.id, riktning)])?.tider ?? []
    const i = Math.max(0, tider.filter(x => nu - del.talar >= x).length - 1)
    return skrift(meningar(k, sprak, riktning, !!egen)[i] ?? '', sprak)
  }, [del, nu, klipp, barn, L, sprak, riktning])

  // Det som syns på låsskärmen. Bara spela och paus: ett tryck på framåt i fickan skulle ge fel ö.
  const titel = del ? namn(del.id) : t.lyssnar

  // Båten på kartan åker efter ljudet, som rättas av positionen. Släckt skärm ritar ingenting.
  useEffect(() => {
    if (!pa) return
    let bild = 0
    const steg = () => {
      const a = ljud.current
      if (a) bat.current = { km: kmVid(a.currentTime / 60, tur, riktning, L), riktning }
      bild = requestAnimationFrame(steg)
    }
    bild = requestAnimationFrame(steg)
    return () => cancelAnimationFrame(bild)
  }, [pa, tur, riktning, L])
  const nuKlipp = del ? klipp.get(del.id) : undefined, hordaId = framme ? DELAR.map(d => d.id) : DELAR.filter(d => d.till <= Math.max(nu, hogst.current)).map(d => d.id)
  const platser = L.klipp.filter(k => k.lat !== undefined), passerade = platser.filter(k => hordaId.includes(k.id) && !forbi.includes(k.id))
  const senaste = pa && !del ? DELAR.filter(d => d.till <= nu && !forbi.includes(d.id) && d.id !== 'hej' && d.id !== 'gata' && !d.id.startsWith('snack-')).at(-1)?.id : undefined
  const senasteO = platser.find(k => k.id === (nuKlipp?.lat !== undefined ? nuKlipp.id : passerade.length ? DELAR.filter(d => d.till <= nu && passerade.some(p => p.id === d.id)).at(-1)?.id : undefined))
  const berattelse = (id: string) => id !== 'hej' && id !== 'gata' && !id.startsWith('snack-')
  /** Det man har hört och det man missade, i ordning. */
  const hittills = DELAR.filter(d => berattelse(d.id) && hordaId.includes(d.id))
  /** Hinner han säga det innan nästa ö? Annars skulle den nya bli lidande. */
  const hinns = (d: Del) => !del && !!nasta && malNu(takt.current, Date.now()) + d.till - d.talar + 5 < nasta.fran
  const igen = (d: Del) => {
    const a = ljud.current
    if (!a || !hinns(d)) return
    setForbi(f => f.filter(x => x !== d.id))
    a.currentTime = d.talar
    if (a.paused) { omigen.current = true; a.play().catch(() => { omigen.current = false }) }
  }
  /** Efter resan finns alla historier kvar att lyssna på. */
  const [efterat, setEfterat] = useState<string | null>(null)
  const lyssnaEfter = (id: string) => {
    tyst()
    if (efterat === id) { setEfterat(null); return }
    const k = klipp.get(id), egen = barn && ljudnyckel(L, sprak, `barn-${id}`, riktning) in LJUD
    if (!k) return
    setEfterat(id)
    const klar = () => setEfterat(null)
    las({ nyckel: ljudnyckel(L, sprak, egen ? `barn-${id}` : id, riktning), rader: meningar(k, sprak, riktning, egen), sprak, ljud: true, vidMening: () => {}, klar, stoppad: klar })
  }
  useEffect(() => tyst, [])
  // Det man hörde på vägen ut minns telefonen till hemresan.
  useEffect(() => {
    if (framme && riktning === 'ut') sparaHort(L.variantAv ?? L.id, DELAR.map(d => d.id).filter(id => !forbi.includes(id)))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [framme])
  const hort = useMemo(() => (riktning === 'hem' ? nyligenHort(L.variantAv ?? L.id) : []), [riktning, L])
  const missade = useMemo(() => (hort.length > 3 ? planFor(L, riktning, tur, sprak, barn).map(p => p[0]).filter(id => id !== 'hej' && id !== 'gata' && id !== 'slut' && id !== L.svar.id && !hort.includes(id)) : []), [hort, L, riktning, tur, sprak, barn])
  const kortTill = (id: string) => kortFor(L.id, id, sprak, barn)
  /** Frågorna om det man har hört, i ordning, och gåtan sist. */
  const sport = [...hittills.filter(d => !forbi.includes(d.id)).map(d => kortTill(d.id)), kortTill(GATA)].filter((k): k is Kort => k !== null)
  const gatkort = kortTill(GATA)!
  // Res tillsammans. Telefonen berättar om sig själv, och visar de andras poäng på kartan.
  const [tackt, setTackt] = useState(0)
  const turId = `${L.id}-${riktning}${barn ? '-barn' : ''}`
  const [lade, setLade] = useState<number | null>(null)
  const ejGissad = sport.filter(k => k.id !== GATA || klar(spel, GATA)), { poang, max } = stallning(spel, ejGissad)
  const egna: Rad1[] = spel.namn.map((n, i) => ({ id: `${spel.rid}${i}`, namn: n.trim() || t.du, poang: poang[i]!, max }))
  const grupp = useGrupp(turId, egna, Object.keys(spel.svar).filter(id => klar(spel, id)), lade)
  const bjudIn = !!grupp.kod && grupp.vard
  const gruppStart = !pa && !framme ? avgick(grupp.andra, turId, langd, Date.now()) : null
  /** Facit väntar en liten stund på de andra, så att ingen kan titta på grannens skärm. Den som är borta väntar vi inte på. */
  const [svarade, setSvarade] = useState<{ id: string; vid: number } | null>(null)
  const [, tick] = useState(0)
  useEffect(() => {
    if (!svarade) return
    const id = window.setTimeout(() => tick(n => n + 1), VANTA + 100)
    return () => window.clearTimeout(id)
  }, [svarade])
  const vantaPa = (id: string) => (svarade?.id === id && Date.now() - svarade.vid < VANTA ? vantarPa(grupp.andra, id, Date.now()) : [])
  const svaraGrupp = (id: string, v: number) => { if (grupp.kod) setSvarade({ id, vid: Date.now() }); svar(id, v) }
  const svarFran = DELAR.find(d => d.id === L.svar.id)?.fran ?? Infinity
  const fragar = pa && !del && nu >= svarFran - FRAGA_FORE * 60 && nu < svarFran
  const nyss = senaste && !fragar ? kortTill(senaste) : null
  const pakarta = useKvar(nyss, pa && !fragar)
  const nalar: Nal[] = platser.map(k => ({
    id: k.id, namn: ord(k.namn, sprak), lat: k.lat!, lng: k.lng!, liten: k.liten,
    lage: pa && k.id === del?.id ? 'nu' : hordaId.includes(k.id) ? 'klar' : pa && k.id === nasta?.id && !(k.id === L.svar.id && fragar) ? 'nasta' : 'vantar',
  }))
  const vy: Vy = !pa ? { typ: framme ? 'runt' : 'allt' }
    : nuKlipp?.lat !== undefined && nuKlipp.lng !== undefined ? { typ: 'plats', lat: nuKlipp.lat, lng: nuKlipp.lng, sida: sidaFor(nuKlipp, riktning) }
      : { typ: 'bat', sida: 'v' }
  const vart = nuKlipp ? vartTitta(nuKlipp, sprak, riktning) : ''
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : undefined
    if (!pa || !ms) return
    ms.metadata = new MediaMetadata({ title: titel, artist: 'Thorkel ombord', album: `${fran} → ${till}`, artwork: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] })
    const satt = (h: MediaSessionAction, f: (() => void) | null) => { try { ms.setActionHandler(h, f) } catch { /* äldre webbläsare */ } }
    satt('play', () => { ljud.current?.play().catch(() => {}) })
    satt('pause', () => ljud.current?.pause())
    for (const h of ['seekforward', 'seekbackward', 'seekto', 'nexttrack', 'previoustrack'] as const) satt(h, null)
  }, [pa, titel, fran, till])

  const borja = (nar: number | null) => {
    const a = ljud.current
    if (!a || !sparad) return
    start.current = nar ?? Date.now()
    hogst.current = 0
    setLade(start.current)
    takt.current = nyKlocka(Date.now(), nar === null ? 0 : (Date.now() - nar) / 1000)
    trackEvent('ombord_ficka', { linje: L.id, riktning, sprak, barn, fortsatt: nar !== null })
    minns()
    // Från och med nu gäller tiden i minnet. Den flyttas när positionen rättar, det gör inte länkens.
    window.history.replaceState(null, '', `/ombord/ficka?l=${L.id}&h=${riktning}&t=${tur}&s=${sprak}${barn ? '&b=1' : ''}`)
    setLogg([]); setFel(''); setBruten(null); setPa(true); setFramme(false); setForbi([])
    // En ny resa börjar på noll, även för den som hänger med en grupp som redan har lagt ut.
    if (nar === null || (nar === gruppStart && bruten === null)) nyttLag()
    fragaPlats()
    a.src = sparad
    const vid = nar === null ? 0 : efterAvbrott((Date.now() - nar) / 1000, 0, DELAR, langd) ?? 0
    a.addEventListener('loadedmetadata', () => { flytta(a, vid) }, { once: true })
    a.play().then(() => skriv(nar === null ? 'Båten lade ut' : 'Fortsatte där båten är')).catch(() => { setFel(t.ljudfel); setPa(false) })
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }
  /** Man hann inte trycka. Han hälsar, och positionen flyttar fram honom så fort han är tyst. */
  const redan = () => { borja(null); takt.current.osaker = Infinity; setGps('letar') }
  const sluta = () => {
    ljud.current?.pause()
    glom(); setPa(false); setGps('av'); setNu(0); setLade(null)
  }
  /** För provet hemma: strax före nästa historia. */
  const hoppa = () => {
    const a = ljud.current
    if (!a || !nasta) return
    const till = Math.max(a.currentTime, nasta.fran - 10)
    start.current = Date.now() - till * 1000
    takt.current = nyKlocka(Date.now(), till)
    minns()
    flytta(a, till)
  }

  // Positionen rättar tiden. Telefonen lämnar den bara medan sidan syns.
  const gpsPa = gps !== 'av' && gps !== 'nej'
  useEffect(() => {
    if (!pa || !gpsPa) return
    if (!('geolocation' in navigator)) { setGps('nej'); return }
    let forra: { km: number; vid: number } | null = null
    const id = navigator.geolocation.watchPosition(p => {
      const a = ljud.current, bor = takt.current.osaker === Infinity ? forra?.km : kmVid(malNu(takt.current, Date.now()) / 60, tur, riktning, L)
      // Efter en stund med släckt skärm vet klockan bättre än förra positionen var på linjen båten är.
      const har = motLinjen(p.coords.latitude, p.coords.longitude, L, bor === undefined ? undefined : framat(bor, riktning))
      if (!a || a.paused) return
      if (har.bortKm > LANGT_BORT_KM) { setGps('borta'); return }
      if (!rimligt(forra, har.km, p.timestamp, p.coords.accuracy)) return
      forra = { km: har.km, vid: p.timestamp }
      setGps('med')
      // Vid kajen vet positionen inte om båten har lagt ut.
      if (Math.abs(har.km - (riktning === 'ut' ? 0 : L.langdKm)) < 0.2) return
      const plats = minutVid(har.km, tur, riktning, L) * 60
      // Klev man på mitt i vet vi först nu var resan började.
      takt.current = takt.current.osaker === Infinity ? nyKlocka(Date.now(), plats, 15) : fast(takt.current, Date.now(), plats)
      start.current = Date.now() - plats * 1000
      minns()
      const till = rattaTill(Math.max(plats, golv()), a.currentTime, matt.current.DELAR, matt.current.langd, SLARV_PLATS, hogst.current, id => { const k = L.klipp.find(x => x.id === id); return k?.lat !== undefined && pekarRatt(k, har.km, riktning, L) })
      if (till === null) return
      if (Math.abs(till - a.currentTime) > SLARV) skriv(`Platsen flyttade ljudet ${tid(Math.abs(till - a.currentTime))} ${till > a.currentTime ? 'framåt' : 'bakåt'}`)
      flytta(a, till)
    }, e => { if (e.code === e.PERMISSION_DENIED) sattPlats(false); setGps(e.code === e.PERMISSION_DENIED ? 'nej' : 'letar') }, { enableHighAccuracy: true, maximumAge: 4000 })
    return () => navigator.geolocation.clearWatch(id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pa, gpsPa, skriv, L, riktning, tur])

  return (
    <div className="ob">
      <style>{OB_CSS + PASS_CSS + SPORT_CSS + GRUPP_CSS + DAGENS_CSS + CSS}</style>
      <main className="ob-ficka">
        <div className="ob-ficka-topp">
          <Link href={`/ombord?l=${L.id}&h=${riktning}&t=${tur}&s=${sprak}${barn ? '&b=1' : ''}`} prefetch={false} className="ob-rund" aria-label={t.tillbaka}><Icon name="chevronLeft" size={18} stroke={2.4} /></Link>
          {/* Under resan behöver kartan platsen. */}
          {pa && <><span className={del && spelar ? 'ob-figur ob-pratar' : 'ob-figur'}><ThorkelAvatar size={44} talking={!!del && spelar} priority /><span aria-hidden><i /><i /><i /><i /></span></span><h1>{fran} → {till}</h1></>}
        </div>
        {!pa && <div className="ob-topp">
          <span className={del && spelar ? 'ob-figur ob-pratar' : 'ob-figur'}><ThorkelAvatar size={60} talking={!!del && spelar} priority /><span aria-hidden><i /><i /><i /><i /></span></span>
          <div><h1>{t.titel}</h1><p className="ob-under">{fran} → {till}, {Math.round(langd / 60)} min{barn ? `, ${t.barn}` : ''}</p></div>
        </div>}

        <div className="ob-ficka-karta" data-resa={pa} style={{ '--lyft': '0px' } as CSSProperties}>
          <OmbordKarta sprak={sprak} linje={L} bat={bat} nalar={nalar} vy={vy} tackt={tackt ? tackt + 24 : 0} luftTopp={tackt ? 28 : 56} onNal={() => {}} foljText={t.folj} etikett={t.karta} />
          {/* Frågan ligger på kartan, så att man kan följa båten medan man svarar. */}
          {pa && fragar && <FragaPaKartan key="gatan" kort={gatkort} spel={spel} sprak={sprak} svar={svar} dold hojd={setTackt} />}
          {pakarta && <FragaPaKartan key={pakarta.id} kort={pakarta} spel={spel} sprak={sprak} svar={svaraGrupp} dold={vantaPa(pakarta.id).length > 0} vantar={<Vantar vem={vantaPa(pakarta.id)} sprak={sprak} />} hojd={setTackt} />}
          <PaKartan g={grupp} egna={egna} sprak={sprak} />
          {nuKlipp?.foto && (
            <figure className="ob-vykort" key={nuKlipp.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vykortUrl(nuKlipp.foto.url)} alt="" />
              <figcaption>{ord(nuKlipp.namn, sprak)}</figcaption>
            </figure>
          )}
        </div>

        {framme && !pa && (
          <>
            <p className="ob-text">{t.tack}</p>
            {L.tidtabell && riktning === 'ut' && <a className="ob-missad ob-hem" href={L.tidtabell.url} target="_blank" rel="noopener noreferrer"><Icon name="ship" size={22} /><span>{t.hemat}<b>{L.tidtabell.bolag}</b></span><Icon name="chevronRight" size={18} stroke={2.2} /></a>}
            {riktning === 'ut' && <Landat slug={L.vidare[0]![0]} sprak={sprak} />}
            {!flera && <Facit linje={L.id} sprak={sprak} vald={gissning} />}
            <Resultat spel={spel} kort={sport} sprak={sprak} svar={svar} namnge={namnge} grupp={grupp.kod && grupp.andra.length ? gemensam(egna, grupp.andra) : undefined} />
            {/* Bara den som har varit med på riktigt räknas, inte den som har hoppat sig fram hemma. */}
            {DAGENS_PA && max >= 3 && ejGissad.every(k => klar(spel, k.id)) && lade !== null && Date.now() - lade > langd * 600 && <DagensBat linje={L.id} sprak={sprak} poang={poang} max={max} />}
            <h2>{t.igen}</h2>
            <ul className="ob-lista">
              {DELAR.filter(d => berattelse(d.id)).map(d => (
                <li key={d.id}><button type="button" className="ob-rad ob-rad-lag" onClick={() => lyssnaEfter(d.id)}>
                  <span className="ob-rad-namn">{namn(d.id)}{forbi.includes(d.id) && <small>{t.missad}</small>}</span>{efterat === d.id ? <PausIkon /> : <PlayIkon />}
                </button></li>
              ))}
            </ul>
            <Stamplar har={stamplar} sprak={sprak} klipp={L.klipp} vand={vandStampel} />
            <Resekort linje={L} sprak={sprak} fran={fran} till={till} kmFran={riktning === 'ut' ? 0 : L.langdKm} kmTill={riktning === 'ut' ? L.langdKm : 0} oar={passerade.map(k => ord(k.namn, sprak))} lost={gissning === FRAGOR[L.id].ratt} prov={false} />
            <Skargardspass har={stamplar} sprak={sprak} />
          </>
        )}
        {!pa && !framme && (
          <>
            <p className="ob-text ob-text-lag">{t.hur}</p>
            <p className="ob-under ob-galler"><Icon name="info" size={16} stroke={2.2} /><span>{t.galler(fran)}</span></p>
            {missade.length > 0 && bruten === null && (
              <div className="ob-seg" role="group" aria-label={t.hemresan} style={{ marginTop: 14 }}>
                <button type="button" aria-pressed={!val.nya} onClick={() => byt({ ...val, nya: undefined })}>{t.allt}</button>
                <button type="button" aria-pressed={!!val.nya} onClick={() => byt({ ...val, nya: missade })}>{t.bara} ({missade.length})</button>
              </div>
            )}
            {/* Den som just har skapat gruppen ska bjuda in först. Sedan kommer knappen för att lägga ut. */}
            {bruten === null && bjudIn && <Rum g={grupp} sprak={sprak} namn={spel.namn} namnge={namnge} lank={k => `${window.location.origin}/ombord/ficka?l=${L.id}&h=${riktning}&t=${tur}&s=${sprak}${barn ? '&b=1' : ''}&g=${k}`} />}
            {gruppStart !== null && bruten === null && sparad && <button type="button" className="ob-start" onClick={() => borja(gruppStart)}><Icon name="ship" size={20} />{t.hang}</button>}
            {bruten !== null && sparad && (
              <>
                {!mitt && <div className="ob-ruta" role="status">{t.stangdes}</div>}
                <button type="button" className="ob-start" onClick={() => borja(bruten)}><PlayIkon />{t.fortsatt}</button>
              </>
            )}
            {sparad
              ? <>
                  <button type="button" className={bruten !== null || gruppStart !== null ? 'ob-start ob-start-ljus' : 'ob-start'} onClick={() => borja(null)}><Icon name="ship" size={20} />{t.nu}</button>
                  {bruten === null && <button type="button" className="ob-start ob-start-ljus" onClick={redan}>{t.redan}</button>}
                </>
              : <button type="button" className="ob-start" disabled={andel !== null} onClick={() => void spara(false)}>{andel === null ? t.spara : `${t.sparar}, ${Math.round(andel * 100)} %`}</button>}
            {bruten === null && !bjudIn && <Rum g={grupp} sprak={sprak} namn={spel.namn} namnge={namnge} lank={k => `${window.location.origin}/ombord/ficka?l=${L.id}&h=${riktning}&t=${tur}&s=${sprak}${barn ? '&b=1' : ''}&g=${k}`} />}
            {bruten === null && !grupp.kod && <Lag spel={spel} sprak={sprak} namnge={namnge} />}
            {sparad && <p className="ob-sparat ob-klart" role="status"><Icon name="check" size={15} stroke={2.8} />{t.klart}</p>}
          </>
        )}

        {pa && (
          <>
            <p className="ob-ficka-tid"><b>{klocka(nu)}</b> {t.av} {klocka(Math.round(langd))}</p>
            <h2>{del ? namn(del.id) : nasta ? omTid((nasta.talar - nu) / 60, sprak) : t.framme}</h2>
            {vart && nuKlipp && <p className="ob-under"><b>{vart}.</b> {kannetecken(nuKlipp, sprak, L)}</p>}
            <p className={rad ? storText(rad) : 'ob-text'} aria-live={rad && spelar ? 'off' : 'polite'}><span key={rad}>{rad || (vantar && !del && nasta ? t.vantar : nasta ? `${t.harnast}: ${namn(nasta.id)}. ${val.ringer ? t.las : t.lasUtan}` : t.tack)}</span></p>
            <div className="ob-knappar">
              <button type="button" className="ob-play" onClick={() => { const a = ljud.current; if (a) { if (a.paused) a.play().catch(() => {}); else a.pause() } }}>{spelar ? <PausIkon /> : <PlayIkon />}{spelar ? t.paus : t.fortsatt}</button>
            </div>
            {!del && hordaId.includes(L.svar.id) && (!flera ? <Facit linje={L.id} sprak={sprak} vald={gissning} /> : klar(spel, GATA) && <FragaKort kort={gatkort} spel={spel} sprak={sprak} svar={svar} />)}
            {!del && <Stallning spel={spel} kort={sport} sprak={sprak} />}
            {senasteO && <SerDen key={senasteO.id} klipp={senasteO} sprak={sprak} har={stamplar.includes(senasteO.id)} ge={geStampel} />}
            {senaste && (!nyss || klar(spel, nyss.id)) && <Betyg key={`betyg-${senaste}`} linje={L.id} klipp={senaste} plats={platser.some(k => k.id === senaste)} sprak={sprak} satt="ficka" />}
            {gps === 'av' && <button type="button" className="ob-start ob-start-ljus" onClick={() => setGps('letar')}>{t.ratta}</button>}
            {gps !== 'av' && <p className="ob-under" role="status">{t.gps[gps]}</p>}
            {hittills.length > 0 && !del && (
              <details className="ob-fler">
                <summary>{t.igen}<Icon name="chevronRight" size={18} stroke={2.2} /></summary>
                <ul className="ob-lista">
                  {[...hittills].reverse().map(d => (
                    <li key={d.id}><button type="button" className="ob-rad ob-rad-lag" disabled={!hinns(d)} onClick={() => igen(d)}>
                      <span className="ob-rad-namn">{namn(d.id)}{(forbi.includes(d.id) || !hinns(d)) && <small>{hinns(d) ? t.missad : t.hinnsInte}</small>}</span><PlayIkon />
                    </button></li>
                  ))}
                </ul>
              </details>
            )}
            <div className="ob-ficka-rad">
              {nasta && <button type="button" onClick={hoppa}>{t.hoppa}</button>}
              <button type="button" onClick={sluta}>{t.sluta}</button>
            </div>
          </>
        )}
        {fel && <div className="ob-ruta" role="alert">{fel}</div>}

        {/* Kvittot för den som provar på båten. Bara på svenska. */}
        {sprak === 'sv' && logg.length > 0 && (
          <>
            <h2>Så gick provet</h2>
            <ul className="ob-ficka-logg">{logg.map((l, i) => <li key={logg.length - i}>{l}</li>)}</ul>
          </>
        )}
        <p className="ob-fin">{t.fin}</p>
      </main>
    </div>
  )
}

const CSS = `
.ob-ficka{max-width:480px;margin:0 auto;box-sizing:border-box;padding:calc(10px + env(safe-area-inset-top,0px)) 20px calc(var(--nav-h,64px) + env(safe-area-inset-bottom,0px) + 32px)}
.ob-ficka .ob-topp{margin-top:12px}
.ob-ficka-karta{position:relative;z-index:0;--karta-h:min(300px,38svh);height:var(--karta-h);margin:14px 0 0;border-radius:20px;overflow:hidden}
.ob-ficka-karta[data-resa="true"]{--karta-h:min(420px,46svh)}
.ob-ficka-karta .ob-laddar{top:50%}
.ob-ficka-karta .ob-kallor{left:8px;right:0;white-space:normal}
@media (max-width:359px){.ob-ficka-karta .ob-fraga-karta{bottom:36px}}
.ob-ficka-topp{display:flex;align-items:center;gap:10px}
.ob .ob-ficka-topp h1{font-size:18px}
.ob-ficka .ob-ruta{margin:16px 0 0}
.ob-ficka .ob-start:disabled{opacity:.7;cursor:default}
.ob-ficka .ob-klart{margin-top:12px}
.ob-ficka-tid{margin:24px 0 0;font-size:16px;color:var(--txt2);font-variant-numeric:tabular-nums}
.ob-ficka-tid b{font-size:32px;font-weight:700;color:var(--txt);letter-spacing:-.02em}
.ob .ob-ficka-tid+h2{margin-top:12px}
.ob-ficka-rad{display:flex;justify-content:space-between;gap:12px;margin-top:8px}
.ob-ficka-rad button{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;display:inline-flex;align-items:center;font-size:14px;font-weight:600;color:var(--sea)}
.ob-ficka .ob-rad-lag{min-height:52px;padding:6px 0;color:var(--txt)}
.ob-ficka .ob-rad-lag:disabled{opacity:.6;cursor:default}
.ob-ficka-logg{list-style:none;margin:8px 0 0;padding:0;font-size:14px;line-height:1.45;color:var(--txt2);font-variant-numeric:tabular-nums}
.ob-ficka-logg li{padding:8px 0;border-top:1px solid var(--ob-linje)}
`
