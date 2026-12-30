'use client'

/** En egen kod per plats, så att vi ser var folk faktiskt skannar. */
import { useEffect, useState } from 'react'
import Kod from './Kod'

const PLATSER = [
  ['biljett', 'Biljetten', 'Skannas innan man går ombord. Då är rösterna sparade när båten lägger ut.'],
  ['stol', 'Ryggstödet', 'Finns framför näsan hela resan.'],
  ['landgang', 'Landgången', 'Syns när man står i kö.'],
  ['tavla', 'Anslagstavlan', 'För den som missade koden på båten.'],
] as const

export default function Koder() {
  const [bas, setBas] = useState('')
  useEffect(() => setBas(window.location.origin), [])
  return (
    <ul className="ob-koder">
      {PLATSER.map(([id, namn, text]) => (
        <li key={id}>{bas ? <Kod text={`${bas}/ombord?q=${id}`} etikett={`Kod för ${namn.toLowerCase()}`} /> : <span className="ob-kod" />}<strong>{namn}</strong>{text}</li>
      ))}
    </ul>
  )
}
