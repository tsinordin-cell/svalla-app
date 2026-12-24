import './forum.css'

/** Forumets startsida medan den hämtas: samma plats för sök, havskort och lista som på sidan. */
const sk = { background: 'rgba(30,92,130,0.09)', borderRadius: 999 } as const

export default function ForumLoading() {
  return (
    <div className="fo-sida">
      <div className="fo-in" style={{ paddingTop: 112 }}>
        <div className="fo-topp">
          <div style={{ flex: 1, height: 48, ...sk }} className="sk" />
          <div style={{ width: 150, height: 48, ...sk }} className="sk" />
        </div>
        <div style={{ height: 184, margin: '18px 0 28px', ...sk, borderRadius: 20 }} className="sk" />
        <div style={{ width: '45%', height: 20, marginBottom: 14, ...sk }} className="sk" />
        <div className="fo-lista">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="fo-rad" style={{ paddingBottom: 14 }}>
              <div className="fo-rad-ikon sk" style={{ background: sk.background }} />
              <div style={{ flex: 1, paddingTop: 18 }}>
                <div style={{ width: '70%', height: 14, marginBottom: 10, ...sk }} className="sk" />
                <div style={{ width: '40%', height: 10, ...sk }} className="sk" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .sk { animation: sk-pulse 1.6s ease-in-out infinite; }
        @keyframes sk-pulse { 0%,100%{opacity:1} 50%{opacity:.45} }
      `}</style>
    </div>
  )
}
