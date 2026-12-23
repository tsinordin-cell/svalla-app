'use client'

import { Conversation } from '@elevenlabs/client'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  hamtaTaligenkanning,
  ROST_TEXT,
  talbarText,
  THORKEL_ROST_FORSTA,
  THORKEL_ROST_PROMPT,
  type Taligenkanning,
} from '@/lib/thorkel/rost'
import type { RostFas } from './ThorkelRostKnapp'

type StatusSvar = { elevenlabs: boolean; lage: 'rost' | 'forhandsvisning' }

export function useThorkelRost({
  tillaten,
  fragaThorkel,
  onFel,
}: {
  tillaten: boolean
  fragaThorkel: (text: string) => Promise<string | null>
  onFel: (text: string) => void
}) {
  const [status, setStatus] = useState<StatusSvar | null>(null)
  const [aktiv, setAktiv] = useState(false)
  const [fas, setFas] = useState<RostFas>('vila')
  const aktivRef = useRef(false)
  const bearbetarRef = useRef(false)
  const recRef = useRef<Taligenkanning | null>(null)
  const konvRef = useRef<Awaited<ReturnType<typeof Conversation.startSession>> | null>(null)
  const ljudRef = useRef<HTMLAudioElement | null>(null)
  const fragaRef = useRef(fragaThorkel)
  const felRef = useRef(onFel)
  const elevenRef = useRef(false)
  const pagaendeRef = useRef<Promise<string | null> | null>(null)
  const senasteRef = useRef<{ fraga: string; svar: string | null } | null>(null)
  fragaRef.current = fragaThorkel
  felRef.current = onFel

  const korFraga = useCallback(async (fraga: string) => {
    const t = fraga.trim()
    if (!t) return null
    if (senasteRef.current?.fraga === t) return senasteRef.current.svar
    if (pagaendeRef.current) return pagaendeRef.current
    const jobb = fragaRef.current(t).then(svar => {
      senasteRef.current = { fraga: t, svar }
      pagaendeRef.current = null
      return svar
    }).catch(() => {
      pagaendeRef.current = null
      return null
    })
    pagaendeRef.current = jobb
    return jobb
  }, [])

  const elevenlabsPa = status?.elevenlabs === true
  elevenRef.current = elevenlabsPa

  useEffect(() => {
    fetch('/api/guide/rost/status').then(r => r.json()).then(setStatus).catch(() => {
      setStatus({ elevenlabs: false, lage: 'forhandsvisning' })
    })
  }, [])

  const stoppaLjud = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel()
    if (ljudRef.current) {
      ljudRef.current.pause()
      ljudRef.current.src = ''
      ljudRef.current = null
    }
  }, [])

  const tala = useCallback(async (text: string) => {
    const tal = talbarText(text)
    if (!tal) return
    setFas('pratar')
    if (elevenRef.current) {
      try {
        const res = await fetch('/api/guide/rost/tal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: tal }),
        })
        if (res.ok && res.headers.get('content-type')?.includes('audio')) {
          const blob = await res.blob()
          const url = URL.createObjectURL(blob)
          await new Promise<void>((klar) => {
            const ljud = new Audio(url)
            ljudRef.current = ljud
            ljud.onended = () => { URL.revokeObjectURL(url); klar() }
            ljud.onerror = () => { URL.revokeObjectURL(url); klar() }
            void ljud.play().catch(() => klar())
          })
          return
        }
      } catch { /* falla tillbaka på webbläsaren */ }
    }
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    await new Promise<void>((klar) => {
      const u = new SpeechSynthesisUtterance(tal)
      u.lang = 'sv-SE'
      u.onend = () => klar()
      u.onerror = () => klar()
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(u)
    })
  }, [])

  const lyssnaRef = useRef<() => void>(() => {})

  const lyssna = useCallback(() => {
    if (!aktivRef.current || bearbetarRef.current) return
    senasteRef.current = null
    const Tal = hamtaTaligenkanning()
    if (!Tal) {
      felRef.current(ROST_TEXT.saknarTal)
      aktivRef.current = false
      setAktiv(false)
      setFas('vila')
      return
    }
    try { recRef.current?.stop() } catch { /* redan stoppad */ }
    const rec = new Tal()
    rec.lang = 'sv-SE'
    rec.interimResults = false
    rec.continuous = false
    rec.onresult = ev => {
      const text = ev.results[0]?.[0]?.transcript?.trim() ?? ''
      if (!text || !aktivRef.current) return
      bearbetarRef.current = true
      setFas('tanker')
      void (async () => {
        const svar = await korFraga(text)
        if (aktivRef.current && svar) await tala(svar)
        bearbetarRef.current = false
        if (aktivRef.current) {
          setFas('lyssnar')
          lyssnaRef.current()
        }
      })()
    }
    rec.onend = () => {
      if (aktivRef.current && !bearbetarRef.current && recRef.current === rec) {
        try { rec.start() } catch { /* redan igång eller stoppad */ }
      }
    }
    rec.onerror = () => {
      if (!aktivRef.current || bearbetarRef.current) return
    }
    recRef.current = rec
    setFas('lyssnar')
    try { rec.start() } catch {
      felRef.current(ROST_TEXT.mikrofonAv)
    }
  }, [tala, korFraga])
  lyssnaRef.current = lyssna

  const startaKaskad = useCallback(() => {
    aktivRef.current = true
    setAktiv(true)
    lyssna()
  }, [lyssna])

  const startaElevenLabs = useCallback(async () => {
    setFas('kopplar')
    const tokenSvar = await fetch('/api/guide/rost/token')
    const tokenData = await tokenSvar.json() as {
      conversationToken?: string | null
      signedUrl?: string | null
      voiceId?: string | null
      fel?: string
      error?: string
    }
    if (!tokenSvar.ok) throw new Error(tokenData.fel || tokenData.error || ROST_TEXT.rostFel)
    if (!tokenData.conversationToken && !tokenData.signedUrl) throw new Error(ROST_TEXT.rostFel)

    let verktygAnropat = false
    const conversation = await Conversation.startSession({
      ...(tokenData.conversationToken
        ? { conversationToken: tokenData.conversationToken, connectionType: 'webrtc' as const }
        : { signedUrl: tokenData.signedUrl as string, connectionType: 'websocket' as const }),
      overrides: {
        agent: {
          prompt: { prompt: THORKEL_ROST_PROMPT },
          firstMessage: THORKEL_ROST_FORSTA,
          language: 'sv',
        },
        ...(tokenData.voiceId ? { tts: { voiceId: tokenData.voiceId } } : {}),
      },
      clientTools: {
        fraga_thorkel: async ({ fraga }: { fraga: string }) => {
          verktygAnropat = true
          setFas('tanker')
          const svar = await korFraga(fraga)
          setFas('pratar')
          return talbarText(svar ?? '')
        },
      },
      onUnhandledClientToolCall: () => {
        felRef.current(ROST_TEXT.rostFel)
      },
      onModeChange: ({ mode }) => {
        if (!aktivRef.current) return
        if (mode === 'listening') {
          verktygAnropat = false
          senasteRef.current = null
        }
        setFas(mode === 'speaking' ? 'pratar' : 'lyssnar')
      },
      onMessage: msg => {
        if (msg.source === 'user' && msg.message && !verktygAnropat) {
          verktygAnropat = true
          setFas('tanker')
          void korFraga(msg.message).then(() => setFas('pratar'))
        }
      },
      onError: () => felRef.current(ROST_TEXT.rostFel),
      onDisconnect: () => {
        if (!aktivRef.current) return
        aktivRef.current = false
        setAktiv(false)
        setFas('vila')
        konvRef.current = null
      },
    })
    senasteRef.current = null
    konvRef.current = conversation
    aktivRef.current = true
    setAktiv(true)
    setFas('lyssnar')
  }, [korFraga])

  const stoppa = useCallback(async () => {
    aktivRef.current = false
    bearbetarRef.current = false
    setAktiv(false)
    setFas('vila')
    try { recRef.current?.stop() } catch { /* redan stoppad */ }
    recRef.current = null
    stoppaLjud()
    await konvRef.current?.endSession()
    konvRef.current = null
  }, [stoppaLjud])

  const vaxla = useCallback(async () => {
    if (!tillaten) return
    if (aktivRef.current) {
      await stoppa()
      return
    }
    try {
      if (elevenlabsPa) {
        try {
          await startaElevenLabs()
          return
        } catch {
          startaKaskad()
          return
        }
      }
      startaKaskad()
    } catch (e) {
      felRef.current(e instanceof Error ? e.message : ROST_TEXT.rostFel)
      await stoppa()
    }
  }, [tillaten, elevenlabsPa, startaElevenLabs, startaKaskad, stoppa])

  useEffect(() => () => { void stoppa() }, [stoppa])

  const platshallare = !aktiv
    ? ROST_TEXT.fraga
    : fas === 'kopplar' ? ROST_TEXT.kopplar
    : fas === 'tanker' ? ROST_TEXT.tanker
    : fas === 'pratar' ? ROST_TEXT.pratar
    : ROST_TEXT.lyssnar

  return {
    aktiv,
    fas,
    elevenlabsPa,
    forhandsvisning: status?.lage === 'forhandsvisning',
    platshallare,
    vaxla,
    stoppa,
  }
}
