import '../../forum.css'

/** Tråden medan den hämtas: havet, frågan och svaren på samma plats som på sidan. */
const sk = { background: 'rgba(30,92,130,0.09)', borderRadius: 999 } as const
const skHav = { background: 'rgba(255,255,255,0.14)', borderRadius: 999 } as const

export default function ForumTradLoading() {
  return (
    <div className="fo-sida">
      <div className="fo-hav under-klockan under-klockan--mork">
        <div className="fo-hav-in">
          <div style={{ width: 110, height: 16, margin: '14px 0 28px', ...skHav }} className="sk" />
          <div style={{ width: '88%', height: 22, marginBottom: 10, ...skHav }} className="sk" />
          <div style={{ width: '56%', height: 22, marginBottom: 20, ...skHav }} className="sk" />
          <div style={{ width: 160, height: 36, ...skHav }} className="sk" />
        </div>
        <div className="fo-hav-vag" aria-hidden="true">
          <svg viewBox="0 0 390 40" preserveAspectRatio="none" focusable="false">
            <path d="M0 26C58 16 120 17 188 23S306 36 390 18V40H0Z" />
          </svg>
        </div>
      </div>
      <div className="fo-trad">
        <div className="fo-fraga">
          {['100%', '94%', '70%'].map(b => <div key={b} style={{ width: b, height: 14, margin: '5px 0 10px', ...sk }} className="sk" />)}
        </div>
        <div style={{ width: 90, height: 20, margin: '30px 0 22px', ...sk }} className="sk" />
        {[1, 2, 3].map(i => (
          <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 30 }}>
            <div style={{ width: 36, height: 36, flexShrink: 0, ...sk }} className="sk" />
            <div style={{ flex: 1 }}>
              <div style={{ width: '40%', height: 14, marginBottom: 12, ...sk }} className="sk" />
              <div style={{ width: '86%', height: 12, marginBottom: 8, ...sk }} className="sk" />
              <div style={{ width: '64%', height: 12, ...sk }} className="sk" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
