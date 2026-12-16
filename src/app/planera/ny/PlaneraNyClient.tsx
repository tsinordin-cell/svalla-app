'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { DEPARTURES, hamnMedId, sortRegions, requiresLock, isLandlocked, haversineKm, type Departure, type Interest } from '@/lib/planner-client'
import Icon from '@/components/Icon'
import Steg3Intressen from './Steg3Intressen'
import GuideBand from './GuideBand'
import { track } from '@/lib/analytics-events'
import { sparaAnsprak } from '@/lib/ruttAnsprakKlient'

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


 // Varje nytt steg börjar överst, så att havsbandet med rubriken och stegräknaren
 // syns. Bandet följer inte med när man skrollar, och utan detta stod steg 2 kvar
 // långt ner i listan om man hade valt en hamn längre ner i steg 1.
 useEffect(() => {
 window.scrollTo({ top: 0 })
 }, [step])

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

 // Steg 3 har eget utseende med havsbandet överst (Toms val A, 2026-12-15).
 // Medan rutten sparas står sidan kvar och knappen visar att Svalla letar.
 if ((step === 'interests' || step === 'saving') && startDep && endDep) {
  return (
   <Steg3Intressen
    start={startDep}
    mal={endDep}
    valda={interests}
    vaxla={toggleInterest}
    bytRiktning={() => { setStartDep(endDep); setEndDep(startDep) }}
    tillbaka={() => setStep('end')}
    skapa={handleCreate}
    fel={error}
    sparar={step === 'saving'}
   />
  )
 }

 // Steg 1 och 2 har samma havsband överst som steg 3 (Tom 2026-12-16: "Gör samma på steg 1–2").
 const pagaende: 1 | 2 = step === 'end' ? 2 : 1
 return (
 <div style={{ minHeight: '100dvh', background: 'var(--bg)', paddingBottom: 'calc(var(--fb-top) + 16px)' }}>
 <GuideBand
 steg={pagaende}
 tillbaka={() => { if (step === 'end') setStep('start'); else router.push('/planera') }}
 tillbakaEtikett={step === 'end' ? 'Föregående steg' : 'Tillbaka till Planera'}
 rubrik={step === 'end' ? 'Vart ska du?' : 'Var börjar turen?'}
 underrad={step === 'end'
 ? <>Från <strong style={{ color: '#fff' }}>{startDep?.name}</strong>, välj destination.</>
 : endDep
 ? <>Välj var du startar. Målet är <strong style={{ color: '#fff' }}>{endDep.name}</strong>.</>
 : 'Välj din avgångshamn eller startpunkt.'}
 />

 <div style={{ padding: '10px 16px 0', maxWidth: 520, margin: '0 auto', boxSizing: 'border-box' }}>
 {step === 'end' ? (
 <DepartureGrid
 onSelect={(d) => { setEndDep(d); setStep('interests') }}
 selected={endDep}
 disabledId={startDep?.id}
 fromDep={startDep}
 />
 ) : (
 <DepartureGrid
 onSelect={(d) => { setStartDep(d); setStep(endDep && endDep.id !== d.id ? 'interests' : 'end') }}
 selected={startDep}
 />
 )}
 </div>
 </div>
 )
}
