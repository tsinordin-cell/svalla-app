'use client'

/** Res tillsammans på skärmen: rummet före resan och ställningen på kartan. Reglerna finns i sallskap.ts. */
import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import { trackEvent } from '@/lib/analytics'
import type { Sprak } from './data'
import { lasLagrat, sparaLagrat } from '@/lib/lagring'
import { arKod, fick, gemensam, GRUPP_VIA_NATET, type Hen, koppla, type Ledning, type Medlem, nyKod, nyTelefon, sparadGrupp, sparaGrupp, taEmot } from './sallskap'
import Kod from './Kod'
import { NAMN_LANGD, placering, type Rad1 } from './sport'

const T = {
  sv: { titel: 'Res tillsammans', hur: 'Var och en lyssnar på sin egen telefon. Ni får samma frågor och ser varandras poäng.', skapa: 'Starta en grupp', bjuden: 'Du är bjuden till en grupp', skanna: 'Låt de andra skanna koden med kameran.', kod: 'Kod till gruppen', dela: 'Skicka länken', delad: 'Länken är kopierad', namn: 'Ditt namn', med: 'är med', vantar: 'Ingen annan är med än.', vard: 'Tryck på "Vi lägger ut nu" när båten går. Då kan de andra trycka på "Häng med".', gast: 'Vänta tills någon säger att båten lägger ut.', lamna: 'Lämna gruppen', lag: 'Gruppen', nere: 'Ingen täckning. Poängen kommer när nätet är tillbaka.', ej: 'har inte svarat än', fin: 'Namn och poäng skickas till gruppen medan ni reser. Vi sparar dem inte.' },
  en: { titel: 'Travel together', hur: 'Everybody listens on their own phone. You get the same questions and see each other’s points.', skapa: 'Start a group', bjuden: 'You are invited to a group', skanna: 'Let the others scan the code with the camera.', kod: 'Code for the group', dela: 'Send the link', delad: 'Link copied', namn: 'Your name', med: 'on board', vantar: 'Nobody else is here yet.', vard: 'Tap "We are leaving now" when the boat goes. Then the others can tap "Join in".', gast: 'Wait until somebody says that the boat is leaving.', lamna: 'Leave the group', lag: 'The group', nere: 'No connection. The points will come when it is back.', ej: 'not answered yet', fin: 'Names and points are sent to the group while you travel. We do not save them.' },
  de: { titel: 'Zusammen reisen', hur: 'Jeder hört auf dem eigenen Telefon. Ihr bekommt dieselben Fragen und seht eure Punkte.', skapa: 'Gruppe starten', bjuden: 'Du bist in eine Gruppe eingeladen', skanna: 'Lass die anderen den Code mit der Kamera scannen.', kod: 'Code für die Gruppe', dela: 'Link schicken', delad: 'Link kopiert', namn: 'Dein Name', med: 'dabei', vantar: 'Noch ist niemand da.', vard: 'Tippe auf "Wir legen jetzt ab", wenn das Schiff fährt. Dann können die anderen auf "Mitfahren" tippen.', gast: 'Warte, bis jemand sagt, dass das Schiff ablegt.', lamna: 'Gruppe verlassen', lag: 'Die Gruppe', nere: 'Kein Netz. Die Punkte kommen, wenn es wieder da ist.', ej: 'noch keine Antwort', fin: 'Namen und Punkte gehen während der Fahrt an die Gruppe. Wir speichern sie nicht.' },
} as const

/** Så ofta säger telefonen att den är kvar, i millisekunder. */
const LIVSTECKEN = 25_000

/** Syns inte förrän det får gå via nätet. `grupp=prov` i adressen visar det i flikar på samma dator. */
const far = () => GRUPP_VIA_NATET || /[?&]grupp=prov\b/.test(window.location.search) || lasLagrat('session', 'ob-grupprov') === '1'

export function useGrupp(tur: string, egna: Rad1[], svarat: string[], start: number | null) {
  const [finns, setFinns] = useState(false)
  const [kod, setKod] = useState<string | null>(null)
  const [vard, setVard] = useState(false)
  const [andra, setAndra] = useState<Medlem[]>([])
  const [uppe, setUppe] = useState(true)
  const [poangNu, setPoangNu] = useState<{ namn: string; plus: number; nr: number } | null>(null)
  const ledning = useRef<Ledning | null>(null), tel = useRef(''), nr = useRef(0), har = useRef<Medlem[]>([])
  const jag = useRef<Hen>({ tel: '', tur, rader: egna, svarat, start })
  jag.current = { tel: tel.current, tur, rader: egna, svarat, start }

  const ga = useCallback((k: string, v: boolean, t = nyTelefon()) => { tel.current = t; setVard(v); setKod(k); sparaGrupp({ kod: k, tur, tel: t, vard: v }) }, [tur])
  useEffect(() => {
    try {
      if (!far()) return
      if (!GRUPP_VIA_NATET) sparaLagrat('session', 'ob-grupprov', '1')
      setFinns(true)
      const u = new URL(window.location.href), bjuden = u.searchParams.get('g'), forut = sparadGrupp(tur), ny = u.searchParams.get('grupp') === 'ny'
      if (forut && (!bjuden || bjuden === forut.kod)) ga(forut.kod, forut.vard, forut.tel)
      else if (arKod(bjuden)) ga(bjuden, false)
      // Från knappen på startsidan. Gruppen sparas, så en omladdning ger samma grupp och inte en ny.
      else if (ny) { ga(nyKod(), true); trackEvent('ombord_grupp', { tur, roll: 'vard' }) }
      // Ligger det kvar i adressen får den som lämnar gruppen och laddar om en ny.
      if (ny) { u.searchParams.delete('grupp'); window.history.replaceState(window.history.state, '', u) }
    } catch { /* privat läge */ }
  }, [tur, ga])

  useEffect(() => {
    if (!kod) return
    let borta = false
    const skicka = (extra?: Partial<Hen>) => ledning.current?.skicka({ ...jag.current, ...extra })
    void koppla(kod, m => {
      if (borta || m.tel === tel.current) return
      const plus = fick(har.current, m)[0]
      har.current = taEmot(har.current, m, Date.now())
      setAndra(har.current)
      if (plus) setPoangNu({ ...plus, nr: ++nr.current })
      // Alla svarar den som är ny, men inte på samma gång.
      if (m.hej) window.setTimeout(() => skicka(), Math.random() * 800)
    }, u => { if (borta) return; setUppe(u); if (u) window.setTimeout(() => skicka({ hej: true }), 0) })
      .then(l => { if (borta) l.stang(); else { ledning.current = l; skicka({ hej: true }) } })
      .catch(() => setUppe(false))
    const id = window.setInterval(() => skicka(), LIVSTECKEN)
    const tand = () => { if (document.visibilityState === 'visible') skicka({ hej: true }) }
    document.addEventListener('visibilitychange', tand); window.addEventListener('online', tand)
    return () => {
      borta = true
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tand); window.removeEventListener('online', tand)
      ledning.current?.stang(); ledning.current = null
    }
  }, [kod])

  // Säg till så fort något har ändrats hos oss.
  const ny = JSON.stringify([egna, svarat, start])
  useEffect(() => { if (kod) ledning.current?.skicka(jag.current) }, [ny, kod])
  useEffect(() => {
    if (!poangNu) return
    const id = window.setTimeout(() => setPoangNu(null), 4000)
    return () => window.clearTimeout(id)
  }, [poangNu])

  return {
    finns, kod, vard, andra, uppe, poangNu,
    skapa: () => { ga(nyKod(), true); trackEvent('ombord_grupp', { tur, roll: 'vard' }) },
    lamna: () => { ledning.current?.skicka({ ...jag.current, hejda: true }); sparaGrupp(null); har.current = []; setAndra([]); setKod(null) },
  }
}
export type GruppLage = ReturnType<typeof useGrupp>

/** Före resan: skapa gruppen, bjud in och se vilka som är med. */
export function Rum({ g, sprak, namn, namnge, lank }: { g: GruppLage; sprak: Sprak; namn: string[]; namnge: (n: string[]) => void; lank: (kod: string) => string }) {
  const t = T[sprak], [delad, setDelad] = useState(false)
  if (!g.finns) return null
  if (!g.kod) return (
    <div className="ob-rum">
      <h2>{t.titel}</h2><p className="ob-under">{t.hur}</p>
      <button type="button" className="ob-start ob-start-ljus" onClick={g.skapa}><Icon name="users" size={20} stroke={2.2} />{t.skapa}</button>
    </div>
  )
  const url = lank(g.kod)
  const dela = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: t.titel, url }); return }
      await navigator.clipboard.writeText(url); setDelad(true)
    } catch { /* avbruten delning */ }
  }
  const alla = g.andra.flatMap(m => m.rader.map(r => r.namn))
  return (
    <div className="ob-rum" role="group" aria-label={t.titel}>
      <h2>{g.vard ? t.titel : t.bjuden}</h2>
      {namn.map((x, i) => <input key={i} value={x} maxLength={NAMN_LANGD} autoComplete="off" placeholder={t.namn} aria-label={t.namn} onChange={e => namnge(namn.map((y, j) => (j === i ? e.target.value : y)))} />)}
      <p className="ob-rum-med" role="status"><Icon name="users" size={18} stroke={2.2} />{alla.length ? `${alla.join(', ')} ${t.med}` : t.vantar}</p>
      {!g.uppe && <p className="ob-under">{t.nere}</p>}
      {g.vard && <><p className="ob-under">{t.skanna}</p>{url.length <= 134 && <Kod text={url} etikett={t.kod} />}</>}
      <p className="ob-under">{g.vard ? t.vard : t.gast}</p>
      <div className="ob-rum-rad">
        <button type="button" className="ob-lankknapp" onClick={() => void dela()}><Icon name="send" size={16} stroke={2.4} />{delad ? t.delad : t.dela}</button>
        <button type="button" className="ob-lankknapp" onClick={g.lamna}>{t.lamna}</button>
      </div>
      <p className="ob-under">{t.fin}</p>
    </div>
  )
}

/** Överst på kartan under resan: de tre främsta, och en lapp när någon får poäng. */
export function PaKartan({ g, egna, sprak }: { g: GruppLage; egna: Rad1[]; sprak: Sprak }) {
  if (!g.kod || !g.andra.length) return null
  const rader = gemensam(egna, g.andra), mina = new Set(egna.map(r => r.id))
  const topp = rader.slice(0, 3), jag = rader.find(r => mina.has(r.id))
  return (
    <div className="ob-topplista" role="status" aria-label={T[sprak].lag}>
      <ol>
        {[...topp, ...(jag && !topp.includes(jag) ? [jag] : [])].map(r => <li key={r.id} data-jag={mina.has(r.id)}><span>{placering(rader, r)}</span>{r.namn}<b>{r.poang}</b></li>)}
      </ol>
      {g.poangNu && <p key={g.poangNu.nr}>+{g.poangNu.plus} {g.poangNu.namn}</p>}
    </div>
  )
}

/** Vilka vi väntar på, under frågan. */
export const Vantar = ({ vem, sprak }: { vem: Medlem[]; sprak: Sprak }) => (vem.length ? <p className="ob-under" role="status">{vem.flatMap(m => m.rader.map(r => r.namn)).join(', ')} {T[sprak].ej}</p> : null)

export const GRUPP_CSS = `
.ob-rum{display:flex;flex-direction:column;gap:10px;margin-top:20px;padding:16px;border-radius:20px;background:color-mix(in srgb,var(--sea) 8%,transparent)}
.ob .ob-rum h2{margin:0;font-size:18px}
.ob-rum p{margin:0}
.ob-rum .ob-start{margin-top:4px;background:var(--white)}
.ob-rum input{box-sizing:border-box;width:100%;min-height:48px;padding:0 14px;border-radius:14px;border:1.5px solid var(--ob-linje);background:var(--white);color:var(--txt);font:inherit;font-size:16px}
.ob-rum .ob-kod{align-self:center}
.ob-rum-med{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:600}
.ob-rum-rad{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
.ob-topplista{position:absolute;z-index:4;left:10px;top:10px;max-width:60%;pointer-events:none;font-size:14px;color:var(--txt)}
.ob-topplista ol{list-style:none;margin:0;padding:4px 12px;border-radius:14px;background:color-mix(in srgb,var(--white) 92%,transparent);box-shadow:0 2px 10px rgba(0,30,50,.18)}
.ob-topplista li{display:flex;gap:8px;min-height:24px;align-items:center;font-variant-numeric:tabular-nums}
.ob-topplista li>span{color:var(--txt2)}
.ob-topplista li b{margin-left:auto;padding-left:8px}
.ob-topplista li[data-jag="true"]{font-weight:700}
.ob-topplista p{display:inline-block;margin:6px 0 0;padding:4px 12px;border-radius:999px;background:var(--ob-knapp);color:white;font-weight:700;animation:ob-text .35s ease both}
@media (prefers-reduced-motion:reduce){.ob-topplista p{animation:none}}
`
