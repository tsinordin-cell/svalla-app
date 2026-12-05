'use client'
import { useEffect, useState } from 'react'

/**
 * Ruta för den som driver stället (Toms beslut D, 2026-12-05).
 *
 * Vi mejlar verksamheter och länkar till deras profil. Länken i mejlet har
 * ?fran=mejl. Då visas den här rutan överst: vad profilen redan har, vad som
 * saknas, och en väg att skicka det. Andra besökare ser den aldrig.
 *
 * Parametern läses i webbläsaren, inte på servern, så att platssidan kan
 * fortsätta serveras färdigbyggd från cachen (revalidate i page.tsx).
 */
export default function PlaceAgarRuta({ namn, punkter }: {
  namn: string
  punkter: { text: string; klar: boolean }[]
}) {
  const [visa, setVisa] = useState(false)
  useEffect(() => {
    try {
      setVisa(new URLSearchParams(window.location.search).get('fran') === 'mejl')
    } catch { /* ingen ruta */ }
  }, [])
  if (!visa) return null

  const klara = punkter.filter(p => p.klar).length
  const saknas = punkter.filter(p => !p.klar).map(p => p.text.toLowerCase())
  const amne = `Profilen för ${namn} på Svalla`
  const text = [
    'Hej!',
    '',
    `Här är det som ska med på profilen för ${namn}:`,
    '',
    ...(saknas.length > 0 ? saknas.map(s => `${s.charAt(0).toUpperCase()}${s.slice(1)}: `) : ['Det här ska ändras: ']),
    '',
    'Bilder går bra att bifoga. Vi anger er som fotograf.',
  ].join('\n')
  const mejl = `mailto:info@svalla.se?subject=${encodeURIComponent(amne)}&body=${encodeURIComponent(text)}`

  return (
    <section className="agar-ruta" aria-labelledby="agar-ruta-rubrik">
      <div className="agar-ruta-topp">
        <span className="agar-ruta-etikett">Till er som driver stället</span>
        <span className="agar-ruta-not">Syns bara via länken i vårt mejl</span>
      </div>
      <h2 id="agar-ruta-rubrik" className="agar-ruta-rubrik">Så här ser båtfolket {namn}</h2>
      <p className="agar-ruta-text">Profilen är gratis. Med era egna bilder och några rader blir den mycket bättre.</p>
      <div className="agar-ruta-matare" role="progressbar" aria-valuemin={0} aria-valuemax={punkter.length} aria-valuenow={klara} aria-label={`${klara} av ${punkter.length} klart`}>
        <span style={{ width: `${Math.round((klara / punkter.length) * 100)}%` }} />
      </div>
      <div className="agar-ruta-antal">{klara} av {punkter.length} klart</div>
      <ul className="agar-ruta-lista">
        {punkter.map(p => (
          <li key={p.text}>
            <span className={p.klar ? 'agar-bock klar' : 'agar-bock'} aria-hidden="true">
              {p.klar && (
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              )}
            </span>
            <span>{p.text}<span className="sr-only">{p.klar ? ', finns' : ', saknas'}</span></span>
          </li>
        ))}
      </ul>
      <a className="agar-ruta-knapp" href={mejl}>Komplettera profilen</a>
      <p className="agar-ruta-fot">Eller svara på mejlet ni fick, med bilder och det som ska ändras.</p>
    </section>
  )
}
