'use client'
import { useState } from 'react'
import { bildUtanMetadata, komprimeraBild } from '@/lib/komprimeraBild'

// Påhittad bild, 240 × 320 när den visas, med påhittad plats (59° 19' N, 18° 4' O) och
// vridning, som från en telefon som hålls stående.
const PROVBILD =
  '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'

/** Letar efter Exif-fältet för GPS (0x8825) eller platsen som XMP-text. */
async function harPlats(fil: Blob): Promise<boolean> {
  const b = new Uint8Array(await fil.arrayBuffer())
  let exif = false
  for (let i = 0; i + 4 < b.length; i++) {
    if (b[i] === 0x45 && b[i + 1] === 0x78 && b[i + 2] === 0x69 && b[i + 3] === 0x66) exif = true
    if (exif && ((b[i] === 0x88 && b[i + 1] === 0x25 && b[i + 2] === 0 && b[i + 3] === 4) || (b[i] === 0x25 && b[i + 1] === 0x88 && b[i + 2] === 4 && b[i + 3] === 0))) return true
    if (b[i] === 0x47 && b[i + 1] === 0x50 && b[i + 2] === 0x53 && b[i + 3] === 0x4c && b[i + 4] === 0x61) return true // GPSLa
  }
  return false
}
const matt = (url: string) => new Promise<string>(klar => {
  const i = new Image()
  i.onload = () => klar(`${i.naturalWidth} × ${i.naturalHeight}`)
  i.onerror = () => klar('kan inte visas här')
  i.src = url
})

type Del = { rubrik: string; url?: string; rad: string }
async function del(rubrik: string, gor: () => Promise<File>): Promise<Del> {
  try {
    const f = await gor()
    const url = URL.createObjectURL(f)
    return { rubrik, url, rad: `${await matt(url)}, ${Math.max(1, Math.round(f.size / 1000))} kB. Platsdata: ${(await harPlats(f)) ? 'JA' : 'nej'}.` }
  } catch (e) {
    return { rubrik, rad: e instanceof Error ? e.message : 'Fel' }
  }
}

async function ritad(bredd: number, hojd: number): Promise<File> {
  const c = document.createElement('canvas'); c.width = bredd; c.height = hojd
  const x = c.getContext('2d')!
  x.fillStyle = '#1e5c82'; x.fillRect(0, 0, bredd, hojd)
  x.fillStyle = '#b4531a'; x.beginPath(); x.arc(bredd / 2, hojd / 3, bredd / 5, 0, 7); x.fill()
  return new Promise((klar, fel) => c.toBlob(b => (b ? klar(new File([b], 'stor.jpg', { type: 'image/jpeg' })) : fel(new Error('ingen bild'))), 'image/jpeg', 0.9))
}
const provbild = async () => new File([Uint8Array.from(atob(PROVBILD), c => c.charCodeAt(0))], 'prov.jpg', { type: 'image/jpeg' })
/** Provbilden inbäddad i en stor fil: platsuppgiften sätts in direkt efter filens början. */
async function storMedPlats(): Promise<File> {
  const stor = new Uint8Array(await (await ritad(4032, 3024)).arrayBuffer())
  const liten = new Uint8Array(await (await provbild()).arrayBuffer())
  let i = 2
  while (liten[i + 1] !== 0xe1) i += 2 + ((liten[i + 2]! << 8) | liten[i + 3]!)
  const exif = liten.subarray(i, i + 2 + ((liten[i + 2]! << 8) | liten[i + 3]!))
  return new File([stor.slice(0, 2), exif.slice(), stor.slice(2)], 'stor.jpg', { type: 'image/jpeg' })
}

const knapp = { padding: '10px 14px', borderRadius: 12, border: '1.5px solid rgba(10,123,140,0.2)', background: 'var(--white)', fontSize: 14, fontWeight: 700, color: 'var(--sea)', cursor: 'pointer' } as const

export default function Prov() {
  const [delar, setDelar] = useState<Del[]>([])
  const [laser, setLaser] = useState(false)
  const kor = async (hamta: () => Promise<File>) => {
    setLaser(true); setDelar([])
    const fil = await hamta()
    setDelar(await Promise.all([
      del('Bilden du valde', async () => fil),
      del('Loggad tur och incheckning', () => komprimeraBild(fil)),
      del('Forum och Loppis', () => bildUtanMetadata(fil)),
    ]))
    setLaser(false)
  }
  return (
    <main style={{ minHeight: '100vh', padding: '24px 20px 140px', background: 'var(--bg)', maxWidth: 900, margin: '0 auto' }}>
      <h1 style={{ fontSize: 22, margin: '0 0 8px' }}>Kontrollsida: bilder som laddas upp</h1>
      <p style={{ fontSize: 14, color: 'var(--txt2)', margin: '0 0 16px' }}>Allt händer i din webbläsare. Ingen bild skickas eller sparas.</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        <label style={{ ...knapp, background: 'var(--sea-knapp)', color: '#fff' }}>
          Välj en egen bild
          <input type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) kor(async () => f) }} />
        </label>
        <button style={knapp} onClick={() => kor(provbild)}>Liten provbild</button>
        <button style={knapp} onClick={() => kor(storMedPlats)}>Stor provbild</button>
        <button style={knapp} onClick={() => kor(async () => new File(['....ftypheic'], 'IMG_0042.HEIC', { type: 'image/heic' }))}>Fil som inte går att läsa</button>
      </div>
      <div role="status">{laser ? 'Läser…' : ''}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        {delar.map(d => (
          <section key={d.rubrik}>
            <h2 style={{ fontSize: 15, margin: '0 0 6px' }}>{d.rubrik}</h2>
            <p style={{ fontSize: 13, color: 'var(--txt2)', margin: '0 0 8px' }}>{d.rad}</p>
            {d.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={d.url} alt={d.rubrik} style={{ maxWidth: '100%', maxHeight: 320, borderRadius: 12, display: 'block' }} />
            )}
          </section>
        ))}
      </div>
    </main>
  )
}
