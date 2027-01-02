'use client'

/** Frågesporten på skärmen: frågan efter historien, laget på samma telefon och tavlan efteråt. Reglerna finns i sport.ts. */
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import { trackEvent } from '@/lib/analytics'
import type { Sprak } from './data'
import { type Kort, GATA, klar, laggTill, MAX_LAG, NAMN_LANGD, nyttSpel, packa, placering, type Rad1, sparaSpel, sparatSpel, type Spel, stallning, svara, tavlan } from './sport'
import Kod from './Kod'

export const SPORT_T = {
  sv: { tur: 'Nu svarar', fraga: 'Fråga', ratt: 'Rätt!', fel: 'Nej. Rätt svar:', vanta: 'Svaren är låsta. Nu får vi se vad Thorkel säger.', poang: 'Poäng', tavla: 'Tävla mot varandra', tavlaHur: 'Thorkel ställer en fråga efter historierna. Skriv era namn, så turas ni om på den här telefonen.', namn: 'Namn', till: 'En till', bort: 'Ta bort', titel: 'Frågesporten', kvar: 'kvar att svara på', av: 'av', ledare: 'vann!', lika: 'Delad seger!', ditt: 'Skriv ditt namn, så kan ni jämföra era poäng', andra: 'Fler telefoner i sällskapet?', skanna: 'Låt de andra skanna koden med kameran. Skanna sedan deras.', dela: 'Skicka mina poäng', delad: 'Länken är kopierad', bara: 'Koden och länken skickar inget till oss.', spelare: 'Spelare', kod: 'Kod med poängen', jag: 'Du', gom: 'Göm frågan, den kommer igen efter resan' },
  en: { tur: 'Now it is', fraga: 'Question', ratt: 'Right!', fel: 'No. The right answer:', vanta: 'The answers are locked. Let us see what Thorkel says.', poang: 'Points', tavla: 'Compete with each other', tavlaHur: 'Thorkel asks a question after the stories. Write your names and take turns on this phone.', namn: 'Name', till: 'One more', bort: 'Remove', titel: 'The quiz', kvar: 'left to answer', av: 'of', ledare: 'won!', lika: 'A shared win!', ditt: 'Write your name, then you can compare your points', andra: 'More phones in your group?', skanna: 'Let the others scan the code with the camera. Then scan theirs.', dela: 'Send my points', delad: 'Link copied', bara: 'The code and the link send nothing to us.', spelare: 'Player', kod: 'Code with the points', jag: 'You', gom: 'Hide the question, it comes back after the trip' },
  de: { tur: 'Jetzt antwortet', fraga: 'Frage', ratt: 'Richtig!', fel: 'Nein. Die richtige Antwort:', vanta: 'Die Antworten stehen fest. Mal sehen, was Thorkel sagt.', poang: 'Punkte', tavla: 'Gegeneinander spielen', tavlaHur: 'Thorkel stellt nach den Geschichten eine Frage. Schreibt eure Namen auf und wechselt euch an diesem Telefon ab.', namn: 'Name', till: 'Noch jemand', bort: 'Entfernen', titel: 'Das Quiz', kvar: 'noch offen', av: 'von', ledare: 'hat gewonnen!', lika: 'Geteilter Sieg!', ditt: 'Schreib deinen Namen, dann könnt ihr eure Punkte vergleichen', andra: 'Mehr Telefone in eurer Gruppe?', skanna: 'Lass die anderen den Code mit der Kamera scannen. Scanne danach ihren.', dela: 'Meine Punkte schicken', delad: 'Link kopiert', bara: 'Der Code und der Link schicken nichts an uns.', spelare: 'Spieler', kod: 'Code mit den Punkten', jag: 'Du', gom: 'Frage ausblenden, sie kommt nach der Fahrt wieder' },
} as const

/** Spelet på en tur. Sparas i telefonen, så att en omladdning till havs inte nollar poängen. */
export function useSpel(tur: string) {
  const [spel, setSpel] = useState<Spel>(() => nyttSpel(tur, [''], 0))
  useEffect(() => { setSpel(sparatSpel(tur) ?? nyttSpel(tur)) }, [tur])
  const satt = useCallback((f: (s: Spel) => Spel) => setSpel(s => { const ny = f(s); sparaSpel(ny); return ny }), [])
  return {
    spel,
    svar: useCallback((id: string, val: number) => satt(s => svara(s, id, val)), [satt]),
    namnge: useCallback((namn: string[]) => satt(s => ({ ...s, namn })), [satt]),
    /** En ny resa. Laget är detsamma. */
    omigen: useCallback(() => satt(s => nyttSpel(s.tur, s.namn)), [satt]),
  }
}

const kalla = (s: Spel, i: number, sprak: Sprak) => s.namn[i]?.trim() || (s.namn.length > 1 ? `${SPORT_T[sprak].spelare} ${i + 1}` : SPORT_T[sprak].jag)

/** En fråga. Är man flera svarar man i tur och ordning, och ingen ser vad de andra valde förrän alla är klara. */
export function FragaKort({ kort, spel, sprak, svar, dold }: { kort: Kort; spel: Spel; sprak: Sprak; svar: (id: string, val: number) => void; /** Visa inte facit än. */ dold?: boolean }) {
  const t = SPORT_T[sprak], givna = spel.svar[kort.id] ?? [], fardig = klar(spel, kort.id), flera = spel.namn.length > 1
  const visa = fardig && !dold
  const mitt = givna[0]
  return (
    <div className="ob-gissa ob-sport" role="group" lang={sprak} aria-label={kort.fraga}>
      {flera && !fardig && <p className="ob-sport-tur">{t.tur} <b>{kalla(spel, givna.length, sprak)}</b></p>}
      <strong>{kort.fraga}</strong>
      {/* Ny nyckel för varje spelare: fokus och tryckt läge får inte avslöja förra svaret. */}
      <div key={fardig ? 'klar' : givna.length} data-tre={kort.val.length === 3}>
        {kort.val.map((v, i) => (
          <button key={v} type="button" disabled={fardig} data-ratt={visa && i === kort.ratt} data-fel={visa && !flera && i === mitt && i !== kort.ratt} onClick={() => svar(kort.id, i)}>
            {visa && i === kort.ratt && <Icon name="check" size={16} stroke={2.8} />}{v}
          </button>
        ))}
      </div>
      <p role="status">
        {fardig && dold && kort.id === GATA && t.vanta}
        {visa && !flera && (mitt === kort.ratt ? <b>{t.ratt} +{kort.poang}</b> : `${t.fel} ${kort.val[kort.ratt]}`)}
        {visa && flera && givna.map((g, i) => `${kalla(spel, i, sprak)} ${g === kort.ratt ? `+${kort.poang}` : '0'}`).join(', ')}
      </p>
    </div>
  )
}

/** Så länge står facit kvar på kartan, i millisekunder. */
const FACIT = 6000
/** Så länge står en obesvarad fråga kvar när nästa historia har börjat. */
const KVAR = 40_000

/** Frågan på kartan. Den försvinner inte i samma stund som Thorkel börjar prata igen, för då hinner ingen svara (Max 2027-01-02). */
export function useKvar(kort: Kort | null, pa: boolean): Kort | null {
  const [kvar, setKvar] = useState<Kort | null>(null), senast = useRef(kort), id = kort?.id
  if (kort) senast.current = kort
  useEffect(() => {
    if (!pa) { setKvar(null); return }
    if (id) { setKvar(senast.current); return }
    const t = window.setTimeout(() => setKvar(null), KVAR)
    return () => window.clearTimeout(t)
  }, [id, pa])
  return pa ? kort ?? kvar : null
}

/** Frågan längst ner på kartan (Max 2027-01-02), så att man kan följa båten medan man svarar. Ett kryss gömmer den, då kommer den efter resan. */
export function FragaPaKartan({ kort, spel, sprak, svar, dold, vantar, hojd, gomd }: { /** När någon trycker på krysset. */ gomd?: () => void; kort: Kort; spel: Spel; sprak: Sprak; svar: (id: string, val: number) => void; dold?: boolean; vantar?: ReactNode; /** Så mycket av kartan som täcks, i punkter. Kameran flyttar upp båten lika mycket. */ hojd: (px: number) => void }) {
  const [borta, setBorta] = useState(false), ruta = useRef<HTMLDivElement>(null), fardig = klar(spel, kort.id)
  // Var den redan besvarad när rutan kom upp behöver den inte visas igen.
  const fore = useRef(fardig)
  const visas = !borta && !fore.current
  useEffect(() => {
    // Gåtans svar kommer först om några minuter. Kartan ska inte vara skymd så länge.
    if (!fardig || (dold && kort.id !== GATA)) return
    const id = window.setTimeout(() => setBorta(true), FACIT)
    return () => window.clearTimeout(id)
  }, [fardig, dold, kort.id])
  useEffect(() => {
    const e = ruta.current
    if (!visas || !e) { hojd(0); return }
    const o = new ResizeObserver(() => hojd(e.offsetHeight))
    o.observe(e)
    return () => { o.disconnect(); hojd(0) }
  }, [visas, hojd])
  if (!visas) return null
  return (
    <div className="ob-fraga-karta" ref={ruta}>
      <FragaKort kort={kort} spel={spel} sprak={sprak} svar={svar} dold={dold} />
      {vantar}
      <button type="button" className="ob-fraga-bort" aria-label={SPORT_T[sprak].gom} onClick={() => { setBorta(true); gomd?.() }}><Icon name="x" size={18} stroke={2.4} /></button>
    </div>
  )
}

/** Ställningen på en rad under resan. */
export function Stallning({ spel, kort, sprak }: { spel: Spel; kort: Kort[]; sprak: Sprak }) {
  const { poang } = stallning(spel, kort)
  if (!Object.keys(spel.svar).length) return null
  return <p className="ob-under ob-sport-rad"><Icon name="trophy" size={16} stroke={2.2} />{spel.namn.length > 1 ? spel.namn.map((_, i) => `${kalla(spel, i, sprak)} ${poang[i]}`).join(', ') : `${SPORT_T[sprak].poang} ${poang[0]}`}</p>
}

/** Före resan: vilka är med på den här telefonen? */
export function Lag({ spel, sprak, namnge }: { spel: Spel; sprak: Sprak; namnge: (n: string[]) => void }) {
  const t = SPORT_T[sprak], n = spel.namn
  return (
    <details className="ob-fler ob-sport-lag">
      <summary>{t.tavla}<Icon name="chevronRight" size={18} stroke={2.2} /></summary>
      <p className="ob-under">{t.tavlaHur}</p>
      {n.map((x, i) => (
        <div key={i}>
          <input value={x} maxLength={NAMN_LANGD} autoComplete="off" placeholder={`${t.namn} ${i + 1}`} aria-label={`${t.namn} ${i + 1}`} onChange={e => namnge(n.map((y, j) => (j === i ? e.target.value : y)))} />
          {n.length > 1 && <button type="button" aria-label={`${t.bort} ${x || `${t.spelare} ${i + 1}`}`} onClick={() => namnge(n.filter((_, j) => j !== i))}><Icon name="x" size={18} stroke={2.4} /></button>}
        </div>
      ))}
      {n.length < MAX_LAG && <button type="button" className="ob-lankknapp" onClick={() => namnge([...n, ''])}><Icon name="plus" size={16} stroke={2.6} />{t.till}</button>}
    </details>
  )
}

/** Alla som har räknats ihop, bäst först. */
export function Tavla({ rader, sprak }: { rader: Rad1[]; sprak: Sprak }) {
  const t = SPORT_T[sprak], etta = rader.filter(r => placering(rader, r) === 1)
  if (!rader.length) return null
  return (
    <>
      {rader.length > 1 && etta[0]!.poang > 0 && <p className="ob-sport-vann"><Icon name="trophy" size={22} stroke={2.2} />{etta.length > 1 ? t.lika : `${etta[0]!.namn} ${t.ledare}`}</p>}
      <ol className="ob-tavla">
        {rader.map(r => <li key={r.id} data-etta={rader.length > 1 && placering(rader, r) === 1}><span>{placering(rader, r)}</span><b>{r.namn}</b><span>{r.poang} {t.av} {r.max}</span></li>)}
      </ol>
    </>
  )
}

/** Så lång text ryms i koden, se qr.ts. Förhandsversionens adress är lång, så med flera namn räcker det bara på svalla.se. */
const QR_MAX = 134

/** Efter resan: svara på det man missade, se vem som vann och lägg ihop med de andras telefoner. */
export function Resultat({ spel, kort, sprak, svar, namnge, grupp }: { /** Alla i gruppen. Då finns poängen redan hos alla och ingen behöver skanna. */ grupp?: Rad1[]; spel: Spel; kort: Kort[]; sprak: Sprak; svar: (id: string, val: number) => void; namnge: (n: string[]) => void }) {
  const t = SPORT_T[sprak], kvar = kort.filter(k => k.id !== GATA && !klar(spel, k.id))
  /** Den fråga man nyss svarade på står kvar tills man går vidare, annars hinner man inte se om det var rätt. */
  const [visad, setVisad] = useState<string | null>(null)
  const nu = kort.find(k => k.id === visad) ?? kvar[0]
  // Gåtan räknas bara om man hann gissa. Efteråt är svaret känt.
  const med = kort.filter(k => k.id !== GATA || klar(spel, GATA))
  const { poang, max } = stallning(spel, med)
  const egna: Rad1[] = spel.namn.map((_, i) => ({ id: `${spel.rid}${i}`, namn: kalla(spel, i, sprak), poang: poang[i]!, max }))
  const [andra, setAndra] = useState<Rad1[]>([])
  const [delad, setDelad] = useState(false)
  const namnlos = spel.namn.some(n => !n.trim()), svarat = Object.keys(spel.svar).length > 0, allt = packa(spel.tur, egna)
  // Skannar man någon annans kod öppnas den i en ny flik. När man kommer tillbaka ska poängen synas här också.
  useEffect(() => {
    const hamta = () => setAndra(tavlan(spel.tur))
    hamta()
    window.addEventListener('storage', hamta); document.addEventListener('visibilitychange', hamta)
    return () => { window.removeEventListener('storage', hamta); document.removeEventListener('visibilitychange', hamta) }
  }, [spel.tur])
  useEffect(() => { if (svarat && max > 0) setAndra(laggTill(spel.tur, egna)) }, [allt, svarat]) // eslint-disable-line react-hooks/exhaustive-deps
  const matt = useRef(false)
  useEffect(() => {
    if (kvar.length || matt.current || !svarat) return
    matt.current = true
    trackEvent('ombord_sport', { tur: spel.tur, sprak, spelare: spel.namn.length, basta: Math.max(...poang), max })
  }, [kvar.length, svarat]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!med.length) return null
  const lank = typeof window === 'undefined' ? '' : `${window.location.origin}/ombord/poang#${allt}`
  const dela = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: t.titel, url: lank }); return }
      await navigator.clipboard.writeText(lank); setDelad(true)
    } catch { /* avbruten delning */ }
  }
  return (
    <section aria-label={t.titel} className="ob-sport-slut">
      <h2>{t.titel} {kvar.length > 0 && <span className="ob-antal">{kvar.length} {t.kvar}</span>}</h2>
      {nu && (
        <>
          <FragaKort key={nu.id} kort={nu} spel={spel} sprak={sprak} svar={(id, v) => { setVisad(id); svar(id, v) }} />
          {klar(spel, nu.id) && kvar.length > 0 && <button type="button" className="ob-lankknapp" onClick={() => setVisad(null)}>{t.fraga} {med.length - kvar.length + 1} {t.av} {med.length}<Icon name="chevronRight" size={16} stroke={2.4} /></button>}
        </>
      )}
      {svarat && <Tavla rader={grupp ?? andra} sprak={sprak} />}
      {svarat && !kvar.length && !grupp && (
        <div className="ob-sport-fler">
          <h3>{t.andra}</h3>
          {namnlos && <p className="ob-under">{t.ditt}</p>}
          {namnlos || spel.namn.length === 1 ? spel.namn.map((x, i) => <input key={i} value={x} maxLength={NAMN_LANGD} autoComplete="off" placeholder={t.namn} aria-label={`${t.namn} ${i + 1}`} onChange={e => namnge(spel.namn.map((y, j) => (j === i ? e.target.value : y)))} />) : null}
          {!namnlos && (
            <>
              {lank.length > 0 && lank.length <= QR_MAX && <><p className="ob-under">{t.skanna}</p><Kod text={lank} etikett={t.kod} /></>}
              <button type="button" className="ob-start ob-start-ljus" onClick={() => void dela()}><Icon name="send" size={18} stroke={2.2} />{delad ? t.delad : t.dela}</button>
            </>
          )}
          <p className="ob-under">{t.bara}</p>
        </div>
      )}
    </section>
  )
}

export const SPORT_CSS = `
.ob-fraga-karta{position:absolute;z-index:5;left:8px;right:8px;bottom:calc(var(--lyft,0px) + 24px);max-width:480px;margin:0 auto;box-sizing:border-box;padding:10px 10px 8px;border-radius:14px;background:color-mix(in srgb,var(--white) 94%,transparent);color:var(--txt);box-shadow:0 6px 24px rgba(0,30,50,.26);animation:ob-text .3s ease both}
.ob-fraga-karta .ob-sport{margin:0;padding:0;background:none}
.ob-fraga-karta .ob-sport strong{font-size:16px;padding-right:40px}
.ob-fraga-karta .ob-sport>div{gap:6px;margin-top:6px}
.ob-fraga-karta .ob-sport>div[data-tre="true"]{grid-template-columns:repeat(3,minmax(0,1fr))}
.ob-fraga-karta .ob-sport>div button{min-height:48px;padding:4px 2px;gap:4px;font-size:14px;hyphens:auto;overflow-wrap:anywhere}
.ob-fraga-karta .ob-sport>div button{position:relative}.ob-fraga-karta .ob-sport>div button svg{position:absolute;top:3px;right:3px;width:14px;height:14px}
.ob-fraga-karta .ob-sport p{min-height:0;margin:4px 0 0}
.ob-fraga-karta .ob-sport p:empty{display:none}
.ob-fraga-karta .ob-sport-tur{margin:0;padding-right:40px}
.ob-fraga-bort{all:unset;box-sizing:border-box;cursor:pointer;position:absolute;top:0;right:0;width:44px;height:44px;display:grid;place-items:center;color:var(--txt2)}
@media (prefers-reduced-motion:reduce){.ob-fraga-karta{animation:none}}
.ob-sport{margin-top:16px;padding:14px;border-radius:14px;background:color-mix(in srgb,var(--sea) 8%,transparent)}
.ob-sport>div[data-tre="true"]{grid-template-columns:1fr}
.ob-sport button{background:var(--white);gap:8px}
.ob-sport button:disabled{cursor:default}
.ob-sport button[data-ratt="true"]{border-color:var(--sea);background:color-mix(in srgb,var(--sea) 18%,var(--white));font-weight:700}
.ob-sport button[data-fel="true"]{border-style:dashed;border-color:var(--txt2);text-decoration:line-through}
.ob-sport p{min-height:20px}
.ob .ob-sport-tur{margin:0 0 6px;color:var(--txt)}
.ob-sport-rad{display:flex;align-items:center;gap:6px;margin-top:10px}
.ob-sport-lag>div,.ob-sport-fler{display:flex;gap:8px;margin-top:8px}
.ob-sport-fler{flex-direction:column;margin-top:20px}
.ob-sport-fler h3{margin:0;font:inherit;font-size:16px;font-weight:700}
.ob-sport-lag input,.ob-sport-fler input{box-sizing:border-box;flex:1;min-width:0;min-height:48px;padding:0 14px;border-radius:14px;border:1.5px solid var(--ob-linje);background:var(--white);color:var(--txt);font:inherit;font-size:16px}
.ob-sport-fler input{flex:none}
.ob-sport-lag>div button{all:unset;box-sizing:border-box;cursor:pointer;width:48px;min-height:48px;display:grid;place-items:center;color:var(--txt2)}
.ob-sport-fler .ob-kod{align-self:center}
.ob-sport-vann{display:flex;align-items:center;gap:10px;margin:18px 0 0;font-size:20px;font-weight:700;color:var(--ob-acc)}
.ob-tavla{list-style:none;margin:12px 0 0;padding:0}
.ob-tavla li{display:grid;grid-template-columns:28px 1fr auto;align-items:center;min-height:48px;border-top:1px solid var(--ob-linje);font-size:16px;font-variant-numeric:tabular-nums}
.ob-tavla li>span:first-child{color:var(--txt2)}
.ob-tavla li b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ob-tavla li[data-etta="true"] b{color:var(--ob-acc)}
`
