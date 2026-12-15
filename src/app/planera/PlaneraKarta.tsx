'use client'
/**
 * Kartan överst på /planera (2026-12-15, Tom valde förslag 1 "Kartan först":
 * "Kör 1: vill prova använda det").
 *
 * Som Apple Kartor och Komoot: en karta med dina sparade rutter och stoppen
 * längs dem, ett sökfält överst som leder till ruttplaneraren, och ett ark
 * nederst med dina rutter. Tryck på ett ruttkort eller en linje så zoomar
 * kartan till rutten och visar dess stopp; Öppna leder till ruttsidan.
 * Nålarna visar vad stoppet är (krog, bad, bastu ...), aldrig siffror.
 *
 * Samma kartmotor och baskarta som ruttsidan (Leaflet + laggTillBaskarta), som
 * också fungerar utan WebGL. Radera ligger kvar bakom tre prickar, som förut
 * i den gamla ruttlistan (Tom 2026-12-09).
 */
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import type { Map as LMap, LayerGroup, Polyline } from 'leaflet'
import { createClient } from '@/lib/supabase'
import { laggTillBaskarta } from '@/lib/baskarta'
import { pinHtml, PIN_META, PIN_SIZE, PIN_ANCHOR, type KartnalKategori } from '@/lib/kartnal'
import { estimateTravelTime, type BoatProfile } from '@/lib/routeTime'
import Icon from '@/components/Icon'
import type { PlannedRoute, KartStopp } from './ruttkort'
import { spridNalar } from './[id]/spridNalar'

const LINJE = '#1e5c82'
/** Utan vald rutt visas alla rutters stopp bara om de är högst så här många; annars blir kartan full. */
const MAX_NALAR_OVERSIKT = 40
/** Skärgården från Furusund till Utö, när det inte finns några rutter att visa. */
const SKARGARDEN: [[number, number], [number, number]] = [[58.98, 18.0], [59.78, 19.1]]

const INTRESSE_NAL: Record<string, KartnalKategori> = {
  krog: 'krog', bastu: 'bastu', bad: 'bad', brygga: 'brygga', natur: 'naturhamn', bensin: 'bensin',
}
const BATT_NAMN: Record<BoatProfile, string> = { segel: 'segelbåt', motor: 'motorbåt', kajak: 'kajak' }
const BATT_FART: Record<BoatProfile, string> = { segel: '5,5', motor: '18', kajak: '3,5' }

/** Safaris gesture-händelser: hela sidan ska inte zoomas när man nyper på kartan (som ruttsidan, Max 2026-12-13). */
function stoppaSidzoom(e: Event) {
  e.preventDefault()
}

export default function PlaneraKarta({ inloggad, initialRoutes, batt, vader, utloggad }: {
  inloggad: boolean
  initialRoutes: PlannedRoute[]
  batt: BoatProfile
  /** Vädret, serverrenderat (WeatherPillServer). */
  vader: ReactNode
  /** Innehållet i arket för den som inte är inloggad. */
  utloggad: ReactNode
}) {
  const [routes, setRoutes] = useState(initialRoutes)
  const [vald, setVald] = useState<string | null>(null)
  const [menyId, setMenyId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [klar, setKlar] = useState(false)
  const kartDiv = useRef<HTMLDivElement | null>(null)
  const karta = useRef<LMap | null>(null)
  const Lref = useRef<typeof import('leaflet') | null>(null)
  const ruttLager = useRef<LayerGroup | null>(null)
  const nalLager = useRef<LayerGroup | null>(null)
  const linjer = useRef(new Map<string, { kant: Polyline; linje: Polyline }>())
  const menyRef = useRef<HTMLDivElement | null>(null)
  const kortRad = useRef<HTMLDivElement | null>(null)
  /** Lägger nålar som krockar bredvid varandra, som på ruttsidan. Räknas om efter varje zoomning. */
  const spridRef = useRef<(() => void) | null>(null)

  // Kartan skapas en gång.
  useEffect(() => {
    let avbruten = false
    const behall = kartDiv.current
    ;(async () => {
      const L = (await import('leaflet')).default
      if (avbruten || !behall) return
      Lref.current = L
      const m = L.map(behall, {
        zoomControl: false, attributionControl: false,
        scrollWheelZoom: false, dragging: true,
      })
      karta.current = m
      for (const typ of ['gesturestart', 'gesturechange', 'gestureend']) {
        behall.addEventListener(typ, stoppaSidzoom, { passive: false })
      }
      laggTillBaskarta(L, m)
      ruttLager.current = L.layerGroup().addTo(m)
      nalLager.current = L.layerGroup().addTo(m)
      // Namnet över en nål ligger annars kvar på mobilen efter ett tryck (som ruttsidan).
      m.on('click zoomstart', () => {
        m.eachLayer(lager => { if (lager instanceof L.Marker) lager.closeTooltip() })
      })
      m.on('zoomend', () => spridRef.current?.())
      m.fitBounds(SKARGARDEN)
      setKlar(true)
    })()
    return () => {
      avbruten = true
      if (behall) for (const typ of ['gesturestart', 'gesturechange', 'gestureend']) behall.removeEventListener(typ, stoppaSidzoom)
      karta.current?.remove()
      karta.current = null
    }
  }, [])

  // Linjerna, start och mål för alla rutter. Ritas om när en rutt raderas.
  useEffect(() => {
    const L = Lref.current, m = karta.current, grupp = ruttLager.current
    if (!klar || !L || !m || !grupp) return
    grupp.clearLayers()
    linjer.current.clear()
    const prick = (farg: string, kant: string) => L.divIcon({
      className: '', iconSize: [16, 16], iconAnchor: [8, 8],
      html: `<div style="width:16px;height:16px;border-radius:50%;background:${farg};border:3px solid ${kant};box-shadow:0 1px 4px rgba(0,0,0,.35);box-sizing:border-box"></div>`,
    })
    for (const r of routes) {
      if (r.punkter) {
        const kant = L.polyline(r.punkter, { color: '#ffffff', weight: 9, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }).addTo(grupp)
        const linje = L.polyline(r.punkter, { color: LINJE, weight: 4.5, opacity: 1, lineCap: 'round', lineJoin: 'round' }).addTo(grupp)
        for (const l of [kant, linje]) l.on('click', () => setVald(r.id))
        linjer.current.set(r.id, { kant, linje })
      }
      L.marker(r.start, { icon: prick('#ffffff', LINJE), keyboard: false }).addTo(grupp)
        .bindTooltip(`Start · ${r.start_name}`, { direction: 'top', offset: [0, -8] })
      L.marker(r.slut, { icon: prick('#c96e2a', '#ffffff'), keyboard: false }).addTo(grupp)
        .bindTooltip(`Mål · ${r.end_name}`, { direction: 'top', offset: [0, -8] })
    }
  }, [klar, routes])

  // Vald rutt: tydlig linje, dess stopp som nålar och kartan zoomar dit. Utan vald
  // rutt syns alla rutter, och alla stopp när de inte är för många.
  useEffect(() => {
    const L = Lref.current, m = karta.current, grupp = nalLager.current
    if (!klar || !L || !m || !grupp) return
    for (const [id, { kant, linje }] of linjer.current) {
      const tonad = vald !== null && vald !== id
      linje.setStyle({ opacity: tonad ? 0.25 : 1 })
      kant.setStyle({ opacity: tonad ? 0.3 : 0.95 })
      if (!tonad) { kant.bringToFront(); linje.bringToFront() }
    }
    const visade = vald ? routes.filter(r => r.id === vald) : routes
    const allaStopp = visade.flatMap(r => r.stopp)
    const nalar = vald || allaStopp.length <= MAX_NALAR_OVERSIKT ? allaStopp : []
    grupp.clearLayers()
    const sedda = new Set<string>()
    const nalLista: { marker: import('leaflet').Marker; st: KartStopp; dx: number }[] = []
    const ikon = (st: KartStopp, dx: number) => L.divIcon({
      className: '', iconSize: PIN_SIZE, iconAnchor: PIN_ANCHOR,
      html: dx ? `<div style="transform:translateX(${dx}px)">${pinHtml(st.kat)}</div>` : pinHtml(st.kat),
    })
    for (const st of nalar) {
      if (sedda.has(st.id)) continue
      sedda.add(st.id)
      const marker = L.marker([st.lat, st.lng], { keyboard: false, icon: ikon(st, 0) })
        .addTo(grupp).bindTooltip(st.namn, { direction: 'top', offset: [0, -36] })
      nalLista.push({ marker, st, dx: 0 })
    }
    spridRef.current = () => {
      if (nalLista.length < 2) return
      const punkter = nalLista.map(n => m.latLngToContainerPoint(n.marker.getLatLng()))
      // Nålens höjd (40) i stället för bredden: två nålar snett ovanför varandra
      // vid Rindö överlappade med bredden som gräns (Tom 2026-12-15, förhandsvisningen).
      spridNalar(punkter, PIN_SIZE[1] + 4).forEach((dx, i) => {
        const n = nalLista[i]!
        if (dx === n.dx) return
        n.dx = dx
        n.marker.setIcon(ikon(n.st, dx))
        const tips = n.marker.getTooltip()
        if (tips) tips.options.offset = [dx, -36]
      })
    }
    const pts = visade.flatMap(r => [...(r.punkter ?? []), r.start, r.slut, ...r.stopp.map(st => [st.lat, st.lng] as [number, number])])
    if (pts.length >= 2) {
      m.fitBounds(pts, { paddingTopLeft: [28, 150], paddingBottomRight: [28, 56], maxZoom: 13, animate: vald !== null })
    } else {
      m.fitBounds(SKARGARDEN)
    }
    spridRef.current()
  }, [klar, vald, routes])

  // Valt kort rullas fram i arket när rutten väljs på kartan.
  useEffect(() => {
    if (!vald || !kortRad.current) return
    kortRad.current.querySelector<HTMLElement>(`[data-rutt="${vald}"]`)?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
  }, [vald])

  // Menyn stängs vid tryck utanför och med Esc (som förut).
  useEffect(() => {
    if (!menyId) return
    const stang = (e: Event) => {
      if (menyRef.current && e.target instanceof Node && menyRef.current.contains(e.target)) return
      setMenyId(null)
    }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenyId(null) }
    document.addEventListener('pointerdown', stang)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', stang)
      document.removeEventListener('keydown', esc)
    }
  }, [menyId])

  async function radera(routeId: string, label: string) {
    setMenyId(null)
    if (deletingId) return
    if (!confirm(`Radera rutten "${label}"?`)) return
    setDeletingId(routeId)
    const supabase = createClient()
    const { error } = await supabase.from('planned_routes').delete().eq('id', routeId)
    setDeletingId(null)
    if (error) {
      alert('Kunde inte radera rutten. Försök igen.')
      return
    }
    setRoutes(prev => prev.filter(r => r.id !== routeId))
    setVald(v => (v === routeId ? null : v))
  }

  const ensam = routes.length === 1

  return (
    <>
      <div style={{ position: 'relative', height: 'min(56vh, 480px)', minHeight: 360, background: '#aad3df', isolation: 'isolate' }}>
        <div ref={kartDiv} style={{ position: 'absolute', inset: 0, zIndex: 0 }}
          role="region" aria-label={routes.length ? 'Karta över dina rutter' : 'Karta över skärgården'} />

        <div style={{ position: 'absolute', top: 12, left: 0, right: 0, zIndex: 1000, padding: '0 12px', pointerEvents: 'none' }}>
          <div className="planera-innehall" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
            {/* Sökfältet: hela rutan leder till ruttplaneraren. */}
            <Link href="/planera/ny" className="planera-yta" style={{
              pointerEvents: 'auto', alignSelf: 'stretch',
              display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
              background: 'var(--white)', borderRadius: 16,
              boxShadow: '0 6px 24px rgba(10,30,50,0.18), 0 1px 2px rgba(10,30,50,0.10)',
              textDecoration: 'none', color: 'var(--txt)',
            }}>
              <span style={{ width: 36, height: 36, borderRadius: 11, background: 'var(--sea)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon name="search" size={18} stroke={2.2} />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 16, fontWeight: 700 }}>Vart vill du åka?</span>
                <span className="planera-sekundar" style={{ display: 'block', fontSize: 12.5, color: 'var(--txt3)', marginTop: 1 }}>Välj start och mål, så hittar vi stoppen</span>
              </span>
              <span style={{ color: 'var(--txt3)', display: 'flex' }}><Icon name="chevronRight" size={18} stroke={2.2} /></span>
            </Link>
            {vader && (
              <div style={{ pointerEvents: 'auto', maxWidth: '100%', boxShadow: '0 2px 10px rgba(10,30,50,0.12)', borderRadius: 20 }}>
                {vader}
              </div>
            )}
          </div>
        </div>

        <span style={{
          position: 'absolute', right: 8, bottom: 34, zIndex: 1000, fontSize: 9.5,
          color: 'rgba(20,40,60,0.65)', background: 'rgba(255,255,255,0.65)', padding: '1px 5px', borderRadius: 4,
        }}>© OpenStreetMap · OpenMapTiles · OpenFreeMap</span>
      </div>

      {/* Arket över kartans nederkant, som i Apple Kartor. */}
      <div style={{
        position: 'relative', zIndex: 2, marginTop: -26,
        background: 'var(--bg)', borderRadius: '24px 24px 0 0',
        boxShadow: '0 -8px 24px rgba(10,30,50,0.10)', paddingTop: 8,
      }}>
        <div aria-hidden style={{ width: 38, height: 5, borderRadius: 3, background: 'rgba(10,37,64,0.18)', margin: '0 auto 12px' }} />

        {!inloggad && <div className="planera-innehall" style={{ padding: '0 16px' }}>{utloggad}</div>}

        {inloggad && (
          <div className="planera-innehall">
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '0 16px', marginBottom: 10 }}>
              <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: 'var(--txt)' }}>
                Mina rutter{routes.length > 1 && <span style={{ color: 'var(--txt3)', fontWeight: 600 }}> {routes.length}</span>}
              </h1>
              {vald && !ensam && (
                <button type="button" onClick={() => setVald(null)} style={{ border: 0, background: 'none', color: 'var(--sea)', fontWeight: 700, fontSize: 14, cursor: 'pointer', padding: '4px 0' }}>
                  Visa alla
                </button>
              )}
            </div>

            {routes.length === 0 ? (
              <div style={{ padding: '0 16px' }}>
                <div className="planera-yta" style={{
                  background: 'var(--white)', borderRadius: 18, padding: '18px 16px',
                  boxShadow: '0 2px 12px rgba(10,30,50,0.06)', display: 'flex', gap: 14, alignItems: 'center',
                }}>
                  <span className="planera-ikon" style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(10,123,140,0.08)', color: 'var(--sea)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon name="map" size={22} stroke={1.8} />
                  </span>
                  <span>
                    <span style={{ display: 'block', fontSize: 15, fontWeight: 700, color: 'var(--txt)', marginBottom: 2 }}>Inga rutter ännu</span>
                    <span className="planera-sekundar" style={{ display: 'block', fontSize: 13, color: 'var(--txt3)', lineHeight: 1.45 }}>
                      Tryck på Vart vill du åka? ovan för att se vilka stopp som passar din första skärgårdsrutt.
                    </span>
                  </span>
                </div>
              </div>
            ) : (
              <div ref={kortRad} className="filter-scroll planera-kortrad" style={{
                display: 'flex', gap: 10, overflowX: ensam ? 'visible' : 'auto',
                padding: '2px 16px 14px', scrollSnapType: 'x mandatory', scrollPaddingInline: 16,
              }}>
                {routes.map(r => (
                  <RuttKort
                    key={r.id}
                    rutt={r}
                    batt={batt}
                    ensam={ensam}
                    aktiv={vald === r.id}
                    raderas={deletingId === r.id}
                    menyOppen={menyId === r.id}
                    menyRef={menyId === r.id ? menyRef : undefined}
                    onValj={() => setVald(v => (v === r.id && !ensam ? null : r.id))}
                    onMeny={() => setMenyId(id => (id === r.id ? null : r.id))}
                    onRadera={() => radera(r.id, `${r.start_name} → ${r.end_name}`)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}

function RuttKort({ rutt, batt, ensam, aktiv, raderas, menyOppen, menyRef, onValj, onMeny, onRadera }: {
  rutt: PlannedRoute
  batt: BoatProfile
  ensam: boolean
  aktiv: boolean
  raderas: boolean
  menyOppen: boolean
  menyRef?: React.Ref<HTMLDivElement>
  onValj: () => void
  onMeny: () => void
  onRadera: () => void
}) {
  const label = `${rutt.start_name} → ${rutt.end_name}`
  return (
    <div data-rutt={rutt.id} className="planera-yta planera-ruttkort" style={{
      flex: ensam ? '1 1 100%' : '0 0 82%', maxWidth: ensam ? undefined : 320, scrollSnapAlign: 'start',
      background: 'var(--white)', borderRadius: 18,
      border: aktiv ? '2px solid var(--sea)' : '2px solid transparent',
      boxShadow: '0 2px 12px rgba(10,30,50,0.07)',
      opacity: raderas ? 0.4 : 1, pointerEvents: raderas ? 'none' : 'auto',
      display: 'flex', flexDirection: 'column',
    }}>
      {/* Trycket på kortet visar rutten på kartan. */}
      <button type="button" onClick={onValj} aria-pressed={aktiv} aria-label={`Visa ${label} på kartan`} style={{
        display: 'block', width: '100%', textAlign: 'left', cursor: 'pointer',
        background: 'none', border: 0, padding: '14px 16px 10px', font: 'inherit', color: 'inherit', flex: 1,
      }}>
        <span style={{ display: 'block', fontSize: 15, fontWeight: 700, color: 'var(--txt)', marginBottom: 6, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {label}
        </span>
        {/* Restid för båttypen i profilen, samma tal som ruttsidan. Bara när vägen är känd. */}
        {rutt.langdKm !== null && <Restid km={rutt.langdKm} batt={batt} />}
        <span style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', rowGap: 4 }}>
          {rutt.hittat.map(k => {
            const nal = INTRESSE_NAL[k]
            return (
              <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: 'var(--txt2)' }}>
                {nal && <NalBricka kat={nal} />}{k.charAt(0).toUpperCase() + k.slice(1)}
              </span>
            )
          })}
          {rutt.langsVagen > 0 && (
            <span className="planera-sekundar" style={{ fontSize: 12, color: 'var(--txt3)' }}>{rutt.langsVagen} längs vägen</span>
          )}
        </span>
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 10px 12px 16px' }}>
        <Link href={`/planera/${rutt.id}`} style={{
          display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 20,
          background: 'var(--sea)', color: '#fff', fontSize: 13.5, fontWeight: 700, textDecoration: 'none',
        }}>
          Öppna rutten <Icon name="chevronRight" size={14} stroke={2.6} />
        </Link>
        <div ref={menyRef} style={{ position: 'relative', marginLeft: 'auto' }}>
          <button type="button" onClick={onMeny} aria-label={`Fler val för ${label}`} aria-haspopup="menu" aria-expanded={menyOppen} disabled={raderas} style={{
            width: 36, height: 36, borderRadius: 10, border: 'none', cursor: 'pointer',
            background: menyOppen ? 'rgba(10,123,140,0.08)' : 'transparent', color: 'var(--txt3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden style={{ width: 18, height: 18 }}>
              <circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" />
            </svg>
          </button>
          {menyOppen && (
            <div role="menu" className="planera-yta" style={{
              position: 'absolute', bottom: 'calc(100% + 4px)', right: 0, zIndex: 20,
              minWidth: 160, padding: 6, borderRadius: 12, background: 'var(--white)',
              border: '1px solid rgba(10,123,140,0.12)', boxShadow: '0 8px 24px rgba(0,45,60,0.16)',
            }}>
              <button type="button" role="menuitem" onClick={onRadera} style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 12px', borderRadius: 8, border: 'none', background: 'transparent', cursor: 'pointer',
                color: '#dc2626', fontSize: 14, fontWeight: 600, fontFamily: 'inherit', textAlign: 'left',
              }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ width: 16, height: 16 }}>
                  <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14zM10 11v6M14 11v6" />
                </svg>
                Radera rutt
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/** Stora siffror och små enheter, samma form som ruttsidan: "2 h 09 min", "39 min". */
function Restid({ km, batt }: { km: number; batt: BoatProfile }) {
  const t = estimateTravelTime(km, batt)
  const enhet = { fontSize: 12, fontWeight: 600, color: 'var(--txt3)', marginLeft: 2 } as const
  return (
    <span title={`Uppskattad restid för ${BATT_NAMN[batt]}, ${BATT_FART[batt]} knop`}
      style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 8, rowGap: 2, marginBottom: 8 }}>
      <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--txt)', letterSpacing: '-0.01em', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
        {t.hours > 0 && <>{t.hours}<span style={enhet}>h</span>{' '}</>}
        {t.hours > 0 ? String(t.minutes).padStart(2, '0') : t.minutes}<span style={enhet}>min</span>
      </span>
      <span className="planera-sekundar" style={{ fontSize: 12, color: 'var(--txt3)', whiteSpace: 'nowrap' }}>{km} km · {BATT_NAMN[batt]}</span>
    </span>
  )
}

/** Rund bricka i nålens färg med nålens vita ikon, som taggarna på ruttkorten förut. */
function NalBricka({ kat }: { kat: KartnalKategori }) {
  const { color, icon } = PIN_META[kat]
  return (
    <span aria-hidden="true" style={{
      width: 18, height: 18, borderRadius: '50%', background: color, flexShrink: 0,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.5}
        strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: icon }} />
    </span>
  )
}
