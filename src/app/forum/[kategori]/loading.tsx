import ListaLaddar from '../ListaLaddar'

/** Kategorin medan trådarna hämtas: samma hav och samma lista som på sidan. */
export default function ForumKategoriLoading() {
  return (
    <div className="fo-sida">
      <div className="fo-hav under-klockan under-klockan--mork">
        <div className="fo-hav-in">
          <div className="fo-hav-topp" />
          <div className="fo-hav-kat">
            <div className="fo-rad-ikon fo-sk" />
            <div style={{ flex: 1 }}>
              <div className="fo-sk" style={{ width: '40%', height: 24, marginBottom: 10 }} />
              <div className="fo-sk" style={{ width: '70%', height: 14 }} />
            </div>
          </div>
        </div>
        <div className="fo-hav-vag" aria-hidden="true">
          <svg viewBox="0 0 390 40" preserveAspectRatio="none" focusable="false">
            <path d="M0 26C58 16 120 17 188 23S306 36 390 18V40H0Z" />
          </svg>
        </div>
      </div>
      <div className="fo-sidan"><ListaLaddar /></div>
    </div>
  )
}
