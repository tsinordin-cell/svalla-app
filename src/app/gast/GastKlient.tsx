'use client'

import { Conversation } from '@elevenlabs/client'
import Link from 'next/link'
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import { decimal } from '@/lib/gps'
import { FORVALD_PLATS, FORVALS_PLATSER, dynamiskaVariabler } from '@/lib/gast/kontext'
import { sasongText } from '@/lib/gast/svar'
import type { FragaSvar, GastKontext, GastPlats, GastRutt } from '@/lib/gast/typer'

type StatusSvar = { elevenlabs: boolean; lage: 'rost' | 'forhandsvisning' }

type Rad = { roll: 'gast' | 'bot'; text: string }

const KNAPP: React.CSSProperties = {
  border: 'none',
  borderRadius: 999,
  padding: '12px 18px',
  fontWeight: 700,
  cursor: 'pointer',
}

export default function GastKlient() {
  const [status, setStatus] = useState<StatusSvar | null>(null)
  const [kontext, setKontext] = useState<GastKontext | null>(null)
  const [platsId, setPlatsId] = useState(FORVALD_PLATS.id)
  const [lat, setLat] = useState(FORVALD_PLATS.lat)
  const [lng, setLng] = useState(FORVALD_PLATS.lng)
  const [etikett, setEtikett] = useState(FORVALD_PLATS.namn)
  const [gps, setGps] = useState<'gps' | 'forval' | 'valjare'>('forval')
  const [vind, setVind] = useState('')
  const [fraga, setFraga] = useState('')
  const [rader, setRader] = useState<Rad[]>([])
  const [svar, setSvar] = useState<FragaSvar | null>(null)
  const [oppen, setOppen] = useState<GastPlats | null>(null)
  const [laddar, setLaddar] = useState(false)
  const [fel, setFel] = useState<string | null>(null)
  const [lyssnar, setLyssnar] = useState(false)
  const [rostPa, setRostPa] = useState(false)
  const konvRef = useRef<Awaited<ReturnType<typeof Conversation.startSession>> | null>(null)
  const recRef = useRef<Taligenkanning | null>(null)

  const elevenlabsPa = status?.elevenlabs === true

  const hamtaKontext = useCallback(async (nastaLat: number, nastaLng: number, nastaEtikett: string, nastaGps: typeof gps, nastaVind: string) => {
    const q = new URLSearchParams({
      lat: String(nastaLat),
      lng: String(nastaLng),
      etikett: nastaEtikett,
      gps: nastaGps,
    })
    if (nastaVind) q.set('vind', nastaVind)
    const res = await fetch(`/api/gast/kontext?${q.toString()}`)
    if (!res.ok) throw new Error('Kunde inte läsa läge och vind')
    const data = await res.json() as GastKontext
    setKontext(data)
    return data
  }, [])

  useEffect(() => {
    fetch('/api/gast/status').then(r => r.json()).then(setStatus).catch(() => {
      setStatus({ elevenlabs: false, lage: 'forhandsvisning' })
    })
  }, [])

  useEffect(() => {
    hamtaKontext(lat, lng, etikett, gps, vind).catch(() => {
      setFel('Läge och vind kunde inte hämtas. Sidan fungerar ändå för textsök.')
    })
  }, [lat, lng, etikett, gps, vind, hamtaKontext])

  const visaSvar = useCallback((data: FragaSvar, talat: boolean) => {
    setSvar(data)
    setOppen(data.oppenPlats)
    setRader(prev => [...prev, { roll: 'bot', text: data.svar }])
    if (talat && typeof window !== 'undefined' && window.speechSynthesis) {
      const u = new SpeechSynthesisUtterance(data.svar)
      u.lang = 'sv-SE'
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(u)
    }
  }, [])

  const stallFraga = useCallback(async (text: string, talat = false) => {
    const t = text.trim()
    if (!t) return
    setLaddar(true)
    setFel(null)
    setRader(prev => [...prev, { roll: 'gast', text: t }])
    try {
      const res = await fetch('/api/gast/fraga', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fraga: t, lat, lng, etikett, gps, vind: vind || undefined }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Frågan kunde inte besvaras')
      visaSvar(data as FragaSvar, talat && !elevenlabsPa)
    } catch (e) {
      setFel(e instanceof Error ? e.message : 'Något gick fel')
    } finally {
      setLaddar(false)
    }
  }, [lat, lng, etikett, gps, vind, visaSvar, elevenlabsPa])

  const visaPlats = useCallback(async (id: string) => {
    const res = await fetch(`/api/gast/plats?id=${encodeURIComponent(id)}&lat=${lat}&lng=${lng}`)
    if (!res.ok) return null
    const data = await res.json() as { plats: GastPlats }
    setOppen(data.plats)
    return data.plats
  }, [lat, lng])

  const startaGps = () => {
    if (!navigator.geolocation) {
      setFel('Webbläsaren saknar GPS. Välj en plats i listan.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLat(pos.coords.latitude)
        setLng(pos.coords.longitude)
        setEtikett('Din GPS-position')
        setGps('gps')
        setPlatsId('gps')
      },
      () => setFel('GPS nekades eller saknas. Välj en plats i Stockholms skärgård i listan.'),
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  const valjPlats = (id: string) => {
    const p = FORVALS_PLATSER.find(x => x.id === id)
    if (!p) return
    setPlatsId(id)
    setLat(p.lat)
    setLng(p.lng)
    setEtikett(p.namn)
    setGps('valjare')
  }

  const startaForhandsRost = () => {
    const Tal = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Tal) {
      setFel('Webbläsaren saknar taligenkänning. Skriv frågan i rutan.')
      return
    }
    const rec = new Tal()
    rec.lang = 'sv-SE'
    rec.interimResults = false
    rec.onresult = ev => {
      const text = ev.results[0]?.[0]?.transcript ?? ''
      if (text) void stallFraga(text, true)
    }
    rec.onend = () => setLyssnar(false)
    rec.onerror = () => {
      setLyssnar(false)
      setFel('Taligenkänningen avbröts. Skriv frågan i stället.')
    }
    recRef.current = rec
    setLyssnar(true)
    rec.start()
  }

  const startaElevenLabs = async () => {
    setFel(null)
    try {
      const tokenSvar = await fetch('/api/gast/elevenlabs')
      const tokenData = await tokenSvar.json()
      if (!tokenSvar.ok) throw new Error(tokenData.fel || tokenData.error || 'Röstläget kunde inte startas')
      const k = kontext ?? await hamtaKontext(lat, lng, etikett, gps, vind)
      const conversation = await Conversation.startSession({
        ...(tokenData.conversationToken
          ? { conversationToken: tokenData.conversationToken, connectionType: 'webrtc' as const }
          : { signedUrl: tokenData.signedUrl, connectionType: 'websocket' as const }),
        dynamicVariables: dynamiskaVariabler(k),
        overrides: tokenData.voiceId ? { tts: { voiceId: tokenData.voiceId } } : undefined,
        clientTools: {
          sok_platser: async ({ fraga: q }: { fraga: string }) => {
            const res = await fetch('/api/gast/fraga', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ fraga: q, lat, lng, etikett, gps, vind: vind || undefined }),
            })
            const data = await res.json() as FragaSvar
            visaSvar(data, false)
            return JSON.stringify({
              svar: data.svar,
              platser: data.platser.map(p => ({ id: p.slug, namn: p.namn, lank: p.lank, oppettider: p.oppettider })),
              saknadeUppgifter: data.saknadeUppgifter,
            })
          },
          visa_plats: async ({ plats_id }: { plats_id: string }) => {
            const plats = await visaPlats(plats_id)
            if (!plats) return 'Platsen finns inte i Svallas synliga data.'
            return JSON.stringify({ namn: plats.namn, lank: plats.lank, oppettider: plats.oppettider })
          },
          bygg_rutt: async ({ fraga: q }: { fraga: string }) => {
            const res = await fetch('/api/gast/fraga', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ fraga: q, lat, lng, etikett, gps, vind: vind || undefined }),
            })
            const data = await res.json() as FragaSvar
            visaSvar(data, false)
            return JSON.stringify({
              svar: data.svar,
              stopp: data.rutt?.stopp.map(s => ({ namn: s.plats.namn, lank: s.plats.lank, km: s.kmFranForra })) ?? [],
            })
          },
          hamta_tidtabell: async ({ o }: { o: string }) => {
            const res = await fetch(`/api/gast/tidtabell?o=${encodeURIComponent(o)}`)
            const data = await res.json()
            return JSON.stringify(data)
          },
        },
        onMessage: msg => {
          if (msg.source === 'ai' && msg.message) {
            setRader(prev => [...prev, { roll: 'bot', text: msg.message }])
          }
          if (msg.source === 'user' && msg.message) {
            setRader(prev => [...prev, { roll: 'gast', text: msg.message }])
          }
        },
        onError: () => setFel('Röstsamtalet fick ett fel. Du kan fortsätta med text.'),
        onDisconnect: () => setRostPa(false),
      })
      konvRef.current = conversation
      setRostPa(true)
    } catch (e) {
      setFel(e instanceof Error ? e.message : 'Röstläget kunde inte startas')
    }
  }

  const stoppaRost = async () => {
    await konvRef.current?.endSession()
    konvRef.current = null
    setRostPa(false)
    recRef.current?.stop()
    setLyssnar(false)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const t = fraga
    setFraga('')
    void stallFraga(t, false)
  }

  const vaderRad = useMemo(() => {
    if (!kontext) return 'Hämtar läge, tid och vind.'
    const v = kontext.vader
    if (v.kalla === 'saknas') return `${kontext.tidText}. Vind saknas från SMHI.`
    const kalla = v.kalla === 'smhi' ? 'SMHI' : 'manuell vind'
    const styrka = v.vindMs === null ? 'styrka saknas' : `${decimal(v.vindMs)} m/s`
    const rikt = v.vindFranText ? ` från ${v.vindFranText}` : ''
    return `${kontext.tidText}. ${kalla}: ${styrka}${rikt}.`
  }, [kontext])

  return (
    <main style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--txt)', padding: '24px 16px calc(var(--fb-top, 120px) + 32px)', overflowX: 'hidden' }}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <p style={{ color: 'var(--acc-text)', fontWeight: 700, letterSpacing: 0.4, marginBottom: 8 }}>Svalla för besökare</p>
        <h1 style={{ fontFamily: 'var(--font-display), var(--font-display-fallback)', fontSize: 36, lineHeight: 1.15, margin: '0 0 10px' }}>
          Fråga efter krog, hamn eller en enkel rutt
        </h1>
        <p style={{ color: 'var(--txt2)', lineHeight: 1.55, marginBottom: 18 }}>
          Prototypen läser bara Svallas synliga platser. Saknas en uppgift säger boten det. Den hittar inte på öppettider, vind eller båttider.
        </p>

        <section style={{ background: 'var(--white)', borderRadius: 20, padding: 16, boxShadow: 'var(--shadow-sm)', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            <span style={pillStil}>{elevenlabsPa ? 'Röstläge redo' : 'Förhandsvisning utan ElevenLabs'}</span>
            <span style={pillStil}>{etikett}</span>
          </div>
          <p style={{ margin: '0 0 12px', color: 'var(--txt2)', fontSize: 14 }}>{vaderRad}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={startaGps} style={{ ...KNAPP, background: 'var(--sea-knapp)', color: '#fff' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Icon name="pin" size={16} /> Använd GPS</span>
            </button>
            <select
              value={platsId === 'gps' ? '' : platsId}
              onChange={e => valjPlats(e.target.value)}
              aria-label="Välj testplats"
              style={{ borderRadius: 12, border: '1px solid var(--input-border)', padding: '10px 12px', background: 'var(--input-bg)' }}
            >
              {platsId === 'gps' && <option value="">GPS används</option>}
              {FORVALS_PLATSER.map(p => <option key={p.id} value={p.id}>{p.namn}</option>)}
            </select>
            {kontext?.vader.kalla === 'saknas' && (
              <select value={vind} onChange={e => setVind(e.target.value)} aria-label="Ange vindriktning manuellt" style={{ borderRadius: 12, border: '1px solid var(--input-border)', padding: '10px 12px' }}>
                <option value="">Vind saknas</option>
                {['N', 'NO', 'O', 'SO', 'S', 'SV', 'V', 'NV'].map(v => <option key={v} value={v}>Vind från {v}</option>)}
              </select>
            )}
          </div>
        </section>

        <section style={{ background: 'var(--white)', borderRadius: 20, padding: 16, boxShadow: 'var(--shadow-sm)', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            {elevenlabsPa ? (
              rostPa ? (
                <button type="button" onClick={() => void stoppaRost()} style={{ ...KNAPP, background: 'var(--fara-knapp)', color: '#fff' }}>Avsluta röstsamtal</button>
              ) : (
                <button type="button" onClick={() => void startaElevenLabs()} style={{ ...KNAPP, background: 'var(--acc-knapp)', color: '#fff' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Icon name="mic" size={16} /> Starta röstsamtal</span>
                </button>
              )
            ) : (
              <button type="button" onClick={lyssnar ? () => { recRef.current?.stop(); setLyssnar(false) } : startaForhandsRost} style={{ ...KNAPP, background: 'var(--acc-knapp)', color: '#fff' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Icon name="mic" size={16} /> {lyssnar ? 'Lyssnar' : 'Tala in frågan'}</span>
              </button>
            )}
          </div>
          {!elevenlabsPa && (
            <p style={{ margin: '0 0 12px', color: 'var(--txt2)', fontSize: 14 }}>
              ElevenLabs är inte inkopplat ännu. Du kan testa samma platssök, ruttläge, GPS och vind med text eller webbläsarens tal.
            </p>
          )}
          <form onSubmit={onSubmit} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <input
              value={fraga}
              onChange={e => setFraga(e.target.value)}
              placeholder="Till exempel lunch eller rutt med fika och bad"
              aria-label="Skriv din fråga"
              style={{ flex: '1 1 220px', minWidth: 0, borderRadius: 14, border: '1px solid var(--input-border)', padding: '12px 14px', background: 'var(--input-bg)' }}
            />
            <button type="submit" disabled={laddar} style={{ ...KNAPP, background: 'var(--sea-knapp)', color: '#fff', flex: '0 0 auto' }}>
              {laddar ? 'Söker' : 'Fråga'}
            </button>
          </form>
          {fel && <p style={{ color: 'var(--fara)', margin: '12px 0 0' }}>{fel}</p>}
        </section>

        {rader.length > 0 && (
          <section style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
            {rader.map((r, i) => (
              <div key={`${r.roll}-${i}`} style={{
                justifySelf: r.roll === 'gast' ? 'end' : 'start',
                background: r.roll === 'gast' ? 'var(--sea-xl)' : 'var(--white)',
                borderRadius: 16,
                padding: '10px 14px',
                maxWidth: '92%',
                boxShadow: 'var(--shadow-xs)',
              }}>{r.text}</div>
            ))}
          </section>
        )}

        {svar?.rutt && <RuttLista rutt={svar.rutt} onOppna={p => setOppen(p)} />}

        {svar && svar.platser.length > 0 && !svar.rutt && (
          <section style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
            {svar.platser.map(p => (
              <button key={p.id} type="button" onClick={() => setOppen(p)} style={{ textAlign: 'left', background: 'var(--white)', border: 'none', borderRadius: 16, padding: 14, boxShadow: 'var(--shadow-xs)', cursor: 'pointer' }}>
                <strong>{p.namn}</strong>
                <div style={{ color: 'var(--txt2)', fontSize: 14 }}>{p.typEtikett}{p.o ? `, ${p.o}` : ''}{p.avstandKm !== null ? `, ${p.avstandKm < 0.1 ? 'alldeles intill' : `${decimal(p.avstandKm)} km`}` : ''}</div>
              </button>
            ))}
          </section>
        )}

        {oppen && <PlatsKort plats={oppen} onStang={() => setOppen(null)} />}

        {svar?.tidtabell && (
          <section style={{ background: 'var(--white)', borderRadius: 16, padding: 16, marginBottom: 16 }}>
            <h2 style={{ marginTop: 0, fontSize: 20 }}>Båttider</h2>
            {svar.tidtabell.saknas ? (
              <p>{svar.tidtabell.skal}</p>
            ) : (
              <ul>
                {svar.tidtabell.turer.map((t, i) => (
                  <li key={`${t.avgang}-${i}`}>{t.avgang}{t.linje ? `, ${t.linje}` : ''}{t.ankomst ? `, framme ${t.ankomst}` : ''}</li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </main>
  )
}

const pillStil: React.CSSProperties = {
  background: 'var(--sea-xl)',
  color: 'var(--sea-d)',
  borderRadius: 999,
  padding: '6px 10px',
  fontSize: 13,
  fontWeight: 700,
}

function PlatsKort({ plats, onStang }: { plats: GastPlats; onStang: () => void }) {
  return (
    <section style={{ background: 'var(--white)', borderRadius: 20, padding: 18, boxShadow: 'var(--shadow-md)', marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <p style={{ margin: 0, color: 'var(--acc-text)', fontWeight: 700 }}>{plats.typEtikett}</p>
          <h2 style={{ margin: '4px 0 8px', fontFamily: 'var(--font-display), var(--font-display-fallback)' }}>{plats.namn}</h2>
        </div>
        <button type="button" onClick={onStang} aria-label="Stäng platskort" style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
          <Icon name="x" size={18} />
        </button>
      </div>
      <p style={{ color: 'var(--txt2)', marginTop: 0 }}>
        {plats.o ?? 'Ö saknas i Svallas data'}
        {plats.avstandKm !== null ? `, ${plats.avstandKm < 0.1 ? 'alldeles intill' : `${decimal(plats.avstandKm)} km från din punkt`}` : ''}
      </p>
      {plats.beskrivning ? <p style={{ lineHeight: 1.55 }}>{plats.beskrivning}</p> : <p>Beskrivning saknas i Svallas data.</p>}
      <p>{plats.oppettider ? `Öppettider enligt Svalla: ${plats.oppettider}` : 'Öppettider saknas i Svallas data.'}</p>
      <p>{sasongText(plats.sasong) && plats.sasong !== 'seasonal_unknown' ? `Säsong enligt Svalla: ${sasongText(plats.sasong)}.` : 'Säsong saknas i Svallas data.'}</p>
      {plats.skyddstext && <p>Skydd enligt platsbeskrivningen: {plats.skyddstext}</p>}
      {plats.endastMedlemmar && <p>Platsen är bara för medlemmar.</p>}
      <Link href={plats.lank} style={{ color: 'var(--sea)', fontWeight: 700 }}>Öppna platssidan</Link>
    </section>
  )
}

function RuttLista({ rutt, onOppna }: { rutt: GastRutt; onOppna: (p: GastPlats) => void }) {
  return (
    <section style={{ background: 'var(--white)', borderRadius: 20, padding: 16, marginBottom: 16, boxShadow: 'var(--shadow-sm)' }}>
      <h2 style={{ marginTop: 0, fontSize: 20 }}>Din rutt</h2>
      <p style={{ color: 'var(--txt2)' }}>Stoppen kommer bara från Svallas platser. Avstånden är fågelvägen.</p>
      <ol style={{ paddingLeft: 22, display: 'grid', gap: 12 }}>
        {rutt.stopp.map(s => (
          <li key={s.plats.id}>
            <button type="button" onClick={() => onOppna(s.plats)} style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', textAlign: 'left' }}>
              <strong>{s.ordning}. {s.plats.namn}</strong>
              <div style={{ color: 'var(--txt2)', fontSize: 14 }}>{s.plats.typEtikett}, {decimal(s.kmFranForra)} km från föregående punkt</div>
            </button>
            <div><Link href={s.plats.lank} style={{ color: 'var(--sea)', fontWeight: 700, textDecoration: 'underline' }}>Öppna {s.plats.namn}</Link></div>
          </li>
        ))}
      </ol>
      <p>Hela rutten är ungefär {decimal(rutt.totalKm)} km fågelvägen.</p>
    </section>
  )
}

type Taligenkanning = {
  lang: string
  interimResults: boolean
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  start: () => void
  stop: () => void
}

type TaligenkanningKonstruktor = new () => Taligenkanning

declare global {
  interface Window {
    SpeechRecognition?: TaligenkanningKonstruktor
    webkitSpeechRecognition?: TaligenkanningKonstruktor
  }
}
