'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import {
  TYPER, OMRADEN, typInfo, laggTill, helgen, dagRubrik, periodText, veckodag, veckodagNr, dagNr, manad,
  type KalenderPost, type Omrade, type Typ,
} from '@/lib/kalender'

/**
 * Kalendern på /erbjudanden. Allt räknas i webbläsaren ur posterna som servern skickar,
 * så att tidsval, dagar och filter svarar direkt även på en brygga med svag täckning.
 * Spara och dela fungerar i förhandsvisningen utan konto; inget sparas på servern.
 */

type Vy = 'idag' | 'imorgon' | 'helgen' | 'fjorton' | 'dag'
type Bild = { url: string; fotograf: string; licens: string }
type Props = { idag: string; poster: KalenderPost[]; hero: Bild | null }

const TON: Record<Typ, string> = {
  datum: 'sand', mat: 'rod', boende: 'natt', upplevelse: 'gran', evenemang: 'eld', hamn: 'hav',
}

/** Syns posten den här dagen? Långa perioder syns bara dagen de börjar. */
function syns(p: KalenderPost, dag: string): boolean {
  if (p.lang) return p.start === dag
  return p.start <= dag && dag <= p.slut
}

/** En .ics-fil för hela dagar, så att besökaren kan lägga in det i sin egen kalender. */
function icsHref(p: KalenderPost): string {
  const d = (iso: string) => iso.replace(/-/g, '')
  const rad = (s: string) => s.replace(/[,;\\]/g, m => '\\' + m).replace(/\n/g, ' ')
  const plats = [p.verksamhet, p.oNamn].filter(Boolean).join(', ')
  const text = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Svalla//Vad hander i skargarden//SV',
    'BEGIN:VEVENT', `UID:${p.id}@svalla.se`, `DTSTAMP:${d(p.start)}T000000Z`,
    `DTSTART;VALUE=DATE:${d(p.start)}`, `DTEND;VALUE=DATE:${d(laggTill(p.slut, 1))}`,
    `SUMMARY:${rad(p.rubrik)}`, `DESCRIPTION:${rad(p.text)} https://svalla.se${p.lank.href}`,
    plats ? `LOCATION:${rad(plats)}` : '', 'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n')
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(text)
}

export default function Kalender({ idag, poster, hero }: Props) {
  const [vy, setVy] = useState<Vy>('idag')
  const [valdDag, setValdDag] = useState(idag)
  const [omrade, setOmrade] = useState<Omrade>('hela')
  const [typer, setTyper] = useState<Typ[]>([])
  const [sparade, setSparade] = useState<string[]>([])
  const [toast, setToast] = useState<string | null>(null)

  const dagar = useMemo(() => Array.from({ length: 14 }, (_, i) => laggTill(idag, i)), [idag])
  const helg = useMemo(() => helgen(idag), [idag])

  const filtrerade = useMemo(
    () => poster.filter(p =>
      !p.ungefar &&
      (omrade === 'hela' || p.omrade === omrade || p.omrade === 'hela') &&
      (typer.length === 0 || typer.includes(p.typ))),
    [poster, omrade, typer],
  )
  const pagar = filtrerade.filter(p => p.lang && p.start < idag)

  const intervall: string[] =
    vy === 'idag' ? [idag]
    : vy === 'imorgon' ? [laggTill(idag, 1)]
    : vy === 'helgen' ? helg
    : vy === 'fjorton' ? dagar
    : [valdDag]

  // Varje post hamnar under den första dagen i intervallet där den syns.
  const grupper = useMemo(() => {
    const ut: { dag: string; poster: KalenderPost[] }[] = []
    const tagna = new Set<string>()
    for (const dag of intervall) {
      const pa = filtrerade
        .filter(p => !tagna.has(p.id) && syns(p, dag))
        .sort((a, b) => Number(!!b.reklam) - Number(!!a.reklam) || (a.slag === 'datum' ? -1 : b.slag === 'datum' ? 1 : 0) || b.start.localeCompare(a.start))
      pa.forEach(p => tagna.add(p.id))
      if (pa.length) ut.push({ dag, poster: pa })
    }
    return ut
  }, [filtrerade, intervall.join()]) // eslint-disable-line react-hooks/exhaustive-deps

  const antal = grupper.reduce((n, g) => n + g.poster.length, 0)
  const sista = intervall[intervall.length - 1] ?? idag
  const narmast = antal === 0 ? filtrerade.find(p => p.start > sista && !(p.lang && p.start < idag)) : undefined

  const raknaDag = (dag: string) => filtrerade.filter(p => syns(p, dag))
  const filterAktiva = omrade !== 'hela' || typer.length > 0

  const visa = (msg: string) => { setToast(msg); window.setTimeout(() => setToast(null), 3200) }
  const spara = (id: string) => {
    const har = sparade.includes(id)
    setSparade(har ? sparade.filter(x => x !== id) : [...sparade, id])
    if (!har) visa('Sparat här i förhandsvisningen. Skarpt sparas det på ditt gratis konto.')
  }
  const dela = async (p: KalenderPost) => {
    const url = window.location.origin + (p.slag === 'erbjudande' ? p.lank.href : '/erbjudanden#' + p.id)
    try {
      if (navigator.share) { await navigator.share({ title: p.rubrik, url }); return }
      await navigator.clipboard.writeText(url)
      visa('Länken är kopierad.')
    } catch { /* avbrutet av besökaren */ }
  }

  const rubrik =
    vy === 'helgen' ? `I helgen, ${periodText(helg[0] ?? idag, helg[helg.length - 1] ?? idag)}`
    : vy === 'fjorton' ? 'De närmaste två veckorna'
    : `${dagRubrik(intervall[0] ?? idag, idag)}${(intervall[0] ?? idag) === idag || (intervall[0] ?? idag) === laggTill(idag, 1) ? ', ' + veckodag(intervall[0] ?? idag, true) + ' ' + dagNr(intervall[0] ?? idag) + ' ' + manad(intervall[0] ?? idag, true) : ''}`

  const valjVy = (v: Vy) => { setVy(v); if (v !== 'dag') setValdDag(idag) }
  const valjDag = (d: string) => { setValdDag(d); setVy(d === idag ? 'idag' : d === laggTill(idag, 1) ? 'imorgon' : 'dag') }
  const markerad = (d: string) =>
    vy === 'dag' ? d === valdDag : vy === 'idag' ? d === idag : vy === 'imorgon' ? d === laggTill(idag, 1) : vy === 'helgen' ? helg.includes(d) : false

  return (
    <div className="ek">
      <style>{KALENDER_CSS}</style>

      <header className="ek-hero" style={hero ? { backgroundImage: `linear-gradient(180deg, rgba(8,24,38,.30), rgba(8,24,38,.78)), url('${hero.url}')` } : undefined}>
        <div className="ek-hero-inre">
          <span className="ek-forhand">Förhandsvisning · erbjudandena är exempel</span>
          <h1>Vad händer i skärgården?</h1>
          <p>Det som händer i dag, i helgen och de närmaste två veckorna. Skärgårdens datum med källa, och det krogar, boenden och hamnar själva lägger in.</p>
        </div>
        {hero && <i className="ek-foto">Foto: {hero.fotograf}, {hero.licens}</i>}
      </header>

      <div className="ek-yta">
        <aside className="ek-sida" aria-label="Välj tid, område och typ">
          <div className="ek-flikar" role="tablist" aria-label="Tid">
            {([['idag', 'I dag'], ['imorgon', 'I morgon'], ['helgen', 'I helgen'], ['fjorton', '14 dagar']] as [Vy, string][]).map(([v, t]) => (
              <button key={v} role="tab" aria-selected={vy === v} className={vy === v ? 'pa' : ''} onClick={() => valjVy(v)}>{t}</button>
            ))}
          </div>

          <div className="ek-remsa" aria-label="Dagar">
            {dagar.map((d, i) => {
              const pa = raknaDag(d)
              const helgdag = veckodagNr(d) === 0 || veckodagNr(d) === 6
              const toner = Array.from(new Set(pa.map(p => TON[p.typ]))).slice(0, 4)
              return (
                <button
                  key={d}
                  className={'ek-lucka' + (markerad(d) ? ' pa' : '') + (helgdag ? ' helg' : '') + (pa.length === 0 ? ' tom' : '')}
                  onClick={() => valjDag(d)}
                  aria-pressed={markerad(d)}
                  aria-label={`${dagRubrik(d, idag)}, ${pa.length} ${pa.length === 1 ? 'sak' : 'saker'}`}
                >
                  <small>{i === 0 ? 'I dag' : veckodag(d)}</small>
                  <b>{dagNr(d)}</b>
                  <em>{i === 0 || dagNr(d) === 1 ? manad(d) : ' '}</em>
                  <span className="ek-prickar">{toner.map(t => <i key={t} className={'t-' + t} />)}</span>
                </button>
              )
            })}
          </div>

          <div className="ek-filter">
            <div className="ek-filterrad" aria-label="Område">
              {OMRADEN.map(o => (
                <button key={o.id} className={'ek-chip' + (omrade === o.id ? ' pa' : '')} onClick={() => setOmrade(o.id)} aria-pressed={omrade === o.id}>{o.namn}</button>
              ))}
            </div>
            <div className="ek-filterrad" aria-label="Typ">
              {TYPER.map(t => {
                const pa = typer.includes(t.id)
                return (
                  <button key={t.id} className={'ek-chip ikon' + (pa ? ' pa' : '')} aria-pressed={pa}
                    onClick={() => setTyper(pa ? typer.filter(x => x !== t.id) : [...typer, t.id])}>
                    <Icon name={t.ikon} size={20} malad />{t.namn}
                  </button>
                )
              })}
            </div>
            {filterAktiva && <button className="ek-rensa" onClick={() => { setOmrade('hela'); setTyper([]) }}>Rensa valen</button>}
          </div>

          <Link href="/samarbete/erbjudanden" className="ek-sidkort">
            <Icon name="anchor" size={34} />
            <span><b>Driver du krog, boende eller hamn?</b>Lägg in det som händer hos er. Gratis under piloten.</span>
          </Link>
        </aside>

        <main className="ek-lista">
          <div className="ek-listtopp">
            <h2>{rubrik}</h2>
            <span>{antal === 0 ? 'Inget ännu' : `${antal} ${antal === 1 ? 'sak' : 'saker'}`}</span>
          </div>

          {pagar.length > 0 && (
            <details className="ek-pagar">
              <summary><Icon name="calendar" size={16} /> Pågår just nu <b>{pagar.length}</b></summary>
              <ul>
                {pagar.map(p => (
                  <li key={p.id}><span>{p.nar}</span><b>{p.rubrik}</b><Link href={p.lank.href}>{p.lank.text}</Link></li>
                ))}
              </ul>
            </details>
          )}

          {grupper.map(g => (
            <section key={g.dag} className="ek-grupp">
              {intervall.length > 1 && <h3>{dagRubrik(g.dag, idag)}</h3>}
              <div className="ek-kort-lista">
                {g.poster.map(p => (
                  <Kort key={p.id} p={p} dag={g.dag} idag={idag} sparad={sparade.includes(p.id)} onSpara={() => spara(p.id)} onDela={() => dela(p)} />
                ))}
              </div>
            </section>
          ))}

          {antal === 0 && (
            <div className="ek-tomt">
              <Icon name="sailboat" size={56} />
              <h3>Lugnt på sjön {vy === 'idag' ? 'i dag' : vy === 'imorgon' ? 'i morgon' : vy === 'helgen' ? 'i helgen' : 'den här dagen'}</h3>
              <p>{filterAktiva ? 'Inget med de här valen.' : 'Inget inlagt ännu.'} {narmast ? 'Det här är närmast:' : ''}</p>
              {filterAktiva && <button className="ek-rensa" onClick={() => { setOmrade('hela'); setTyper([]) }}>Rensa valen</button>}
              {narmast && (
                <div className="ek-kort-lista">
                  <Kort p={narmast} dag={narmast.start} idag={idag} sparad={sparade.includes(narmast.id)} onSpara={() => spara(narmast.id)} onDela={() => dela(narmast)} />
                </div>
              )}
            </div>
          )}

          <section className="ek-band">
            <div>
              <small>För verksamheter i skärgården</small>
              <h2>Händer det något hos er? Sätt det i kalendern.</h2>
              <p>Fisksoppa i helgen, bastu på fredag eller vinterplatser i hamnen. Skicka en rad till oss eller skriv in det själv, så syns det här dagen det gäller och på er ö.</p>
            </div>
            <Link href="/samarbete/erbjudanden" className="ek-knapp">Så funkar det</Link>
          </section>

          <p className="ek-om">
            <b>Om kalendern.</b> Skärgårdens datum är hämtade ur Svallas källgranskade lista, <Link href="/skargardsdatum">se alla med regel och källa</Link>. Erbjudandena skrivs av verksamheterna själva. Det är gratis att lägga upp, och betald plats märks alltid Reklam. I förhandsvisningen är alla erbjudanden påhittade exempel på riktiga öar.
          </p>
        </main>
      </div>

      {toast && <div className="ek-toast" role="status">{toast}</div>}
    </div>
  )
}

export function Kort({ p, dag, idag, sparad, onSpara, onDela, medBild = false }: {
  p: KalenderPost; dag: string; idag: string; sparad: boolean; onSpara: () => void; onDela: () => void; medBild?: boolean
}) {
  const typ = typInfo(p.typ)
  const pagatt = p.start < dag
  const visningsdag = pagatt ? p.slut : p.start
  const sistaDagen = !p.lang && p.start !== p.slut && p.slut === dag
  const nar = p.slag === 'datum' ? p.nar : p.upprepas ? `${p.upprepas}, ${periodText(p.start, p.slut)}` : periodText(p.start, p.slut)
  const stor = (!!p.reklam || medBild) && !!p.bild

  return (
    <article id={p.id} className={'ek-kort' + (stor ? ' stor' : '') + (p.slag === 'datum' ? ' datum' : '')}>
      {stor && p.bild && (
        <div className="ek-kort-bild" style={{ backgroundImage: `url('${p.bild.url}')` }}>
          <i>Foto: {p.bild.fotograf}, {p.bild.licens}</i>
        </div>
      )}
      <div className="ek-kort-inre">
        <div className={'ek-bricka t-' + TON[p.typ]} aria-hidden="true">
          <small>{pagatt ? 'till' : visningsdag === idag ? 'i dag' : veckodag(visningsdag)}</small>
          <b>{dagNr(visningsdag)}</b>
          <em>{manad(visningsdag)}</em>
        </div>
        <div className="ek-kort-text">
          <div className="ek-etiketter">
            <span className="ek-typ"><Icon name={typ.ikon} size={18} malad />{typ.namn}</span>
            {p.slag === 'datum'
              ? <span className="ek-et kalla"><Icon name="check" size={11} stroke={3} />Källgranskat</span>
              : <span className="ek-et ex">Exempel</span>}
            {p.reklam && <span className="ek-et reklam">Reklam</span>}
            {sistaDagen && <span className="ek-et sista">Sista dagen</span>}
          </div>
          <h4>{p.slag === 'erbjudande' ? <Link href={p.lank.href}>{p.rubrik}</Link> : p.rubrik}</h4>
          <p>{p.text}</p>
          <div className="ek-meta">
            <span className="ek-nar"><Icon name="calendar" size={14} />{nar}</span>
            {p.oNamn && p.oSlug && <Link href={`/o/${p.oSlug}`} className="ek-plats"><Icon name="pin" size={14} />{p.verksamhet ? `${p.verksamhet}, ${p.oNamn}` : p.oNamn}</Link>}
          </div>
          {p.villkor && <p className="ek-villkor">{p.villkor}</p>}
          {p.slag === 'erbjudande' && <p className="ek-fran">Text från verksamheten</p>}
          <div className="ek-knapprad">
            <Link href={p.lank.href} className="ek-las">{p.lank.text}<Icon name="arrowRight" size={15} stroke={2.2} /></Link>
            <span className="ek-verktyg">
              <a href={icsHref(p)} download={`${p.id}.ics`} aria-label="Lägg in i min kalender" title="Lägg in i min kalender"><Icon name="calendar" size={18} /></a>
              <button onClick={onSpara} aria-pressed={sparad} aria-label={sparad ? 'Ta bort ur sparade' : 'Spara'} title="Spara" className={sparad ? 'pa' : ''}><Icon name="bookmark" size={18} /></button>
              <button onClick={onDela} aria-label="Dela" title="Dela"><Icon name="send" size={17} /></button>
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}

export const KALENDER_CSS = `
.ek{color:#192830;font-family:Inter,system-ui,sans-serif;overflow-x:clip;padding-bottom:56px}
.ek h1,.ek h2,.ek h3,.ek h4{font-family:'Playfair Display',Georgia,serif;font-weight:400;color:#0d2440;margin:0}
.ek a{color:inherit}
.ek button{font:inherit;cursor:pointer}
.ek-hero{position:relative;margin:12px 16px 0;border-radius:26px;overflow:hidden;background:#0d2440 center/cover no-repeat;color:#fff;min-height:300px;display:flex;align-items:flex-end}
.ek-hero-inre{max-width:1200px;width:100%;margin:0 auto;padding:40px 36px 44px}
.ek-hero h1{color:#fff;font-size:clamp(36px,6vw,68px);line-height:1.02;margin:14px 0 12px;text-shadow:0 2px 18px rgba(0,0,0,.25)}
.ek-hero p{max-width:620px;margin:0;font-size:clamp(15.5px,1.5vw,18px);line-height:1.55;color:rgba(255,255,255,.92);text-shadow:0 1px 10px rgba(0,0,0,.3)}
.ek-forhand{display:inline-block;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#7a5a1e;background:#fbe8c0;border:1px dashed #c9a35a;border-radius:999px;padding:5px 11px}
.ek-foto{position:absolute;right:16px;bottom:10px;font-size:10.5px;font-style:normal;color:rgba(255,255,255,.75)}
.ek-yta{max-width:1200px;margin:0 auto;padding:22px 16px 0;display:grid;grid-template-columns:minmax(0,1fr);gap:18px}
.ek-sida{display:flex;flex-direction:column;gap:14px;min-width:0}
.ek-flikar{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));background:#e8dfcf;border-radius:16px;padding:4px;gap:4px}
.ek-flikar button{border:0;background:transparent;border-radius:12px;height:44px;font-size:14.5px;font-weight:700;color:#3d5664}
.ek-flikar button.pa{background:#0d2440;color:#fff;box-shadow:0 4px 14px rgba(13,36,64,.25)}
.ek-remsa{display:grid;grid-auto-flow:column;grid-auto-columns:62px;gap:8px;overflow-x:auto;padding:4px 2px 10px;margin:0 -16px;padding-left:16px;padding-right:16px;scroll-snap-type:x proximity;scroll-padding-inline:16px;scrollbar-width:none}
.ek-remsa::-webkit-scrollbar{display:none}
.ek-lucka{scroll-snap-align:start;position:relative;border:1.5px solid rgba(150,110,60,.22);background:#fffdf8;border-radius:14px;height:88px;padding:8px 4px 6px;display:flex;flex-direction:column;align-items:center;gap:1px;color:#0d2440;box-shadow:inset 0 0 0 3px #fffdf8,inset 0 0 0 4px rgba(150,110,60,.14);transition:transform .15s ease,box-shadow .15s ease}
.ek-lucka small{font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#6b7f88}
.ek-lucka b{font-family:'Playfair Display',Georgia,serif;font-weight:400;font-size:26px;line-height:1.05}
.ek-lucka em{font-style:normal;font-size:10.5px;color:#b5591a;font-weight:700;min-height:12px}
.ek-lucka.helg{background:#fbf3e4}
.ek-lucka.tom b{color:#9aa9b0}
.ek-lucka.pa{background:#0d2440;border-color:#0d2440;color:#fff;box-shadow:0 8px 20px rgba(13,36,64,.28);transform:translateY(-2px)}
.ek-lucka.pa small{color:rgba(255,255,255,.75)}
.ek-lucka.pa em{color:#f2a25c}
.ek-lucka.pa.tom b{color:#fff}
.ek-prickar{display:flex;gap:3px;height:6px;margin-top:auto}
.ek-prickar i{width:6px;height:6px;border-radius:50%}
.t-sand{background:#d9c08a;color:#4d3a10}.t-rod{background:#b5402a;color:#fff}.t-natt{background:#1d3a5c;color:#fff}
.t-gran{background:#2f5d4a;color:#fff}.t-eld{background:#c8642a;color:#fff}.t-hav{background:#2a6f8f;color:#fff}
.ek-lucka.pa .ek-prickar i{box-shadow:0 0 0 1.5px #0d2440}
.ek-filter{display:flex;flex-direction:column;gap:8px}
.ek-filterrad{display:flex;gap:8px;overflow-x:auto;margin:0 -16px;padding:2px 16px 4px;scrollbar-width:none}
.ek-filterrad::-webkit-scrollbar{display:none}
.ek-chip{flex-shrink:0;display:inline-flex;align-items:center;gap:7px;height:40px;padding:0 15px;border-radius:999px;border:1.5px solid rgba(13,36,64,.16);background:#fffdf8;color:#0d2440;font-size:14px;font-weight:600;white-space:nowrap}
.ek-chip.ikon{padding-left:9px}
.ek-chip.pa{background:#0d2440;border-color:#0d2440;color:#fff}
.ek-chip.pa img{background:#fffdf8;border-radius:50%}
.ek-rensa{align-self:flex-start;border:0;background:none;color:#b5591a;font-weight:700;font-size:14px;padding:4px 0;text-decoration:underline;text-underline-offset:3px}
.ek-sidkort{display:none}
.ek-lista{min-width:0}
.ek-listtopp{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:4px 0 14px}
.ek-listtopp h2{font-size:clamp(26px,3.4vw,36px);line-height:1.1}
.ek-listtopp span{flex-shrink:0;font-size:13.5px;font-weight:700;color:#52717f}
.ek-pagar{background:#fffdf8;border:1px solid rgba(150,110,60,.18);border-radius:16px;margin-bottom:16px}
.ek-pagar summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;padding:13px 16px;font-weight:700;font-size:14.5px;color:#0d2440}
.ek-pagar summary::-webkit-details-marker{display:none}
.ek-pagar summary b{margin-left:auto;background:#e8dfcf;border-radius:999px;padding:2px 9px;font-size:12.5px}
.ek-pagar ul{list-style:none;margin:0;padding:0 16px 12px;display:grid;gap:10px}
.ek-pagar li{display:grid;gap:2px;padding-top:10px;border-top:1px solid rgba(150,110,60,.14);font-size:14px;line-height:1.45}
.ek-pagar li span{font-size:12px;font-weight:700;color:#b5591a}
.ek-pagar li b{font-weight:600;color:#192830}
.ek-pagar li a{font-weight:700;color:#0d2440;font-size:13.5px}
.ek-grupp{margin-bottom:22px}
.ek-grupp h3{font-size:21px;margin:0 0 10px;display:flex;align-items:center;gap:10px}
.ek-grupp h3::after{content:'';flex:1;height:1px;background:rgba(150,110,60,.25)}
.ek-kort-lista{display:grid;gap:12px}
.ek-kort{background:#fffdf8;border-radius:20px;border:1px solid rgba(150,110,60,.16);box-shadow:0 6px 22px rgba(60,40,15,.06);overflow:hidden;scroll-margin-top:90px}
.ek-kort.datum{background:#fffaf0;border-color:rgba(201,163,90,.45)}
.ek-kort.stor{border:1.5px solid rgba(200,100,42,.45)}
.ek-kort-bild{position:relative;height:170px;background:#0d2440 center/cover no-repeat}
.ek-kort-bild i{position:absolute;right:12px;bottom:8px;font-size:10px;font-style:normal;color:rgba(255,255,255,.85);text-shadow:0 1px 4px rgba(0,0,0,.5)}
.ek-kort-inre{display:grid;grid-template-columns:62px minmax(0,1fr);gap:14px;padding:16px}
.ek-bricka{border-radius:14px;height:78px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;box-shadow:inset 0 0 0 3px rgba(255,255,255,.18)}
.ek-bricka small{font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;opacity:.85}
.ek-bricka b{font-family:'Playfair Display',Georgia,serif;font-weight:400;font-size:30px;line-height:1}
.ek-bricka em{font-style:normal;font-size:11px;font-weight:700;opacity:.9}
.ek-kort-text{min-width:0;display:flex;flex-direction:column;gap:7px}
.ek-etiketter{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}
.ek-typ{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#b5591a}
.ek-et{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;border-radius:999px;padding:3px 9px}
.ek-et.ex{color:#7a5a1e;background:#fbe8c0;border:1px dashed #c9a35a}
.ek-et.kalla{color:#1e6b4f;background:#dff0e6}
.ek-et.reklam{color:#3d5664;background:#fff;border:1px solid rgba(61,86,100,.35)}
.ek-et.sista{color:#fff;background:#b5402a}
.ek-kort h4{font-size:21px;line-height:1.2}
.ek-kort h4 a{text-decoration:none}
.ek-kort h4 a:hover{text-decoration:underline;text-underline-offset:3px}
.ek-kort-text>p{margin:0;font-size:15px;line-height:1.55;color:#3d5664}
.ek-meta{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13.5px;color:#0d2440;font-weight:600}
.ek-meta>*{display:inline-flex;align-items:center;gap:5px}
.ek-plats{text-decoration:none}
.ek-plats:hover{text-decoration:underline}
.ek-kort-text>p.ek-villkor{font-size:13px;color:#6b7f88;border-left:3px solid #e8dfcf;padding-left:10px}
.ek-kort-text>p.ek-fran{font-size:11.5px;color:#8a9aa1;margin-top:-2px}
.ek-knapprad{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-top:4px}
.ek-las{display:inline-flex;align-items:center;gap:6px;height:42px;padding:0 16px;white-space:nowrap;flex-shrink:0;border-radius:999px;background:#0d2440;color:#fff!important;font-weight:700;font-size:14px;text-decoration:none}
.ek-kort.datum .ek-las{background:#fff;color:#0d2440!important;border:1.5px solid rgba(13,36,64,.2)}
.ek-verktyg{display:flex;gap:6px}
.ek-verktyg a,.ek-verktyg button{width:42px;height:42px;border-radius:50%;border:1.5px solid rgba(13,36,64,.14);background:#fff;color:#0d2440;display:inline-flex;align-items:center;justify-content:center;padding:0}
.ek-verktyg button.pa{background:#c8642a;border-color:#c8642a;color:#fff}
.ek-verktyg button.pa svg{fill:currentColor}
.ek-tomt{background:#fffdf8;border-radius:22px;border:1px dashed rgba(150,110,60,.35);padding:28px 18px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px;margin-bottom:22px}
.ek-tomt h3{font-size:24px}
.ek-tomt p{margin:0;color:#3d5664;font-size:15px}
.ek-tomt .ek-kort-lista{width:100%;text-align:left;margin-top:8px}
.ek-band{margin-top:30px;background:#0d2440;color:#fff;border-radius:24px;padding:28px 24px;display:flex;flex-direction:column;gap:18px;align-items:flex-start;position:relative;overflow:hidden}
.ek-band small{font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#f2a25c}
.ek-band h2{color:#fff;font-size:clamp(26px,3.2vw,36px);line-height:1.1;margin:8px 0 10px}
.ek-band p{margin:0;color:rgba(255,255,255,.85);font-size:15.5px;line-height:1.55;max-width:560px}
.ek-knapp{display:inline-flex;align-items:center;height:50px;padding:0 24px;border-radius:999px;background:#c8642a;color:#fff!important;font-weight:700;font-size:15px;text-decoration:none;box-shadow:0 8px 24px rgba(200,100,42,.35);flex-shrink:0}
.ek-om{font-size:13px;line-height:1.6;color:#6b7f88;margin:22px 0 0}
.ek-om a{color:#b5591a;font-weight:600}
.ek-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:60;background:#0d2440;color:#fff;font-size:14px;font-weight:600;padding:12px 18px;border-radius:14px;box-shadow:0 12px 30px rgba(0,0,0,.25);max-width:calc(100vw - 32px);text-align:center}
@media (min-width:1000px){
  .ek-hero{margin:16px 24px 0;min-height:340px}
  .ek-hero-inre{padding:48px 48px 52px}
  .ek-yta{grid-template-columns:330px minmax(0,1fr);gap:36px;padding:32px 24px 0;align-items:start}
  .ek-sida{position:sticky;top:84px}
  .ek-remsa{grid-auto-flow:row;grid-template-columns:repeat(7,minmax(0,1fr));grid-auto-columns:auto;overflow:visible;margin:0;padding:0;gap:6px}
  .ek-lucka{height:76px;padding:6px 2px 5px;border-radius:12px}
  .ek-lucka b{font-size:22px}
  .ek-filterrad{flex-wrap:wrap;overflow:visible;margin:0;padding:0}
  .ek-chip{height:36px;font-size:13.5px}
  .ek-sidkort{display:flex;gap:12px;align-items:center;background:#fffdf8;border:1px solid rgba(150,110,60,.18);border-radius:18px;padding:14px 16px;text-decoration:none;font-size:13.5px;line-height:1.45;color:#3d5664}
  .ek-sidkort b{display:block;color:#0d2440;font-size:14.5px;margin-bottom:2px}
  .ek-sidkort:hover{border-color:#c8642a}
  .ek-kort.stor{display:grid;grid-template-columns:260px minmax(0,1fr)}
  .ek-kort.stor .ek-kort-bild{height:auto;min-height:100%}
  .ek-kort-inre{grid-template-columns:70px minmax(0,1fr);gap:18px;padding:20px}
  .ek-bricka{height:84px}
  .ek-band{flex-direction:row;align-items:center;justify-content:space-between;padding:36px 36px}
}
@media (max-width:400px){
  .ek-hero{margin:10px 10px 0;min-height:270px;border-radius:22px}
  .ek-hero-inre{padding:28px 20px 30px}
  .ek-flikar button{font-size:13.5px}
  .ek-kort-inre{grid-template-columns:54px minmax(0,1fr);gap:12px;padding:14px}
  .ek-bricka{height:70px}
  .ek-bricka b{font-size:26px}
  .ek-kort h4{font-size:19px}
}
`
