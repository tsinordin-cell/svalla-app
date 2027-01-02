'use client'

/** Efter resan: hur gick det mot alla andra som har åkt i dag? Inget skickas förrän man trycker. */
import { useState } from 'react'
import Icon from '@/components/Icon'
import { trackEvent } from '@/lib/analytics'
import type { Sprak } from './data'
import { type Dagens, dagensTelefon } from './dagens'
import type { LinjeId } from './linjetyp'

const T = {
  sv: { titel: 'Dagens båt', hur: 'Hur gick det mot alla andra som har åkt i dag? Du får ett påhittat namn. Listan börjar om varje natt.', knapp: 'Jämför med dagens resenärer', vantar: 'Räknar', fel: 'Det gick inte nu. Försök igen när du har nät.', du: 'Ditt namn i dag är', fick: 'fick', av: 'av', battre: (n: number, a: number, v: boolean) => `Bättre än ${n} av ${a} ${v ? 'den senaste veckan' : 'i dag'}.`, forst: 'Först ut! Nu får de andra försöka slå det.', topp: { dag: 'Bäst i dag', vecka: 'Bäst den senaste veckan' } },
  en: { titel: 'Boat of the day', hur: 'How did it go compared with everybody else today? You get a made up name. The list starts over every night.', knapp: 'Compare with today’s travellers', vantar: 'Counting', fel: 'That did not work. Try again when you have a connection.', du: 'Your name today is', fick: 'got', av: 'of', battre: (n: number, a: number, v: boolean) => `Better than ${n} of ${a} ${v ? 'in the last week' : 'today'}.`, forst: 'You are first! Now the others can try to beat it.', topp: { dag: 'Best today', vecka: 'Best in the last week' } },
  de: { titel: 'Das Boot des Tages', hur: 'Wie lief es im Vergleich zu allen anderen heute? Du bekommst einen erfundenen Namen. Die Liste beginnt jede Nacht neu.', knapp: 'Mit den Reisenden von heute vergleichen', vantar: 'Zählt', fel: 'Das ging gerade nicht. Versuch es noch mal, wenn du Netz hast.', du: 'Dein Name heute ist', fick: 'hat', av: 'von', battre: (n: number, a: number, v: boolean) => `Besser als ${n} von ${a} ${v ? 'in der letzten Woche' : 'heute'}.`, forst: 'Du bist zuerst! Jetzt können die anderen versuchen, dich zu schlagen.', topp: { dag: 'Die Besten heute', vecka: 'Die Besten der letzten Woche' } },
} as const

export default function DagensBat({ linje, sprak, poang, max }: { linje: LinjeId; sprak: Sprak; poang: number[]; max: number }) {
  const t = T[sprak], [svar, setSvar] = useState<Dagens | 'vantar' | 'fel' | null>(null)
  const skicka = async () => {
    setSvar('vantar')
    try {
      const tel = dagensTelefon(), r = await fetch('/ombord/dagens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ linje, resultat: poang.map((p, i) => ({ spelare: `${tel}${i}`, poang: p, max })) }) })
      if (!r.ok) { setSvar('fel'); return }
      setSvar(await r.json() as Dagens)
      trackEvent('ombord_dagens', { linje, sprak })
    } catch { setSvar('fel') }
  }
  const klart = svar && typeof svar === 'object' ? svar : null
  return (
    <section className="ob-dagens" aria-label={t.titel}>
      <h2>{t.titel}</h2>
      {!klart && <><p className="ob-under">{t.hur}</p><button type="button" className="ob-start ob-start-ljus" disabled={svar === 'vantar'} onClick={() => void skicka()}><Icon name="trophy" size={20} stroke={2.2} />{svar === 'vantar' ? t.vantar : t.knapp}</button></>}
      {svar === 'fel' && <p className="ob-under" role="alert">{t.fel}</p>}
      {klart && (
        <div role="status">
          {klart.jag.map(j => <p key={j.namn} className="ob-dagens-jag">{klart.jag.length > 1 ? <b>{j.namn} {t.fick} {j.poang} {t.av} {j.max}. </b> : <>{t.du} <b>{j.namn}</b>. {j.poang} {t.av} {j.max}. </>}{klart.antal ? t.battre(j.battre, klart.antal, klart.period === 'vecka') : t.forst}</p>)}
          {klart.antal > 0 && <><h3>{t.topp[klart.period]}</h3><ol className="ob-tavla">{klart.topp.map((r, i) => <li key={`${i}${r.namn}`} data-etta={r.jag}><span>{i + 1}</span><b>{r.namn}</b><span>{r.poang} {t.av} {r.max}</span></li>)}</ol></>}
        </div>
      )}
    </section>
  )
}

export const DAGENS_CSS = `
.ob-dagens h3{margin:16px 0 0;font:inherit;font-size:16px;font-weight:700}
.ob-dagens-jag{margin:10px 0 0;font-size:16px;line-height:1.4}
`
