'use client'

/**
 * Skärgårdspasset (Claes 2026-12-31: "kanske få in lite gamification"). Stämplarna följer med från resa till resa.
 * Allt ligger i telefonen. Inget konto, inga topplistor och inget sparas hos oss.
 */
import Icon from '@/components/Icon'
import type { Sprak } from './data'
import { LINJER } from './linjer'
import type { LinjeId } from './linjetyp'
import { passet } from './pass'

const T = {
  sv: {
    titel: 'Ditt skärgårdspass', av: 'av', stamplar: 'stämplar', grader: ['Landkrabba', 'Däcksgäst', 'Jungman', 'Matros', 'Styrman', 'Skeppare'],
    kvar: (n: number, g: string) => `${n} ${n === 1 ? 'stämpel' : 'stämplar'} kvar till ${g}`, klart: 'Alla stämplar är dina. Nu kan du skärgården.', nasta: 'Nästa resa', telefon: 'Passet finns bara i den här telefonen.',
  },
  en: {
    titel: 'Your archipelago passport', av: 'of', stamplar: 'stamps', grader: ['Landlubber', 'Passenger', 'Deckhand', 'Sailor', 'First mate', 'Skipper'],
    kvar: (n: number, g: string) => `${n} ${n === 1 ? 'stamp' : 'stamps'} left to ${g}`, klart: 'All the stamps are yours. Now you know the archipelago.', nasta: 'Next trip', telefon: 'The passport is only on this phone.',
  },
  de: {
    titel: 'Dein Schärenpass', av: 'von', stamplar: 'Stempel', grader: ['Landratte', 'Passagier', 'Schiffsjunge', 'Matrose', 'Steuermann', 'Kapitän'],
    kvar: (n: number, g: string) => `Noch ${n} Stempel bis ${g}`, klart: 'Alle Stempel gehören dir. Jetzt kennst du die Schären.', nasta: 'Nächste Fahrt', telefon: 'Den Pass gibt es nur auf diesem Telefon.',
  },
} as const

/** `valj` byter tur på startsidan. Utan den visas bara läget. */
export default function Skargardspass({ har, sprak, valj }: { har: string[]; sprak: Sprak; valj?: (id: LinjeId) => void }) {
  const p = passet(har, LINJER), t = T[sprak], n = p.nasta
  return (
    <section className="ob-pass" aria-label={t.titel}>
      <header>
        <div><small>{t.titel}</small><h2>{t.grader[p.grad]}</h2></div>
        <b>{p.har}<span> {t.av} {p.av}<span className="ob-dold"> {t.stamplar}</span></span></b>
      </header>
      <p>{p.grad === 5 ? t.klart : t.kvar(p.kvar, t.grader[p.grad + 1]!)}</p>
      <ul>
        {p.rader.map(r => (
          <li key={r.id}>
            <span>{r.mal}<small>{r.har} {t.av} {r.av}</small></span>
            <i aria-hidden><i style={{ width: `${(100 * r.har) / r.av}%` }} /></i>
          </li>
        ))}
      </ul>
      {n && valj && <button type="button" className="ob-lankknapp" onClick={() => valj(n.id)}><Icon name="ship" size={16} stroke={2.4} />{t.nasta}: {n.start} → {n.mal}</button>}
      <p className="ob-under">{t.telefon}</p>
    </section>
  )
}

export const PASS_CSS = `
.ob-pass{margin-top:24px;padding:18px;border-radius:20px;border:1px solid var(--ob-linje);background:color-mix(in srgb,var(--acc) 6%,transparent)}
.ob-pass header{display:flex;align-items:flex-end;justify-content:space-between;gap:12px}
.ob-pass header small{font-size:14px;font-weight:600;color:var(--txt2)}
.ob .ob-pass h2{margin:2px 0 0;font-size:24px;line-height:1.1}
.ob-pass header b{font-size:32px;line-height:1;font-variant-numeric:tabular-nums;color:var(--ob-acc);white-space:nowrap}
.ob-pass header b span{font-size:14px;font-weight:600;color:var(--txt2)}
.ob-pass p{margin:8px 0 0;font-size:16px;color:var(--txt2)}
.ob-pass ul{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:12px}
.ob-pass li>span{display:flex;justify-content:space-between;font-size:14px;font-weight:600;color:var(--txt)}
.ob-pass li small{font-size:14px;font-weight:500;color:var(--txt2);font-variant-numeric:tabular-nums}
.ob-pass li>i{display:block;margin-top:6px;height:8px;border-radius:999px;overflow:hidden;background:color-mix(in srgb,var(--txt3) 22%,transparent)}
.ob-pass li>i>i{display:block;height:100%;border-radius:999px;background:var(--acc);transition:width .6s ease}
.ob-pass .ob-lankknapp{margin-top:10px}
@media (prefers-reduced-motion:reduce){.ob-pass li>i>i{transition:none}}
`
