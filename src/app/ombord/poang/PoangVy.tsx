'use client'

/** Poängen ligger efter # i adressen och läses bara i telefonen. Tavlan sparas här, så att man kan skanna en i taget. */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import type { Sprak } from '../data'
import { Tavla, SPORT_CSS, SPORT_T } from '../Fragesport'
import { laggTill, packaUpp, type Rad1, sparatSpel } from '../sport'
import { OB_CSS } from '../stil'

const T = {
  sv: { trasig: 'Koden gick inte att läsa. Be om en ny.', tillagd: 'är med på tavlan', egen: 'Dina egna poäng kommer med när du har svarat på frågorna.', mer: 'Skanna nästa kod med kameran, så fylls tavlan på.', hem: 'Till Thorkel ombord' },
  en: { trasig: 'The code could not be read. Ask for a new one.', tillagd: 'added to the board', egen: 'Your own points show up when you have answered the questions.', mer: 'Scan the next code with the camera and the board fills up.', hem: 'To Thorkel on board' },
  de: { trasig: 'Der Code war nicht lesbar. Bitte um einen neuen.', tillagd: 'auf der Tafel', egen: 'Deine eigenen Punkte kommen dazu, wenn du die Fragen beantwortet hast.', mer: 'Scanne den nächsten Code mit der Kamera, dann füllt sich die Tafel.', hem: 'Zu Thorkel an Bord' },
} as const

export default function PoangVy() {
  const [sprak, setSprak] = useState<Sprak>('sv')
  const [las, setLas] = useState<{ nya: Rad1[]; alla: Rad1[]; egen: boolean } | 'trasig' | null>(null)
  useEffect(() => {
    const s = navigator.language.slice(0, 2)
    setSprak(s === 'sv' ? 'sv' : s === 'de' ? 'de' : 'en')
    const visa = () => {
      const x = packaUpp(window.location.hash)
      setLas(x ? { nya: x.rader, alla: laggTill(x.tur, x.rader), egen: sparatSpel(x.tur) !== null } : 'trasig')
    }
    visa()
    window.addEventListener('hashchange', visa)
    return () => window.removeEventListener('hashchange', visa)
  }, [])
  const t = T[sprak]
  return (
    <div className="ob">
      <style>{OB_CSS + SPORT_CSS + CSS}</style>
      <main className="ob-poang">
        <h1>{SPORT_T[sprak].titel}</h1>
        {las === 'trasig' && <div className="ob-ruta" role="alert">{t.trasig}</div>}
        {las && las !== 'trasig' && (
          <>
            <p className="ob-under" role="status">{las.nya.map(r => r.namn).join(', ')} {t.tillagd}</p>
            <Tavla rader={las.alla} sprak={sprak} />
            <p className="ob-under">{t.mer}{!las.egen && ` ${t.egen}`}</p>
          </>
        )}
        <Link href="/ombord" prefetch={false} className="ob-start"><Icon name="ship" size={20} />{t.hem}</Link>
      </main>
    </div>
  )
}

const CSS = `
.ob-poang{max-width:480px;margin:0 auto;box-sizing:border-box;padding:calc(32px + env(safe-area-inset-top,0px)) 20px calc(var(--nav-h,64px) + 32px)}
.ob .ob-poang .ob-under{margin-top:12px}
`
