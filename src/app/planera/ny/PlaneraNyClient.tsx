'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { DEPARTURES, hamnMedId, sortRegions, requiresLock, isLandlocked, haversineKm, type Departure, type Interest } from '@/lib/planner-client'
import Icon, { type IconName } from '@/components/Icon'
import { track } from '@/lib/analytics-events'
import { sparaAnsprak } from '@/lib/ruttAnsprakKlient'

const INTERESTS: { value: Interest; label: string; iconName: IconName }[] = [
 { value: 'krog', label: 'Krog & mat',       iconName: 'utensils' },
 { value: 'bastu', label: 'Bastu',           iconName: 'sun' },
 { value: 'bad', label: 'Bad & klippor',     iconName: 'waves' },
 { value: 'brygga', label: 'Brygga & hamn',  iconName: 'anchor' },
 { value: 'natur', label: 'Natur & vandring', iconName: 'leaf' },
 { value: 'bensin', label: 'Bränslestopp',   iconName: 'fuel' },
]

type Step = 'start' | 'end' | 'interests' | 'saving'

export default function PlaneraNyClient() {
 const router = useRouter()
 const [step, setStep] = useState<Step>('start')
 const [startDep, setStartDep] = useState<Departure | null>(null)
 const [endDep, setEndDep] = useState<Departure | null>(null)
 const [interests, setInterests] = useState<Interest[]>([])
 const [error, setError] = useState<string | null>(null)

 // Från ösidans "Planera en rutt hit": ?till=<hamn-id> fyller i målet.
 // Från Planera (Från/Till på sidan och färdiga turer, 2026-12-15): ?fran=<hamn-id>
 // fyller i starten. Finns båda hoppar guiden direkt till intressena, finns bara
 // starten börjar den på målet. Hamnar utan sjöförbindelse tas inte emot, samma
 // regel som i listan.
 useEffect(() => {
 const p = new URLSearchParams(window.location.search)
 const franId = p.get('fran')
 const tillId = p.get('till')
 const fran = franId ? hamnMedId(franId) : null
 const till = tillId ? hamnMedId(tillId) : null
 const giltigFran = fran && !isLandlocked(fran) ? fran : null
 const giltigTill = till && !isLandlocked(till) && till.id !== giltigFran?.id ? till : null
 if (giltigTill) setEndDep(giltigTill)
 if (giltigFran) {
 setStartDep(giltigFran)
 setStep(giltigTill ? 'interests' : 'end')
 }
 }, [])

 const steps: Step[] = ['start', 'end', 'interests']
 const stepIdx = steps.indexOf(step === 'saving' ? 'interests' : step)
 const progress = ((stepIdx + 1) / steps.length) * 100

 function toggleInterest(v: Interest) {
 setInterests(prev =>
 prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v]
 )
 }

 async function handleCreate() {
 if (!startDep || !endDep || interests.length === 0) return
 setStep('saving')
 setError(null)

 // 15s timeout — annars hänger användaren obegränsat på "Planerar din rutt..."
 const controller = new AbortController()
 const timeoutId = setTimeout(() => controller.abort(), 15_000)

 track('route_planned', {
 distance_nm: Math.round(haversineKm(startDep.lat, startDep.lng, endDep.lat, endDep.lng) / 1.852),
 interests,
 })
 try {
 const res = await fetch('/api/planera/create', {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({
 startName: startDep.name,
 endName: endDep.name,
 startLat: startDep.lat,
 startLng: startDep.lng,
 endLat: endDep.lat,
 endLng: endDep.lng,
 interests,
 }),
 signal: controller.signal,
 })
 clearTimeout(timeoutId)

 if (!res.ok) {
 const text = await res.text().catch(() => '')
 console.error('[planera/ny] create failed:', res.status, text)
 setError(`Kunde inte spara rutten (${res.status}). ${text.slice(0, 100)}`)
 setStep('interests')
 return
 }

 const json = await res.json().catch(() => null) as { id?: string; ansprak?: string; error?: string } | null
 // Utloggad: nyckeln som krävs för att spara rutten i kontot efter inloggning.
 if (json?.id && json.ansprak) sparaAnsprak(json.id, json.ansprak)
 if (!json?.id) {
 console.error('[planera/ny] no id in response:', json)
 setError('Servern svarade utan rutt-id. Försök igen.')
 setStep('interests')
 return
 }
 track('route_saved', { route_id: json.id })
 router.push(`/planera/${json.id}`)
 } catch (e) {
 clearTimeout(timeoutId)
 const isTimeout = e instanceof Error && e.name === 'AbortError'
 console.error('[planera/ny] exception:', e)
 setError(isTimeout
 ? 'Timeout: servern svarade inte inom 15 sek. Försök igen eller kontrollera anslutningen.'
 : 'Kunde inte spara rutten. Försök igen.')
 setStep('interests')
 }
 }

 // Region-gruppering
 // Regionerna visas från staden och utåt. Mälaren låg tidigare först, vilket
 // gav användaren tolv närmaste alternativ som alla kräver slussning och
 // därför aldrig kan visa en linje. Se sortRegions() i planner-client.
 const regions = sortRegions(Array.from(new Set(DEPARTURES.map(d => d.region))))

 function DepartureGrid({ onSelect, selected, disabledId, fromDep }: {
 onSelect: (d: Departure) => void
 selected: Departure | null
 disabledId?: string
 fromDep?: Departure | null
 }) {
 const [query, setQuery] = useState('')
 const q = query.trim().toLowerCase()
 const filtered = q ? DEPARTURES.filter(d => d.name.toLowerCase().includes(q)) : null

 function HarborButton({ d }: { d: Departure }) {
   const isSelected = selected?.id === d.id
   // Granskningen 2026-11-23: hamnar utan sjöförbindelse gick att välja och gav
   // en rutt som inte kan ritas. De syns kvar, med märket, men går inte att välja.
   const utanSjoväg = isLandlocked(d)
   const isDisabled = d.id === disabledId || utanSjoväg
   const km = fromDep && !isDisabled
     ? Math.round(haversineKm(fromDep.lat, fromDep.lng, d.lat, d.lng))
     : null

   // Säg det HÄR, inte efter tre steg och en tom karta.
   //   sluss  — sträckan är farbar, men slussning går inte att rita som sjöled
   //   insjö  — ingen farbar förbindelse till skärgården alls
   const märke: { text: string; ikon: 'info' | 'warning' } | null =
     utanSjoväg ? { text: 'Ingen sjöförbindelse', ikon: 'warning' }
     : fromDep && !isDisabled && requiresLock(fromDep, d) ? { text: 'Slussning krävs', ikon: 'info' }
     : null

   return (
     <button
       key={d.id}
       onClick={() => !isDisabled && onSelect(d)}
       disabled={isDisabled}
       aria-pressed={isSelected}
       style={{
         padding: '12px 14px', borderRadius: 14,
         border: isSelected ? 'none' : '1px solid rgba(10,123,140,0.12)',
         background: isDisabled ? 'rgba(0,0,0,0.04)' : isSelected ? 'var(--grad-sea)' : 'var(--white)',
         boxShadow: isSelected ? '0 4px 16px rgba(10,123,140,0.3)' : '0 1px 6px rgba(0,45,60,0.06)',
         cursor: isDisabled ? 'not-allowed' : 'pointer',
         textAlign: 'left', display: 'flex', alignItems: 'center', gap: 8,
         opacity: isDisabled ? 0.4 : 1,
       } as React.CSSProperties}
     >
       <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: 8, background: isSelected ? 'rgba(255,255,255,0.18)' : 'rgba(10,123,140,0.10)', color: isSelected ? '#fff' : 'var(--sea)', flexShrink: 0 }}>
         <Icon name="pin" size={14} stroke={2} />
       </span>
       <div style={{ flex: 1, minWidth: 0 }}>
         <div style={{ fontSize: 13, fontWeight: 700, color: isSelected ? '#fff' : 'var(--txt)', lineHeight: 1.2 }}>{d.name}</div>
         {km !== null && !märke && (
           <div style={{ fontSize: 10, color: isSelected ? 'rgba(255,255,255,0.75)' : 'var(--txt3)', marginTop: 1 }}>~{km} km</div>
         )}
         {märke && (
           <div style={{
             display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 3,
             fontSize: 9.5, fontWeight: 700, letterSpacing: '0.02em',
             padding: '2px 6px', borderRadius: 20,
             color: isSelected ? '#fff'
               : märke.ikon === 'warning' ? '#a4561e' : '#1e5c82',
             background: isSelected ? 'rgba(255,255,255,0.18)'
               : märke.ikon === 'warning' ? 'rgba(232,146,74,0.14)' : 'rgba(30,92,130,0.10)',
           }}>
             <Icon name={märke.ikon} size={10} stroke={2.4} />
             {märke.text}
           </div>
         )}
       </div>
     </button>
   )
 }

 return (
 <div>
 {/* Sökruta */}
 <div style={{ position: 'relative', marginBottom: 20 }}>
   <svg viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth={2} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, pointerEvents: 'none' }}>
     <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35" strokeLinecap="round"/>
   </svg>
   <input
     type="search"
     placeholder="Sök hamn..."
     value={query}
     onChange={e => setQuery(e.target.value)}
     style={{
       width: '100%', boxSizing: 'border-box',
       padding: '11px 14px 11px 38px',
       borderRadius: 14, border: '1px solid rgba(10,123,140,0.15)',
       background: 'var(--white)', fontSize: 14, color: 'var(--txt)',
       outline: 'none', boxShadow: '0 1px 6px rgba(0,45,60,0.06)',
     }}
   />
 </div>

 {/* Filtrerade sökresultat */}
 {filtered && (
   filtered.length === 0
     ? <p style={{ fontSize: 14, color: 'var(--txt3)', textAlign: 'center', padding: '20px 0' }}>Ingen hamn hittades.</p>
     : <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
         {filtered.map(d => <HarborButton key={d.id} d={d} />)}
       </div>
 )}

 {/* Regiongrupperat (visas när inget söks) */}
 {!filtered && regions.map(region => (
 <div key={region} style={{ marginBottom: 20 }}>
 <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--sea)', marginBottom: 8 }}>
 {region}
 </div>
 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
 {/* Samma HarborButton som sökresultaten. Den här listan hade tidigare en
     egen kopia av knappen, vilket gjorde att en ändring i den ena inte syntes
     i den andra — badgen om slussning hade bara dykt upp vid sökning. */}
 {DEPARTURES.filter(d => d.region === region).map(d => (
 <HarborButton key={d.id} d={d} />
 ))}
 </div>
 </div>
 ))}
 </div>
 )
 }

 return (
 <div style={{
 minHeight: '100dvh', background: 'var(--bg)',
 display: 'flex', flexDirection: 'column',
 paddingBottom: 'calc(var(--nav-h, 64px) + env(safe-area-inset-bottom, 0px) + 16px)',
 }}>
 {/* Header */}
 <header style={{
 position: 'sticky', top: 0, zIndex: 50,
 background: 'var(--grad-sea)',
 padding: '14px 16px 10px',
 paddingTop: 'calc(14px + env(safe-area-inset-top, 0px))',
 }}>
 <div style={{ maxWidth: 520, margin: '0 auto' }}>
 <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
 <button
 onClick={() => {
 if (step === 'start') router.push('/planera')
 else if (step === 'end') setStep('start')
 else if (step === 'interests') setStep('end')
 }}
 aria-label={step === 'start' ? 'Tillbaka till Planera' : 'Föregående steg'}
 style={{ width: 34, height: 34, borderRadius: '50%', background: 'rgba(255,255,255,0.15)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
 >
 <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2.5} style={{ width: 16, height: 16 }}>
 <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
 </svg>
 </button>
 <div style={{ flex: 1 }}>
 <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>Planera rutt</div>
 <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)' }}>
 Steg {stepIdx + 1} av {steps.length}
 </div>
 </div>
 </div>
 <div style={{ height: 3, background: 'rgba(255,255,255,0.2)', borderRadius: 2, overflow: 'hidden' }}>
 <div style={{ height: '100%', borderRadius: 2, background: '#fff', width: `${progress}%`, transition: 'width 0.3s ease' }} />
 </div>
 </div>
 </header>

 <div style={{ flex: 1, padding: '20px 16px', maxWidth: 520, margin: '0 auto', width: '100%' }}>

 {/* Steg 1: Startpunkt */}
 {step === 'start' && (
 <div>
 <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--txt)', margin: '0 0 4px' }}>Var börjar turen?</h1>
 <p style={{ fontSize: 14, color: 'var(--txt3)', margin: '0 0 20px' }}>
 {endDep ? <>Välj var du startar. Målet är <strong>{endDep.name}</strong>.</> : 'Välj din avgångshamn eller startpunkt.'}
 </p>
 <DepartureGrid
 onSelect={(d) => { setStartDep(d); setStep(endDep && endDep.id !== d.id ? 'interests' : 'end') }}
 selected={startDep}
 />

 </div>
 )}

 {/* Steg 2: Slutpunkt */}
 {step === 'end' && (
 <div>
 <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--txt)', margin: '0 0 4px' }}>Vart ska du?</h1>
 <p style={{ fontSize: 14, color: 'var(--txt3)', margin: '0 0 20px' }}>
 Från <strong>{startDep?.name}</strong>, välj destination.
 </p>
 <DepartureGrid
 onSelect={(d) => { setEndDep(d); setStep('interests') }}
 selected={endDep}
 disabledId={startDep?.id}
 fromDep={startDep}
 />
 </div>
 )}

 {/* Steg 3: Intressen */}
 {step === 'interests' && (
 <div>
 <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--txt)', margin: '0 0 4px' }}>Vad vill du uppleva?</h1>
 <p style={{ fontSize: 14, color: 'var(--txt3)', margin: '0 0 20px' }}>
 Välj ett eller flera intressen. Vi föreslår stopp längs vägen.
 </p>

 {/* Rutt-sammanfattning */}
 {startDep && endDep && (() => {
 const km = Math.round(haversineKm(startDep.lat, startDep.lng, endDep.lat, endDep.lng))
 const tripType = km < 20 ? 'Kort dagstur' : km < 50 ? 'Dagstur' : km < 100 ? 'Helgtur' : 'Flerdagstur'
 return (
 <div style={{ background: 'var(--white)', borderRadius: 14, padding: '12px 16px', marginBottom: 20, border: '1px solid rgba(10,123,140,0.1)' }}>
 <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
 <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
 <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--sea)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{startDep.name}</span>
 <svg viewBox="0 0 24 24" fill="none" stroke="var(--sea)" strokeWidth={2} style={{ width: 16, height: 16, flexShrink: 0 }}>
 <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-7-7l7 7-7 7" />
 </svg>
 <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--sea)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{endDep.name}</span>
 </div>
 <button
 onClick={() => { setStartDep(endDep); setEndDep(startDep) }}
 title="Byt riktning"
 aria-label="Byt riktning"
 style={{ flexShrink: 0, width: 30, height: 30, borderRadius: '50%', border: '1px solid rgba(10,123,140,0.15)', background: 'var(--bg)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
 >
 <svg viewBox="0 0 24 24" fill="none" stroke="var(--sea)" strokeWidth={2} style={{ width: 14, height: 14 }}>
 <path strokeLinecap="round" strokeLinejoin="round" d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" />
 </svg>
 </button>
 </div>
 <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
 <span style={{ background: 'rgba(10,123,140,0.08)', borderRadius: 20, padding: '2px 10px', fontSize: 11, fontWeight: 800, color: 'var(--sea)' }}>~{km} km</span>
 <span style={{ background: 'rgba(10,123,140,0.05)', borderRadius: 20, padding: '2px 10px', fontSize: 11, fontWeight: 600, color: 'var(--txt3)' }}>{tripType}</span>
 </div>
 </div>
 )
 })()}

 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 24 }}>
 {INTERESTS.map(i => (
 <button
 key={i.value}
 onClick={() => toggleInterest(i.value)}
 aria-pressed={interests.includes(i.value)}
 style={{
 padding: '14px', borderRadius: 14, cursor: 'pointer', textAlign: 'left',
 border: interests.includes(i.value) ? 'none' : '1px solid rgba(10,123,140,0.12)',
 background: interests.includes(i.value) ? 'var(--grad-sea)' : 'var(--white)',
 boxShadow: interests.includes(i.value) ? '0 4px 16px rgba(10,123,140,0.3)' : '0 1px 6px rgba(0,45,60,0.06)',
 display: 'flex', alignItems: 'center', gap: 10,
 } as React.CSSProperties}
 >
 <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 10, background: interests.includes(i.value) ? 'rgba(255,255,255,0.18)' : 'rgba(10,123,140,0.10)', color: interests.includes(i.value) ? '#fff' : 'var(--sea)', flexShrink: 0 }}>
 <Icon name={i.iconName} size={18} stroke={2} />
 </span>
 <span style={{ fontSize: 13, fontWeight: 700, color: interests.includes(i.value) ? '#fff' : 'var(--txt)' }}>
 {i.label}
 </span>
 </button>
 ))}
 </div>

 {error && (
 <p style={{ fontSize: 13, color: 'var(--red, #c03)', marginBottom: 12 }}>{error}</p>
 )}

 <button
 onClick={handleCreate}
 disabled={interests.length === 0}
 style={{
 width: '100%', padding: '16px', borderRadius: 16, border: 'none',
 cursor: interests.length > 0 ? 'pointer' : 'not-allowed',
 background: interests.length > 0 ? 'var(--grad-sea)' : 'var(--txt3)',
 color: '#fff', fontSize: 16, fontWeight: 700,
 boxShadow: interests.length > 0 ? '0 4px 20px rgba(10,123,140,0.4)' : 'none',
 transition: 'all 0.2s',
 }}
 >
 {interests.length > 0 ? 'Hitta stopp längs rutten →' : 'Välj minst ett intresse'}
 </button>
 </div>
 )}

 {/* Sparar */}
 {step === 'saving' && (
 <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 220, gap: 18 }}>
 <div style={{
   display: 'flex', alignItems: 'center', justifyContent: 'center',
   width: 72, height: 72, borderRadius: '50%',
   background: 'var(--grad-sea)',
   boxShadow: '0 4px 20px rgba(10,123,140,0.35)',
   animation: 'spin 2s linear infinite',
 }}>
   <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
     <circle cx={12} cy={12} r={10} />
     <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
     <path d="M2 12h20" />
   </svg>
 </div>
 <div style={{ textAlign: 'center' }}>
   <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--txt)', margin: '0 0 6px' }}>Tittar på kartan…</p>
   <p style={{ fontSize: 13, color: 'var(--txt3)' }}>Hittar de bästa stoppen längs din rutt</p>
 </div>
 <style>{`@keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }`}</style>
 </div>
 )}
 </div>
 </div>
 )
}
