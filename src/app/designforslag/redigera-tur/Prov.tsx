'use client'
import { useEffect, useState } from 'react'
import RedigeraTurArk from '@/components/RedigeraTurArk'
import Gammal from './Gammal'

const LANG = 'Vi gick ut från Stavsnäs tidigt på morgonen och hade fin halvvind hela vägen ut till Sandhamn. Lunch på bryggan, sedan en sväng runt Korsö innan vi seglade hem i solnedgången. En av sommarens bästa dagar på sjön.'

export default function Prov({ idag, mork, privat, lang }: { idag: boolean; mork: boolean; privat: boolean; lang: boolean }) {
  const [location, setLocation] = useState('Test')
  const [caption, setCaption] = useState(lang ? LANG : 'Test')
  const [pinnar, setPinnar] = useState<number | null>(3)
  const [boatType, setBoatType] = useState('Segelbåt')
  const [isPrivate, setIsPrivate] = useState(privat)
  const [oppen, setOppen] = useState(true)

  // Mörkt läge bara för den här kontrollsidan (sparas inte): håll kvar data-theme om temat skriver över det.
  useEffect(() => {
    if (!mork) return
    const html = document.documentElement
    const satt = () => { if (html.getAttribute('data-theme') !== 'dark') html.setAttribute('data-theme', 'dark') }
    satt()
    const obs = new MutationObserver(satt)
    obs.observe(html, { attributes: true, attributeFilter: ['data-theme'] })
    return () => obs.disconnect()
  }, [mork])

  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      {/* Riktig tursida bakom rutan, som i appen */}
      <iframe title="Tursida" src="/tur/a34f3d14-4031-4187-bc78-03d0f10d84c2" style={{ width: '100%', height: '100%', border: 0 }} />
      {!oppen && (
        <button type="button" onClick={() => setOppen(true)} style={{ position: 'fixed', top: 80, left: '50%', transform: 'translateX(-50%)', zIndex: 5, padding: '10px 16px', borderRadius: 20 }}>
          Öppna rutan igen
        </button>
      )}
      {oppen && (idag
        ? <Gammal onClose={() => setOppen(false)} />
        : <RedigeraTurArk
            location={location} setLocation={setLocation}
            caption={caption} setCaption={setCaption}
            pinnar={pinnar} setPinnar={setPinnar}
            boatType={boatType} setBoatType={setBoatType}
            isPrivate={isPrivate} setIsPrivate={setIsPrivate}
            saving={false}
            onClose={() => setOppen(false)}
            onSave={() => setOppen(false)}
          />)}
    </div>
  )
}
