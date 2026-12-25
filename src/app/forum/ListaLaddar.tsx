import './forum.css'
import './forum-sidor.css'

/** En lista medan den hämtas: raderna ligger där de sedan ligger. */
export default function ListaLaddar({ rader = 5 }: { rader?: number }) {
  return (
    <div className="fo-lista" aria-hidden="true">
      {Array.from({ length: rader }, (_, i) => (
        <div key={i} className="fo-rad" style={{ paddingBottom: 14 }}>
          <div className="fo-rad-vem fo-sk" />
          <div style={{ flex: 1, paddingTop: 18 }}>
            <div className="fo-sk" style={{ width: '70%', height: 14, marginBottom: 10 }} />
            <div className="fo-sk" style={{ width: '85%', height: 10, marginBottom: 8 }} />
            <div className="fo-sk" style={{ width: '40%', height: 10 }} />
          </div>
        </div>
      ))}
    </div>
  )
}
