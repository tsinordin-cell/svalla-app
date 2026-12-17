'use client'
import { useEffect, useRef, useState } from 'react'

// env(safe-area-inset-top) och env(safe-area-inset-top, 0px) i all form.
const ENV = /env\(\s*safe-area-inset-top\s*(?:,[^()]*)?\)/g

type Grupp = CSSRule & { cssRules: CSSRuleList; conditionText?: string; name?: string }

/** Byter env(safe-area-inset-top) mot inset px i sidans CSS och style-attribut. */
function lappa(d: Document, inset: number) {
  const ut: string[] = []
  // Reglerna kommer från ramens fönster: instanceof mot den här sidans klasser fungerar inte,
  // så typen läses från konstruktorns namn.
  const gaIgenom = (regler: CSSRuleList, fore: string, efter: string) => {
    for (const r of Array.from(regler)) {
      const g = r as Grupp
      const typ = r.constructor?.name ?? ''
      if (typ === 'CSSMediaRule' || typ === 'CSSSupportsRule' || typ === 'CSSLayerBlockRule') {
        const oppna = typ === 'CSSMediaRule' ? `@media ${g.conditionText}{` : typ === 'CSSSupportsRule' ? `@supports ${g.conditionText}{` : `@layer ${g.name ?? ''}{`
        gaIgenom(g.cssRules, fore + oppna, '}' + efter)
      } else if (typ === 'CSSStyleRule' && r.cssText.includes('safe-area-inset-top')) {
        ut.push(fore + r.cssText.replace(ENV, `${inset}px`) + efter)
      }
    }
  }
  for (const s of Array.from(d.styleSheets)) {
    if ((s.ownerNode as Element | null)?.id === 'hemskarm-lapp') continue
    try { gaIgenom(s.cssRules, '', '') } catch { /* annat ursprung */ }
  }
  let st = d.getElementById('hemskarm-lapp') as HTMLStyleElement | null
  if (!st) { st = d.createElement('style'); st.id = 'hemskarm-lapp' }
  const text = ut.join('\n')
  if (st.textContent !== text) st.textContent = text
  if (d.head.lastElementChild !== st) d.head.appendChild(st)
  d.querySelectorAll<HTMLElement>('[style*="safe-area-inset-top"]').forEach(el => {
    const v = el.getAttribute('style') ?? ''
    const n = v.replace(ENV, `${inset}px`)
    if (n !== v) el.setAttribute('style', n)
  })
}

function Ram({ sida, ned, upp, inset, w, h }: { sida: string; ned: number; upp: number; inset: number; w: number; h: number }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [klar, setKlar] = useState(false)
  useEffect(() => {
    const f = ref.current
    if (!f) return
    let obs: MutationObserver | null = null
    let ram = 0
    const start = () => {
      const d = f.contentDocument
      if (!d) return
      const kor = () => { ram = 0; try { lappa(d, inset) } catch { /* sidan byts */ } }
      kor()
      obs?.disconnect()
      obs = new MutationObserver(() => { if (!ram) ram = requestAnimationFrame(kor) })
      obs.observe(d, { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] })
      window.setTimeout(() => {
        if (ned) {
          let steg = 0
          const t = window.setInterval(() => {
            steg++
            f.contentWindow?.scrollBy(0, ned / 10)
            if (steg >= 10) {
              window.clearInterval(t)
              if (upp) window.setTimeout(() => f.contentWindow?.scrollBy(0, -upp), 500)
              window.setTimeout(() => setKlar(true), upp ? 1500 : 900)
            }
          }, 40)
        } else setKlar(true)
      }, 1800)
    }
    f.addEventListener('load', start)
    return () => { f.removeEventListener('load', start); obs?.disconnect(); if (ram) cancelAnimationFrame(ram) }
  }, [ned, upp, inset])
  return (
    <figure style={{ margin: 0 }}>
      <figcaption style={{ fontSize: 13, fontWeight: 700, margin: '0 0 6px', color: '#fff' }}>
        {sida}{ned ? `, skrollat ${ned} px${upp ? ` och ${upp} px upp` : ''}` : ', överst'}{klar ? '' : ' …'}
      </figcaption>
      <div data-telefon style={{ position: 'relative', width: w, height: h, borderRadius: 22, overflow: 'hidden', background: '#000' }}>
        <iframe ref={ref} title={sida} src={sida} style={{ width: w, height: h, border: 0, display: 'block' }} />
        <Statusrad inset={inset} w={w} />
      </div>
    </figure>
  )
}

/** Telefonens klocka, ö och ikoner, vita som med black-translucent. Ritade, inte en bild. */
function Statusrad({ inset, w }: { inset: number; w: number }) {
  if (!inset) return null
  return (
    <div aria-hidden style={{ position: 'absolute', top: 0, left: 0, width: w, height: inset, pointerEvents: 'none', color: '#fff', fontFamily: '-apple-system, system-ui, sans-serif' }}>
      <span style={{ position: 'absolute', left: 0, width: w / 2 - 63, top: 15, textAlign: 'center', fontSize: 17, fontWeight: 600, letterSpacing: -0.3 }}>9:41</span>
      <span style={{ position: 'absolute', left: w / 2 - 63, top: 11, width: 126, height: 37, borderRadius: 20, background: '#000' }} />
      <svg width="78" height="13" viewBox="0 0 78 13" style={{ position: 'absolute', right: 24, top: 19 }} fill="#fff">
        <rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="6" width="3" height="6" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" />
        <path d="M30 4.2a9 9 0 0 1 12 0l-1.3 1.4a7 7 0 0 0-9.4 0zM32.6 7a5.2 5.2 0 0 1 6.8 0L38 8.4a3.2 3.2 0 0 0-4 0zM36 12l-1.8-1.9a2.6 2.6 0 0 1 3.6 0z" />
        <rect x="50" y="0.5" width="24" height="11.5" rx="3.5" fill="none" stroke="#fff" strokeOpacity=".4" />
        <rect x="52" y="2.5" width="18" height="7.5" rx="2" /><rect x="75.5" y="4" width="1.6" height="4.5" rx=".8" fillOpacity=".4" />
      </svg>
    </div>
  )
}

export default function Hemskarm({ sidor, ned, upp, morkt, inset, w, h }: { sidor: string[]; ned: number; upp: number; morkt: boolean; inset: number; w: number; h: number }) {
  const [tema, setTema] = useState(false)
  // Ramarna delar localStorage med den här sidan: temat sätts innan de laddas.
  useEffect(() => {
    try { localStorage.setItem('svalla-theme', morkt ? 'dark' : 'auto') } catch { /* privat läge */ }
    setTema(true)
  }, [morkt])
  return (
    <div style={{ background: '#2a2d31', minHeight: '100vh', padding: 16, boxSizing: 'border-box', fontFamily: 'system-ui, sans-serif' }}>
      <p style={{ color: '#cfd5da', fontSize: 12, margin: '0 0 12px' }}>
        Hemskärmsappen simulerad: env(safe-area-inset-top) = {inset} px{morkt ? ', mörkt läge' : ''}. Klockan och ön är ritade.
      </p>
      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        {tema && sidor.map(s => <Ram key={s} sida={s} ned={ned} upp={upp} inset={inset} w={w} h={h} />)}
      </div>
    </div>
  )
}
