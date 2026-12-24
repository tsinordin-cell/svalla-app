'use client'

import { useId } from 'react'
import { F } from './farger'

/**
 * Profilbilden i en livboj som guppar på vattnet (guiden, 2026-12-24).
 * Samma färger, bläckkant och kritkorn som havet i de andra stegen.
 */
export default function Livboj({ bild, bokstav, onClick, laser }: { bild: string | null; bokstav: string; onClick: () => void; laser: boolean }) {
  const id = 'ob-boj' + useId().replace(/[^a-zA-Z0-9]/g, '')
  // Fyra orange fält på en ljus ring, snett som på en riktig livboj.
  const falt = [45, 135, 225, 315].map(v => {
    const b = 24 * Math.PI / 180, c = v * Math.PI / 180
    const p = (r: number, a: number) => `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`
    return `M${p(94, c - b)} A94 94 0 0 1 ${p(94, c + b)} L${p(64, c + b)} A64 64 0 0 0 ${p(64, c - b)} Z`
  })
  return (
    <button type="button" onClick={onClick} disabled={laser} className="ob-boj" aria-label={bild ? 'Byt profilbild' : 'Välj profilbild'}>
      <span className="ob-boj-mitt">
        {bild
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={bild} alt="" />
          : <span aria-hidden>{bokstav}</span>}
      </span>
      <svg viewBox="0 0 200 200" aria-hidden>
        <defs>
          <filter id={`${id}-korn`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="3" />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.2 1.25" />
          </filter>
          <clipPath id={`${id}-ring`}><path clipRule="evenodd" d="M100 6a94 94 0 1 0 0 188a94 94 0 1 0 0-188Z M100 36a64 64 0 1 1 0 128a64 64 0 1 1 0-128Z" /></clipPath>
        </defs>
        {/* Linan hänger i bågar utanför ringen, fäst mitt på de orange fälten. */}
        <path d="M33.5 33.5 Q100 -41 166.5 33.5 Q241 100 166.5 166.5 Q100 241 33.5 166.5 Q-41 100 33.5 33.5" fill="none" stroke={F.black} strokeWidth="2.4" strokeLinecap="round" />
        <g clipPath={`url(#${id}-ring)`}>
          <rect width="200" height="200" fill={F.kort} />
          {falt.map(d => <path key={d} d={d} fill={F.orange} />)}
          <circle cx="100" cy="100" r="68" fill="none" stroke={F.black} strokeOpacity=".16" strokeWidth="9" />
          <circle cx="100" cy="100" r="86" fill="none" stroke={F.vit} strokeOpacity=".2" strokeWidth="5" />
          <rect width="200" height="200" filter={`url(#${id}-korn)`} opacity=".28" />
        </g>
        {[[33.5, 33.5], [166.5, 33.5], [166.5, 166.5], [33.5, 166.5]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill={F.kort} stroke={F.black} strokeWidth="2.2" />)}
        <circle cx="100" cy="100" r="94" fill="none" stroke={F.black} strokeWidth="2.6" />
        <circle cx="100" cy="100" r="64" fill="none" stroke={F.black} strokeWidth="2.6" />
      </svg>
      <span className="ob-bild-kamera ob-boj-kamera" aria-hidden>
        <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
      </span>
    </button>
  )
}
