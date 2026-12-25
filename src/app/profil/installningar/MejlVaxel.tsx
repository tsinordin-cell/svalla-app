'use client'
import { useState } from 'react'
import { Ikon } from './InstallningarDelar'

async function sparaVal(pa: boolean): Promise<void> {
  const r = await fetch('/api/forum/mejlval', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pa }),
  })
  if (!r.ok) throw new Error(String(r.status))
}

/** Mejl när någon svarar i forumet: på eller av (2026-12-25). Går valet inte att spara går växeln tillbaka. */
export default function MejlVaxel({ start, spara = sparaVal }: { start: boolean; spara?: (pa: boolean) => Promise<void> }) {
  const [pa, setPa] = useState(start)
  const [sparar, setSparar] = useState(false)
  const [fel, setFel] = useState(false)

  async function vaxla() {
    if (sparar) return
    const nytt = !pa
    setPa(nytt); setSparar(true); setFel(false)
    try {
      await spara(nytt)
    } catch {
      setPa(!nytt); setFel(true)
    } finally {
      setSparar(false)
    }
  }

  return (
    <>
      <h2 className="inst-rubrik">Mejl</h2>
      <div className="inst-kort inst-mejl">
        <button type="button" className="inst-rad" role="switch" aria-checked={pa} aria-describedby="inst-mejl-under" aria-label="Svar i forumet" onClick={vaxla}>
          <span style={{ color: 'var(--i-sea)' }}><Ikon namn="brev" size={20} /></span>
          <span className="inst-rad-text">
            <span className="inst-rad-titel" style={{ display: 'block' }}>Svar i forumet</span>
            <span id="inst-mejl-under" className="inst-rad-under" style={{ display: 'block' }}>
              När någon svarar i en diskussion du startat eller följer
            </span>
          </span>
          <span className="inst-vaxel" aria-hidden="true" />
        </button>
      </div>
      {fel && <p role="alert" className="inst-not inst-fara" style={{ margin: '-12px 6px 22px' }}>Valet gick inte att spara. Försök igen.</p>}
    </>
  )
}
