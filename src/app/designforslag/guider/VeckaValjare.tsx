'use client'
import { useState } from 'react'
import type { Vecka } from './underlag'

type Del = { id: string; rubrik: string; veckor: number[]; nod: React.ReactNode }
type O = { slug: string; namn: string; foto: string | null }

/**
 * Samma tider som i guiden, dag för dag, för de tre öar där både ut- och hemresan är uträknad.
 * KÄLLA: https://kund.printhuset-sthlm.se/wa/w11.pdf, https://kund.printhuset-sthlm.se/wa/w16.pdf och
 * https://kund.printhuset-sthlm.se/wa/w21.pdf (lästa 2026-12-31 av den som skrev guiden).
 */
const DAGAR = ['Fredag', 'Lördag', 'Söndag'] as const
const TIDER: Record<string, Record<(typeof DAGAR)[number], [number, number, string]>> = {
  sandhamn: { 'Fredag': [2.75, 6.25, 'Knappt 3 eller drygt 6 timmar'], 'Lördag': [1.17, 6.75, 'Drygt 1 eller nästan 7 timmar'], 'Söndag': [1.58, 5.08, '1,5 eller 5 timmar'] },
  uto: { 'Fredag': [2.67, 7.17, 'Drygt 2,5, 5 eller drygt 7 timmar'], 'Lördag': [3.33, 6.33, 'Drygt 3 eller drygt 6 timmar'], 'Söndag': [3.33, 6.33, 'Drygt 3 eller drygt 6 timmar'] },
  grinda: { 'Fredag': [6.33, 6.33, 'Drygt 6 timmar'], 'Lördag': [6.33, 6.33, 'Drygt 6 timmar'], 'Söndag': [2.5, 6.92, '2,5 eller nästan 7 timmar'] },
}

export default function VeckaValjare({ fraga, veckor, delar, oar, ingress, efter }: {
  fraga: string; veckor: Vecka[]; delar: Del[]; oar: O[]; ingress: React.ReactNode; efter: React.ReactNode
}) {
  const [nr, setNr] = useState(veckor.find(v => v.nr === '9')?.nr ?? veckor[0]?.nr ?? '')
  const [dag, setDag] = useState<(typeof DAGAR)[number]>('Lördag')
  const vald = veckor.find(v => v.nr === nr)
  const min = veckor.length ? delar.filter(d => d.veckor.includes(Number(nr))) : delar.slice(0, 1)
  const ovriga = delar.filter(d => !min.includes(d))
  return (
    <>
      {veckor.length > 0 && (
        <section className="gd-b-val" aria-labelledby="fraga">
          <h2 id="fraga">{fraga}</h2>
          <div role="group" aria-labelledby="fraga" className="gd-b-knappar">
            {veckor.map(v => (
              <button key={v.nr} type="button" aria-pressed={v.nr === nr} onClick={() => setNr(v.nr)}><small>Vecka</small><b>{v.nr}</b></button>
            ))}
          </div>
          {veckor.map(v => (
            <p key={v.nr} hidden={v.nr !== vald?.nr} className="gd-b-svar"><b>{v.datum}</b><span dangerouslySetInnerHTML={{ __html: v.kommuner }} /></p>
          ))}
        </section>
      )}
      {oar.length > 0 && (
        <section className="gd-b-jamfor" hidden={nr !== '9'} aria-labelledby="jamfor">
          <h2 id="jamfor" className="gd-h2">Så länge hinner ni vara på ön</h2>
          <div className="gd-b-dagar" role="group" aria-label="Dag">
            {DAGAR.map(d => <button key={d} type="button" aria-pressed={d === dag} onClick={() => setDag(d)}>{d}</button>)}
          </div>
          <p className="gd-skala"><b>Tid på ön</b><span><i />Kortast</span><span className="gd-skala-lang"><i />Längst</span></p>
          <ul>
            {oar.map(o => {
              const t = TIDER[o.slug]?.[dag]
              if (!t) return null
              return (
                <li key={o.slug}>
                  <span className="gd-b-mini" style={o.foto ? { backgroundImage: `url("${o.foto}")` } : undefined} />
                  <span className="gd-b-stapelrad">
                    <span><b>{o.namn}</b><small>{t[2]}</small></span>
                    <span className="gd-stapel" aria-hidden="true"><i style={{ width: `${(t[1] / 8) * 100}%` }} />{t[0] !== t[1] && <b style={{ width: `${(t[0] / 8) * 100}%` }} />}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      <section className="gd-b-delar">
        <h2 className="gd-h2">{veckor.length ? `Det här passar vecka ${nr}` : 'Innehåll'}</h2>
        {min.map((d, i) => <details key={d.id + nr} open={i === 0} id={d.id}><summary>{d.rubrik}</summary><div>{d.nod}</div></details>)}
        <h2 className="gd-h2">Allt annat i guiden</h2>
        {veckor.length > 0 && <details><summary>Om lovveckorna</summary><div>{ingress}{efter}</div></details>}
        {veckor.length === 0 && <div className="gd-text">{ingress}</div>}
        {ovriga.map(d => <details key={d.id + nr} id={d.id}><summary>{d.rubrik}</summary><div>{d.nod}</div></details>)}
      </section>
    </>
  )
}
