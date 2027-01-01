'use client'

/**
 * Resekortet efter turen (Max 2026-12-30): Thorkel, sträckan, datumet, platserna och om man löste gåtan.
 * Bilden ritas i telefonen. Inget namn, ingen position och inget sparas hos oss.
 */
import { useEffect, useRef } from 'react'
import Icon from '@/components/Icon'
import { trackEvent } from '@/lib/analytics'
import { THORKEL } from '@/lib/thorkel/persona'
import type { Sprak } from './data'
import { plats } from './linje'
import { fragaFor } from './fragor'
import type { Linje } from './linjetyp'

const T = {
  sv: { titel: 'Ditt resekort', forbi: 'Vi åkte förbi', prov: 'Provtur', lost: 'Löste gåtan', spara: 'Spara eller dela kortet', sparas: 'Bilden finns bara i din telefon.', datum: 'sv-SE', med: 'Med Thorkel ombord', utmana: 'Vet du svaret? Skicka gåtan till någon.' },
  en: { titel: 'Your travel card', forbi: 'We passed', prov: 'Demo trip', lost: 'Solved the riddle', spara: 'Save or share the card', sparas: 'The picture is only on your phone.', datum: 'en-GB', med: 'With Thorkel on board', utmana: 'Do you know the answer? Send the riddle to a friend.' },
  de: { titel: 'Deine Reisekarte', forbi: 'Wir fuhren vorbei an', prov: 'Probefahrt', lost: 'Rätsel gelöst', spara: 'Karte speichern oder teilen', sparas: 'Das Bild ist nur in deinem Telefon.', datum: 'de-DE', med: 'Mit Thorkel an Bord', utmana: 'Weißt du die Antwort? Schick das Rätsel weiter.' },
} as const

const B = 1080, H = 1350, KANT = 84

type Kort = { linje: Linje; sprak: Sprak; fran: string; till: string; kmFran: number; kmTill: number; oar: string[]; lost: boolean; prov: boolean }

function rita(c: HTMLCanvasElement, k: Kort, thorkel: HTMLImageElement | null) {
  const g = c.getContext('2d')
  if (!g) return
  const t = T[k.sprak], stil = getComputedStyle(c)
  // Sajtens egna färger, så att kortet följer ljust och mörkt läge.
  const v = (namn: string) => stil.getPropertyValue(namn).trim()
  const FARG = { bak: v('--white'), text: v('--txt'), dov: v('--txt2'), vatten: v('--ob-vatten'), linje: v('--white'), far: v('--acc') }
  const rubrik = getComputedStyle(document.querySelector('.ob h1') ?? c).fontFamily, brod = stil.fontFamily
  const text = (s: string, x: number, y: number, font: string, farg: string) => { g.font = font; g.fillStyle = farg; g.fillText(s, x, y) }
  g.fillStyle = FARG.bak
  g.fillRect(0, 0, B, H)
  if (thorkel) {
    g.save(); g.beginPath(); g.arc(KANT + 95, 180, 95, 0, 7); g.clip(); g.drawImage(thorkel, KANT, 85, 190, 190); g.restore()
  }
  text(t.med, KANT + 224, 158, `600 36px ${brod}`, FARG.dov)
  text(new Date().toLocaleDateString(t.datum, { day: 'numeric', month: 'long', year: 'numeric' }) + (k.prov ? `, ${k.sprak === 'de' ? t.prov : t.prov.toLowerCase()}` : ''), KANT + 224, 212, `700 40px ${brod}`, FARG.text)
  const rad = `${k.fran} → ${k.till}`
  let px = 84
  do { g.font = `700 ${px}px ${rubrik}`; px -= 2 } while (g.measureText(rad).width > B - 2 * KANT && px > 40)
  g.fillStyle = FARG.text
  g.fillText(rad, KANT, 382)

  // Sträckan: hela linjen ljust, den man åkte i färg.
  const ruta = { x: KANT, y: 430, b: B - 2 * KANT, h: 430 }
  g.fillStyle = FARG.vatten
  g.beginPath(); g.roundRect(ruta.x, ruta.y, ruta.b, ruta.h, 36); g.fill()
  const L = k.linje, kx = Math.cos((L.lat0 * Math.PI) / 180)
  const xs = L.rutt.map(p => p[1] * kx), ys = L.rutt.map(p => -p[0])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const skala = Math.min((ruta.b - 140) / (x1 - x0), (ruta.h - 120) / (y1 - y0))
  const till = ([lat, lng]: [number, number]): [number, number] => [ruta.x + ruta.b / 2 + (lng * kx - (x0 + x1) / 2) * skala, ruta.y + ruta.h / 2 + (-lat - (y0 + y1) / 2) * skala]
  const [a, b] = [Math.min(k.kmFran, k.kmTill), Math.max(k.kmFran, k.kmTill)]
  g.lineJoin = g.lineCap = 'round'
  const dra = (fran: number, slut: number, farg: string, bredd: number) => {
    g.beginPath()
    for (let i = 0; i <= 160; i++) g.lineTo(...till(plats(fran + ((slut - fran) * i) / 160, L)))
    g.strokeStyle = farg; g.lineWidth = bredd; g.stroke()
  }
  dra(0, L.langdKm, FARG.linje, 16)
  if (b > a) dra(a, b, FARG.far, 10)
  for (const p of L.klipp) {
    if (p.km === undefined || p.km < a - 0.3 || p.km > b + 0.3) continue
    g.beginPath(); g.arc(...till(plats(p.km, L)), 11, 0, 7); g.fillStyle = FARG.bak; g.fill(); g.strokeStyle = FARG.far; g.lineWidth = 6; g.stroke()
  }

  let y = 940
  text(t.forbi, KANT, y, `700 34px ${brod}`, FARG.dov)
  g.font = `600 38px ${brod}`; g.fillStyle = FARG.text
  let r = ''
  k.oar.forEach((o, i) => {
    const del = o + (i < k.oar.length - 1 ? ', ' : '')
    if (g.measureText(r + del).width > B - 2 * KANT) { y += 52; g.fillText(r, KANT, y); r = '' }
    r += del
  })
  if (r) { y += 52; g.fillText(r, KANT, y) }
  if (k.lost) text(t.lost, KANT, 1270, `700 38px ${brod}`, FARG.far)
  g.textAlign = 'right'
  text('svalla.se', B - KANT, 1270, `700 34px ${brod}`, FARG.dov)
  g.textAlign = 'left'
}

export default function Resekort(k: Kort) {
  const duk = useRef<HTMLCanvasElement>(null), t = T[k.sprak]
  useEffect(() => {
    const bild = new Image()
    let borta = false
    const klar = (b: HTMLImageElement | null) => { void document.fonts.ready.then(() => { if (!borta && duk.current) rita(duk.current, k, b) }) }
    bild.onload = () => klar(bild)
    bild.onerror = () => klar(null)
    bild.src = THORKEL.avatar
    return () => { borta = true }
  // Kortet gäller resan som just tog slut. Det ritas om bara när språket byts.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k.sprak])
  const spara = () => duk.current?.toBlob(async b => {
    if (!b) return
    const fil = new File([b], 'thorkel-ombord.png', { type: 'image/png' })
    try {
      trackEvent('ombord_dela', { linje: k.linje.id, sprak: k.sprak })
      // Gåtan följer med, utan svaret. Den som får kortet ska vilja veta.
      const text = `${fragaFor(k.linje.id, k.sprak).fraga} ${window.location.origin}/ombord`, allt = { files: [fil], text }
      if (navigator.canShare?.(allt)) { await navigator.share(allt); return }
      if (navigator.canShare?.({ files: [fil] })) { await navigator.share({ files: [fil] }); return }
    } catch { return /* avbruten delning */ }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(b); a.download = fil.name; a.click()
    window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
  }, 'image/png')
  return (
    <section className="ob-resekort" aria-label={t.titel}>
      <h2>{t.titel}</h2>
      <p className="ob-under">{fragaFor(k.linje.id, k.sprak).fraga} {t.utmana}</p>
      <canvas ref={duk} width={B} height={H} role="img" aria-label={`${k.fran} → ${k.till}. ${t.forbi} ${k.oar.join(', ')}.${k.lost ? ` ${t.lost}.` : ''}`} />
      <button type="button" className="ob-start ob-start-ljus" onClick={spara}><Icon name="send" size={18} stroke={2.2} />{t.spara}</button>
      <p className="ob-under">{t.sparas}</p>
    </section>
  )
}
