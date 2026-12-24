'use client'
import { useState } from 'react'
import { lasProfilbild } from '@/lib/sparaProfilbild'

/**
 * Provfiler för profilbilden (2026-12-24), så att "Byt profilbild" går att prova utan egen
 * bild. Filen läggs i arkets riktiga filfält, och raden under säger om platsdatan är kvar.
 */

// 64 × 64 punkter med påhittad platsdata (59° 19' N, 18° 4' O). 923 byte, alltså mindre
// än den omritade bilden: tidigare sparades en sådan fil i original.
const LITEN_MED_PLATS =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/4QCeRXhpZgAATU0AKgAAAAgAAgEPAAIAAAAJAAAAJoglAAQAAAABAAAAMAAAAABQcm92YmlsZAAAAAQAAQACAAAAAk4AAAAAAgAFAAAAAwAAAGYA'
  + 'AwACAAAAAkUAAAAABAAFAAAAAwAAAH4AAAAAAAAAOwAAAAEAAAATAAAAAQAAAAAAAAABAAAAEgAAAAEAAAAEAAAAAQAAAAAAAAAB/9sAQwANCQoLCggNCwoLDg4NDxMgFRMSEhMnHB4X'
  + 'IC4pMTAuKS0sMzpKPjM2RjcsLUBXQUZMTlJTUjI+WmFaUGBKUVJP/9sAQwEODg4TERMmFRUmTzUtNU9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09P'
  + 'T09P/8AAEQgAQABAAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEV'
  + 'UtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS'
  + '09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRC'
  + 'kaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLD'
  + 'xMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/aAAwDAQACEQMRAD8AwKKKK9E8wKKKKACiiigAooooAKKKKACiiigAooooAKKKKACitGivJ/tP+7+P/APY/sj+/wDh/wAE'
  + 'zqK0aKP7T/u/j/wA/sj+/wDh/wAEzqK0aKP7T/u/j/wA/sj+/wDh/wAEzqK0aKP7T/u/j/wA/sj+/wDh/wAEKKKK8o9kKKKKACiiigAooooA/9k='

const harPlats = (b: Uint8Array) => {
  const s = Array.from(b, c => String.fromCharCode(c)).join('')
  return s.includes('Exif') || s.includes('GPS')
}
const fran64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))

async function ritad(bredd: number, hojd: number, typ: string, genomskinlig = false): Promise<Blob> {
  const c = document.createElement('canvas'); c.width = bredd; c.height = hojd
  const x = c.getContext('2d')!
  if (!genomskinlig) { x.fillStyle = '#1e5c82'; x.fillRect(0, 0, bredd, hojd) }
  x.fillStyle = '#b4531a'; x.beginPath(); x.arc(bredd / 2, hojd / 2, bredd / 3, 0, 7); x.fill()
  return new Promise((klar, fel) => c.toBlob(b => (b ? klar(b) : fel(new Error('ingen bild'))), typ, 0.9))
}

const PROV: { namn: string; fil: () => Promise<File> }[] = [
  { namn: 'Liten bild med platsdata', fil: async () => new File([fran64(LITEN_MED_PLATS)], 'liten.jpg', { type: 'image/jpeg' }) },
  { namn: 'Mycket stor bild (48 megapixel)', fil: async () => new File([await ritad(6048, 8064, 'image/jpeg')], 'stor.jpg', { type: 'image/jpeg' }) },
  { namn: 'Genomskinlig bild', fil: async () => new File([await ritad(400, 400, 'image/png', true)], 'figur.png', { type: 'image/png' }) },
  { namn: 'Fil som inte går att läsa', fil: async () => new File(['ftypheic'], 'IMG_0042.HEIC', { type: 'image/heic' }) },
]

export default function ProvBilder() {
  const [svar, setSvar] = useState('')
  const [dold, setDold] = useState(false)
  const prova = async (p: (typeof PROV)[number]) => {
    setSvar('Läser…')
    const fil = await p.fil()
    const falt = document.querySelector<HTMLInputElement>('[role=dialog] input[type=file]')
    if (!falt) { setSvar('Öppna Redigera profil först.'); return }
    const dt = new DataTransfer(); dt.items.add(fil)
    falt.files = dt.files
    falt.dispatchEvent(new Event('change', { bubbles: true }))
    const fore = harPlats(new Uint8Array(await fil.arrayBuffer()))
    try {
      const klar = await lasProfilbild(fil)
      const efter = harPlats(new Uint8Array(await klar.arrayBuffer()))
      setSvar(`${p.namn}: ${fil.size} byte blev ${klar.size} byte. Platsdata före: ${fore ? 'ja' : 'nej'}, efter: ${efter ? 'ja' : 'nej'}.`)
    } catch {
      setSvar(`${p.namn}: stoppades, inget laddas upp.`)
    }
  }
  if (dold) return null
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000, padding: '8px 12px', background: 'var(--white)', borderBottom: '1px solid rgba(10,123,140,0.2)', fontSize: 12, color: 'var(--txt2)' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {PROV.map(p => (
          <button key={p.namn} onClick={() => prova(p)} style={{ padding: '6px 10px', borderRadius: 12, border: '1.5px solid rgba(10,123,140,0.2)', background: 'var(--white)', fontSize: 12, fontWeight: 700, color: 'var(--sea)' }}>{p.namn}</button>
        ))}
        <button onClick={() => setDold(true)} style={{ padding: '6px 10px', border: 'none', background: 'none', fontSize: 12, color: 'var(--txt2)' }}>Dölj</button>
      </div>
      <p role="status" style={{ margin: '6px 0 0' }}>{svar || 'Provfiler. Inget sparas här.'}</p>
    </div>
  )
}
