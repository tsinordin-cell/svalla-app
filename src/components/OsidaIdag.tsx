'use client'
/**
 * Svaret överst på ösidan: hur kommer jag dit, när går sista båten hem och vilken säsong gäller.
 *
 * Tiderna kommer ur samma API:er som Avgångar och Sista båten. Rutan hittar aldrig på: svarar källan
 * inte står det, med länk till operatörens reseplanerare. "Vi hittar ingen" skrivs aldrig som "det går ingen".
 */
import { useEffect, useState, type ReactNode } from 'react'
import { getIslandTransit, getIslandNoTransitReason, getReseplanerare } from '@/lib/transit-stops'
import { utanLangVantan } from '@/lib/langa-resor'
import { dagEtikett } from '@/lib/transitDate'
import { bryggnamn, delaText, minuterKvar } from '@/lib/osidaIdag'
import { getLandvag } from '@/lib/landvag'
import { getBatvag, HEM_BAT } from '@/lib/batvag'
import Icon from '@/components/Icon'

type Ben = { fromName: string; fromTime: string; toName: string; toTime: string; isWalk: boolean; rtFromTime?: string }
type Resa = { durationMin: number; startTime: string; startDate: string; endTime: string; changes: number; legs: Ben[]; cancelled?: boolean }
type Dit = { fel?: string | null; error?: string; trips?: Resa[] }
type Hem = { fel?: string | null; error?: string; return?: Resa | null }

async function hamta<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url)
    return r.ok ? ((await r.json()) as T) : null
  } catch {
    return null
  }
}

function Rad({ ikon, rubrik, varde, under, lugn }: { ikon: 'ship' | 'home' | 'sun' | 'car' | 'compass' | 'sailboat'; rubrik: string; varde: ReactNode; under?: ReactNode; lugn?: boolean }) {
  return (
    <div className="oi-rad">
      <span className="oi-ikon"><Icon name={ikon} size={20} aria-hidden /></span>
      <div className="oi-text">
        <span className="oi-rubrik">{rubrik}</span>
        <span className={!lugn ? 'oi-varde' : typeof varde === 'string' && varde.length > 60 ? 'oi-varde oi-lugn oi-lang' : 'oi-varde oi-lugn'}>{varde}</span>
        {under && <span className="oi-under">{under}</span>}
      </div>
    </div>
  )
}

export default function OsidaIdag({ slug, namn, restid, sasong }: { slug: string; namn: string; restid: string; sasong: string }) {
  const cfg = getIslandTransit(slug)
  const harTider = !!cfg && !cfg.stangd && !getIslandNoTransitReason(slug)
  const land = harTider ? null : getLandvag(slug)
  const bat = harTider || land ? null : getBatvag(slug)
  const hemBat = bat && (bat.hem ?? HEM_BAT[bat.satt])
  const [dit, setDit] = useState<Dit | null>(null)
  const [hem, setHem] = useState<Hem | null>(null)
  const [klar, setKlar] = useState(!harTider)
  const [nu, setNu] = useState(0)

  useEffect(() => {
    if (!harTider) return
    let av = false
    const las = async () => {
      const q = encodeURIComponent(slug)
      const [d, h] = await Promise.all([
        hamta<Dit>(`/api/transit/departures?dest=${q}`),
        hamta<Hem>(`/api/transit/last-departure?dest=${q}`),
      ])
      if (av) return
      setDit(d)
      setHem(h)
      setNu(Date.now())
      setKlar(true)
    }
    las()
    // Sidan kan ligga öppen länge. Dolda flikar hämtar inget (ResRobots kvot, 2026-12-23).
    const id = setInterval(() => { if (!document.hidden) las() }, 5 * 60_000)
    const visad = () => { if (!document.hidden) las() }
    document.addEventListener('visibilitychange', visad)
    return () => { av = true; clearInterval(id); document.removeEventListener('visibilitychange', visad) }
  }, [slug, harTider])

  // Lång restid kortas till tre rader; hela texten står på Komma dit. Säsongen visas hel, den står ingen annanstans.
  const res = delaText(restid)
  const sas = delaText(sasong)
  const planerare = getReseplanerare(slug)
  const planerarLank = <a href={planerare.url} target="_blank" rel="noopener noreferrer">{planerare.namn}</a>
  const vagen = <a href={`/o/${slug}/komma-dit`}>Så tar du dig hit</a>

  const ditOk = !!dit && !dit.fel && !dit.error && Array.isArray(dit.trips)
  const hemOk = !!hem && !hem.fel && !hem.error
  const resa = ditOk ? utanLangVantan((dit.trips ?? []).filter(t => Array.isArray(t.legs) && t.legs.length > 0 && !t.cancelled))[0] : undefined
  const sista = hemOk && hem.return && Array.isArray(hem.return.legs) && hem.return.legs.length > 0 ? hem.return : null
  const kvar = sista ? minuterKvar(sista.legs[0]?.rtFromTime || sista.startTime, nu) : null

  return (
    <section className="oi" aria-label={`Ta dig till ${namn}`} aria-busy={!klar}>
      <style>{CSS}</style>

      {!klar && [0, 1].map(i => (
        <div key={i} className="oi-rad" aria-hidden="true"><span className="oi-ikon" /><div className="oi-text"><span className="oi-sk oi-sk-kort" /><span className="oi-sk" /></div></div>
      ))}

      {land && (
        <>
          <Rad ikon="car" rubrik="Ta dig hit" lugn varde={land.kort} under={vagen} />
          {land.satt === 'vag' ? (
            <Rad ikon="home" rubrik="Hem igen" lugn varde="Ingen sista båt att passa" under="Med bil åker du när du vill. Åker du buss, kolla sista turen." />
          ) : (
            <Rad ikon="home" rubrik="Hem igen" lugn varde={land.hem?.kort ?? 'Kolla när sista färjan går'}
              under={<>{land.hem && <>{land.hem.mer} </>}{land.led ? <a href={land.led} target="_blank" rel="noopener noreferrer">Färjan hos Trafikverket</a> : !land.hem && 'Vi har inga tider för den här färjan.'}</>} />
          )}
        </>
      )}

      {bat && hemBat && (
        <>
          <Rad ikon={bat.satt === 'tur' ? 'ship' : 'sailboat'} rubrik="Ta dig hit" lugn varde={bat.kort} under={vagen} />
          <Rad ikon="home" rubrik="Hem igen" lugn varde={hemBat.kort}
            under={<>{hemBat.mer}{bat.turer && <> <a href={bat.turer} target="_blank" rel="noopener noreferrer">Turer och bokning</a></>}</>} />
        </>
      )}

      {klar && !land && !bat && (!harTider || (!ditOk && !hemOk)) && (
        <Rad ikon={harTider || res.kort ? 'ship' : 'compass'} rubrik="Ta dig hit" lugn
          varde={harTider ? 'Tiderna saknas just nu' : res.kort || `Vägen till ${namn}`}
          under={harTider ? <>{restid && <span className="oi-kap">{restid}</span>}Se tiderna i {planerarLank}.</> : <>{res.mer && <span className="oi-kap">{res.mer}</span>}{vagen}</>} />
      )}

      {klar && harTider && (ditOk || hemOk) && (
        <>
          {resa ? (
            <Rad ikon="ship" rubrik="Nästa resa hit"
              varde={<>{resa.startTime}<small>{[dagEtikett(resa.startDate), 'från ' + (bryggnamn(resa.legs[0]?.fromName) || cfg!.originStopName)].filter(Boolean).join(' ')}</small></>}
              under={<>Framme {resa.endTime}, {resa.changes === 0 ? 'utan byte' : resa.changes === 1 ? '1 byte' : `${resa.changes} byten`} · {vagen}</>} />
          ) : (
            <Rad ikon="ship" rubrik="Nästa resa hit" lugn varde={ditOk ? 'Vi hittar ingen resa just nu' : 'Kan inte hämtas just nu'} under={<>Se {planerarLank}</>} />
          )}
          {sista ? (
            <Rad ikon="home" rubrik="Sista båten hem i dag" lugn={kvar !== null && kvar < 0}
              varde={sista.cancelled ? <><s>{sista.startTime}</s> <b className="oi-fara">Inställd</b></>
                : kvar !== null && kvar < 0 ? `Har gått (${sista.startTime})`
                : <>{sista.startTime}<small>från {bryggnamn(sista.legs[0]?.fromName) || cfg!.destStopName}</small></>}
              under={cfg!.bestallning ? <>Turen kan kräva att du beställer i förväg. <a href={`/o/${slug}?bana=dag`}>Läs mer</a></> : undefined} />
          ) : (
            <Rad ikon="home" rubrik="Sista båten hem i dag" lugn varde={hemOk ? 'Vi hittar ingen båt hem i dag' : 'Kan inte hämtas just nu'} under={<>Se {planerarLank}</>} />
          )}
        </>
      )}

      {sas.kort && <Rad ikon="sun" rubrik="Säsong" lugn varde={sas.kort} under={sas.mer || undefined} />}
    </section>
  )
}

const CSS = `
.oi{background:var(--surface-1);border:1px solid var(--hairline-strong);border-radius:20px;box-shadow:var(--shadow-soft);overflow:hidden}
.oi-rad{display:flex;gap:14px;padding:14px 16px;align-items:flex-start}
.oi-rad+.oi-rad{border-top:1px solid var(--hairline-strong)}
.oi-ikon{flex-shrink:0;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--sea-10);color:var(--sea)}
.oi-text{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.oi-rubrik{font-size:14px;color:var(--txt3)}
.oi-varde{font-size:24px;font-weight:700;line-height:1.2;color:var(--txt);font-variant-numeric:tabular-nums}
.oi-varde small{font-size:16px;font-weight:600;margin-left:8px;color:var(--txt2)}
.oi-lugn{font-size:16px;font-weight:600;line-height:1.4}
.oi-lang{font-weight:400}
.oi-kap{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.oi-under{font-size:14px;line-height:1.5;color:var(--txt2)}
.oi-under a{color:var(--sea);font-weight:600;text-underline-offset:3px}
.oi-fara{color:var(--fara);font-size:18px}
.oi-sk{display:block;height:24px;width:70%;border-radius:8px;background:var(--sea-10)}
.oi-sk-kort{height:14px;width:35%;margin-bottom:4px}
@media (min-width:768px){.oi{display:grid;grid-auto-flow:column;grid-auto-columns:1fr}.oi-rad{padding:20px}.oi-rad+.oi-rad{border-top:0;border-left:1px solid var(--hairline-strong)}}
`
