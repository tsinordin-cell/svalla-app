'use client'

import { Conversation } from '@elevenlabs/client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ROST_TEXT, rostLageText, talbarText, THORKEL_ROST_FORSTA, THORKEL_ROST_PROMPT } from '@/lib/thorkel/rost'
import { lyssnaNarSidanLamnas } from '@/lib/thorkel/rostLivscykel'
import { bevakaRostMikrofon, slappRostMikrofon, slutaBevakaRostMikrofon } from '@/lib/thorkel/rostMikrofon'
import { skapaRostMotor, type RostFas, type RostSamtalOpts } from '@/lib/thorkel/rostMotor'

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
  const ljudRef = useRef<HTMLAudioElement | null>(null)
  const talGenRef = useRef(0)
  const fragaRef = useRef(fragaThorkel)
  const felRef = useRef(onFel)
  const elevenRef = useRef(false)
  const motorRef = useRef<ReturnType<typeof skapaRostMotor> | null>(null)
  const lamnaRef = useRef<() => void>(() => {})
  fragaRef.current = fragaThorkel
  felRef.current = onFel

  const elevenlabsPa = status?.elevenlabs === true
  elevenRef.current = elevenlabsPa

  useEffect(() => {
    fetch('/api/guide/rost/status').then(r => r.json()).then(setStatus).catch(() => {
      setStatus({ elevenlabs: false, lage: 'forhandsvisning' })
    })
  }, [])

  const stoppaLjud = useCallback(() => {
    talGenRef.current += 1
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
    const gen = talGenRef.current
    if (elevenRef.current) {
      try {
        const res = await fetch('/api/guide/rost/tal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: tal }),
        })
        if (gen !== talGenRef.current) return
        if (res.ok && res.headers.get('content-type')?.includes('audio')) {
          const blob = await res.blob()
          if (gen !== talGenRef.current) return
          const url = URL.createObjectURL(blob)
          await new Promise<void>((klar) => {
            if (gen !== talGenRef.current) {
              URL.revokeObjectURL(url)
              klar()
              return
            }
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
    if (gen !== talGenRef.current) return
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    await new Promise<void>((klar) => {
      if (gen !== talGenRef.current) {
        klar()
        return
      }
      const u = new SpeechSynthesisUtterance(tal)
      u.lang = 'sv-SE'
      u.onend = () => klar()
      u.onerror = () => klar()
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(u)
    })
  }, [])

  const hamtaMotor = useCallback(() => {
    if (motorRef.current) return motorRef.current
    const motor = skapaRostMotor({
      elevenlabsPa: () => elevenRef.current,
      hamtaToken: async () => {
        const tokenSvar = await fetch('/api/guide/rost/token')
        const tokenData = await tokenSvar.json() as {
          conversationToken?: string | null
          signedUrl?: string | null
          voiceId?: string | null
          fel?: string
          error?: string
        }
        return {
          ok: tokenSvar.ok,
          conversationToken: tokenData.conversationToken,
          signedUrl: tokenData.signedUrl,
          voiceId: tokenData.voiceId,
          fel: tokenData.fel || tokenData.error,
        }
      },
      startaSamtal: async (opts: RostSamtalOpts) => {
        const conversation = await Conversation.startSession({
          ...(opts.conversationToken
            ? { conversationToken: opts.conversationToken, connectionType: 'webrtc' as const }
            : { signedUrl: opts.signedUrl as string, connectionType: 'websocket' as const }),
          overrides: {
            agent: {
              prompt: { prompt: THORKEL_ROST_PROMPT },
              firstMessage: THORKEL_ROST_FORSTA,
              language: 'sv',
            },
            ...(opts.voiceId ? { tts: { voiceId: opts.voiceId } } : {}),
          },
          clientTools: {
            fraga_thorkel: async ({ fraga }: { fraga: string }) => opts.fragaThorkel(fraga),
          },
          onUnhandledClientToolCall: () => felRef.current(ROST_TEXT.rostFel),
          onModeChange: ({ mode }) => opts.onModeChange(mode === 'speaking' ? 'speaking' : 'listening'),
          onMessage: msg => opts.onMessage({ source: msg.source, message: msg.message }),
          onError: () => opts.onError(),
          onDisconnect: () => opts.onDisconnect(),
        })
        return conversation
      },
      fragaThorkel: text => fragaRef.current(text),
      tala,
      onFel: text => felRef.current(text),
      slappMikrofon: slappRostMikrofon,
      onLage: lage => {
        setAktiv(lage.aktiv)
        setFas(lage.fas)
      },
    })
    motorRef.current = motor
    return motor
  }, [tala])

  const stoppaNu = useCallback(() => {
    stoppaLjud()
    motorRef.current?.stoppaNu()
    slappRostMikrofon()
  }, [stoppaLjud])
  lamnaRef.current = stoppaNu

  useEffect(() => {
    bevakaRostMikrofon()
    const slutaLyssna = lyssnaNarSidanLamnas(() => lamnaRef.current())
    return () => {
      slutaLyssna()
      const motor = motorRef.current
      motorRef.current = null
      stoppaLjud()
      slutaBevakaRostMikrofon()
      void motor?.unmount()
    }
  }, [stoppaLjud])

  const vaxla = useCallback(async () => {
    if (!tillaten) return
    bevakaRostMikrofon()
    await hamtaMotor().vaxla()
  }, [tillaten, hamtaMotor])

  const stoppa = useCallback(async () => {
    stoppaLjud()
    await motorRef.current?.stoppa()
    slappRostMikrofon()
  }, [stoppaLjud])

  const platshallare = aktiv ? rostLageText(fas) : ROST_TEXT.fraga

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

export type { RostFas }
