/** Spelarens knappar. Fyllda, så att de syns i solljus på däck. */
const YTA = { viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true } as const

export const PlayIkon = () => <svg {...YTA} width="20" height="20"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z" /></svg>
export const PausIkon = () => <svg {...YTA} width="20" height="20"><rect x="6" y="5" width="4.5" height="14" rx="1.5" /><rect x="13.5" y="5" width="4.5" height="14" rx="1.5" /></svg>
export const StoppIkon = () => <svg {...YTA} width="20" height="20"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
export const NastaIkon = () => <svg {...YTA} width="22" height="22"><path d="M5 5.8v12.4a1 1 0 0 0 1.54.84L16 13v5a1.2 1.2 0 0 0 2.4 0V6A1.2 1.2 0 0 0 16 6v5L6.54 4.96A1 1 0 0 0 5 5.8z" /></svg>

/** Säg det igen. */
export const IgenIkon = () => <svg {...YTA} width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5L4.5 8.7M4.5 4.2v4.5H9" /></svg>

export function LjudIkon({ pa }: { pa: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5 6.5 9H3v6h3.5l4.5 4z" fill="currentColor" />
      {pa ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.2a8.2 8.2 0 0 1 0 11.6" /> : <path d="m16 9.5 5 5M21 9.5l-5 5" />}
    </svg>
  )
}

/** Medan kartan laddas ligger färjan och gungar på vattnet. */
export const Farja = () => (
  <div className="ob-laddar" role="status" aria-label="Kartan laddas">
    <div className="ob-gung"><b /><b /><b />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/kreativ/scen-angbat.webp" alt="" />
    </div>
  </div>
)
export const Laddar = () => <div className="ob-scen"><div className="ob-yta" /><Farja /></div>
