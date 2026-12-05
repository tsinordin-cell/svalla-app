/**
 * Stillbild när kartan inte kan ritas (ingen WebGL, eller kontexten föll bort).
 * Texten är lugn med flit: besökaren ska kunna läsa vidare, inte mötas av ett fel.
 */
type Props = {
  /** Brödtext under rubriken. */
  text?: string
}

const STANDARD = 'Den här webbläsaren saknar stöd för kartgrafik. Platserna i listan går att använda som vanligt.'

export default function KartaUtanWebGL({ text = STANDARD }: Props) {
  return (
    <div className="karta-reserv" data-karta-reserv="" role="img" aria-label="Kartan kan inte visas här">
      <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
        <line x1="8" y1="2" x2="8" y2="18" />
        <line x1="16" y1="6" x2="16" y2="22" />
      </svg>
      <p className="karta-reserv-rubrik">Kartan kan inte visas här</p>
      <p className="karta-reserv-text">{text}</p>
      <style>{`
        .karta-reserv {
          width: 100%;
          height: 100%;
          min-height: 220px;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 28px 22px;
          text-align: center;
          background:
            radial-gradient(120% 80% at 50% 100%, rgba(30, 92, 130, 0.16), transparent 55%),
            linear-gradient(180deg, #f7f4ee 0%, #d5e6ec 100%);
          color: #1e5c82;
        }
        .karta-reserv-rubrik {
          margin: 4px 0 0;
          font-size: 16px;
          font-weight: 700;
          letter-spacing: -0.01em;
          color: #14202a;
        }
        .karta-reserv-text {
          margin: 0;
          max-width: 34em;
          font-size: 13.5px;
          line-height: 1.5;
          color: #3d5560;
        }
      `}</style>
    </div>
  )
}
