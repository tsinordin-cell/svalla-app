'use client'
/**
 * Före och efter för Glas på Utforska (2026-12-16), i testläget ?provkarta.
 * ?w=390&h=844 ramarnas storlek. ?sida=bada|fore|efter. ?lage=min|half|full
 * gardinens läge. ?tema=light|dark. ?nal=1 trycker på närmaste nål så att
 * platskortet (mobil) eller rutan (dator) visas. ?q= sökord.
 * Bara för skärmbilder i förhandsversioner.
 */
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'

function Ram({ src, w, h, nal, tema, rubrik }: { src: string; w: number; h: number; nal: boolean; tema: string; rubrik?: string }) {
  const ref = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    const ram = ref.current
    if (!ram) return
    let tid = 0
    const vidLaddning = () => {
      const doc = ram.contentDocument
      if (!doc) return
      doc.documentElement.setAttribute('data-theme', tema)
      if (!nal) return
      // Vänta in nålarna och tryck på den som ligger närmast kartans mitt.
      let forsok = 0
      const leta = () => {
        const nalar = Array.from(doc.querySelectorAll<HTMLElement>('.svalla-pin'))
        if (!nalar.length) { if (forsok++ < 40) tid = window.setTimeout(leta, 250); return }
        const karta = doc.querySelector('.upx-map')?.getBoundingClientRect()
        const mx = karta ? karta.left + karta.width / 2 : w / 2
        const my = karta ? karta.top + karta.height * 0.4 : h / 2
        let bast = nalar[0] as HTMLElement
        let bastD = Infinity
        for (const n of nalar) {
          const r = n.getBoundingClientRect()
          const d = Math.hypot(r.left + r.width / 2 - mx, r.top + r.height / 2 - my)
          if (r.width && d < bastD) { bast = n; bastD = d }
        }
        bast.click()
      }
      tid = window.setTimeout(leta, 1500)
    }
    ram.addEventListener('load', vidLaddning)
    return () => { ram.removeEventListener('load', vidLaddning); window.clearTimeout(tid) }
  }, [nal, tema, w, h])
  return (
    <figure style={{ margin: 0 }}>
      {rubrik && <figcaption style={{ font: '700 15px Inter, sans-serif', margin: '0 0 8px', color: '#10212c' }}>{rubrik}</figcaption>}
      <iframe ref={ref} src={src} width={w} height={h} style={{ border: 0, borderRadius: rubrik ? 28 : 0, boxShadow: rubrik ? '0 10px 40px rgba(0,0,0,0.18)' : 'none', display: 'block', background: '#fff' }} title={rubrik ?? 'Utforska'} />
    </figure>
  )
}

export default function Jamfor() {
  const sp = useSearchParams()
  const w = Number(sp.get('w') ?? 390)
  const h = Number(sp.get('h') ?? 844)
  const sida = sp.get('sida') ?? 'bada'
  const lage = sp.get('lage') ?? 'min'
  const tema = sp.get('tema') === 'dark' ? 'dark' : 'light'
  const nal = sp.get('nal') === '1'
  const q = sp.get('q')
  const [klar, setKlar] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem('upx-sheet2', lage)
      localStorage.setItem('upx-list-collapsed', '0')
      localStorage.setItem('svalla-theme', tema)
    } catch { /* privat läge */ }
    setKlar(true)
  }, [lage, tema])
  if (!klar) return null
  const extra = q ? `&q=${encodeURIComponent(q)}` : ''
  const fore = `/designforslag/utforska-fore?provkarta=1${extra}`
  const efter = `/upptack?provkarta=1${extra}`
  if (sida !== 'bada') {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#fff' }}>
        <Ram src={sida === 'fore' ? fore : efter} w={w} h={h} nal={nal} tema={tema} />
      </div>
    )
  }
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, overflow: 'auto', background: '#eef2f4', display: 'flex', gap: 40, justifyContent: 'center', alignItems: 'flex-start', padding: 24 }}>
      <Ram src={fore} w={w} h={h} nal={nal} tema={tema} rubrik="Före (svalla.se i dag)" />
      <Ram src={efter} w={w} h={h} nal={nal} tema={tema} rubrik="Efter (Glas)" />
    </div>
  )
}
