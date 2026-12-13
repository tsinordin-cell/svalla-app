'use client'
/**
 * Liten karta över platserna i Thorkels svar (svarsstil B, Toms val 2026-12-12).
 *
 * Visas bara när svaret har två eller fler platser med koordinater (Toms spärr,
 * visaKarta i src/lib/thorkel/platskort.ts). Samma kartstil och nålar som
 * Utforska: nålen visar vad platsen är, aldrig ett nummer. Kartan går inte att
 * dra i, så att chatten skrollar som vanligt med ett finger; en tryckt nål visar
 * platsens kort.
 */
import { useEffect, useRef, useState } from 'react'
import 'maplibre-gl/dist/maplibre-gl.css'
import { pinHtml } from '@/lib/kartnal'
import { aktuellKartstil, foljTema } from '@/app/upptack/maplibre'
import { bevakaKartfel, giltigtCentrum, webglFinns } from '@/lib/kartskydd'
import type { Platskort } from '@/lib/thorkel/platskort'

export default function ThorkelPlatsKarta({ kort, onValj }: { kort: Platskort[]; onValj?: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [fel, setFel] = useState(false)
  const medPlats = kort.filter(k => k.lat != null && k.lng != null && giltigtCentrum(k.lng, k.lat))
  const nyckel = medPlats.map(k => k.id).join(',')

  useEffect(() => {
    if (medPlats.length < 2) return
    if (!webglFinns()) { setFel(true); return }
    let avbruten = false
    let map: import('maplibre-gl').Map | null = null
    ;(async () => {
      try {
        const maplibregl = (await import('maplibre-gl')).default
        if (avbruten || !ref.current) return
        const lngs = medPlats.map(k => k.lng!), lats = medPlats.map(k => k.lat!)
        map = new maplibregl.Map({
          container: ref.current,
          style: aktuellKartstil(),
          bounds: [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
          fitBoundsOptions: { padding: { top: 52, bottom: 24, left: 36, right: 36 }, maxZoom: 15 },
          interactive: false,
          attributionControl: false,
        })
        const skapad = map
        bevakaKartfel(skapad, () => {
          if (avbruten) return
          try { skapad.remove() } catch { /* redan borta */ }
          map = null
          setFel(true)
        })
        map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left')
        foljTema(map)
        for (const k of medPlats) {
          const el = document.createElement('button')
          el.type = 'button'
          el.setAttribute('aria-label', `Visa ${k.namn}`)
          el.style.cssText = 'background:none;border:0;padding:0;cursor:pointer;width:44px;height:48px;display:flex;align-items:flex-end;justify-content:center'
          el.innerHTML = pinHtml(k.kategori)
          el.addEventListener('click', () => onValj?.(k.id))
          new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, 1] }).setLngLat([k.lng!, k.lat!]).addTo(map)
        }
      } catch {
        try { map?.remove() } catch { /* redan borta */ }
        if (!avbruten) setFel(true)
      }
    })()
    return () => { avbruten = true; try { map?.remove() } catch { /* redan borta */ } }
    // nyckel räcker: kartan ritas om bara när platserna byts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nyckel])

  if (medPlats.length < 2 || fel) return null
  return (
    <div className="thorkel-karta" style={{ borderRadius: 16, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,30,45,0.10)', border: '1px solid rgba(10,123,140,0.10)' }}>
      <div ref={ref} role="group" aria-label={`Karta med ${medPlats.length} platser`} style={{ width: '100%', height: 190, background: '#aad3df' }} />
      <style>{`.thorkel-karta .maplibregl-ctrl-attrib{font-size:10px}`}</style>
    </div>
  )
}
