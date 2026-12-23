/**
 * Styr Thorkels röstläge utan React. Hooken useThorkelRost speglar läget i UI.
 * Svaren kommer alltid från fragaThorkel, alltså samma motor som textchatten.
 */
import {
  arMikrofonNekad,
  hamtaTaligenkanning,
  ROST_TEXT,
  talbarText,
  THORKEL_ROST_FORSTA,
  THORKEL_ROST_PROMPT,
  type Taligenkanning,
  type TaligenkanningKonstruktor,
} from '@/lib/thorkel/rost'

export type RostFas = 'vila' | 'kopplar' | 'lyssnar' | 'tanker' | 'pratar'

/** Hur länge "Thorkel pratar" hålls kvar efter att SDK:t kort sagt listening. */
export const ROST_PRATAR_HALL_MS = 750
/** Hur länge "Thorkel tänker" hålls kvar innan läget får gå tillbaka till lyssnar. */
export const ROST_TANKER_HALL_MS = 1500

export type RostMotorLage = {
  aktiv: boolean
  fas: RostFas
}

export type RostSamtal = {
  endSession: () => Promise<void>
}

export type RostSamtalOpts = {
  conversationToken?: string | null
  signedUrl?: string | null
  voiceId?: string | null
  onModeChange: (mode: 'speaking' | 'listening') => void
  onMessage: (msg: { source: string; message?: string }) => void
  onError: () => void
  onDisconnect: () => void
  fragaThorkel: (fraga: string) => Promise<string>
}

export type RostTokenSvar = {
  ok: boolean
  conversationToken?: string | null
  signedUrl?: string | null
  voiceId?: string | null
  fel?: string
}

export type RostMotorDeps = {
  elevenlabsPa: () => boolean
  hamtaToken: () => Promise<RostTokenSvar>
  startaSamtal: (opts: RostSamtalOpts) => Promise<RostSamtal>
  fragaThorkel: (text: string) => Promise<string | null>
  tala: (text: string) => Promise<void>
  onFel: (text: string) => void
  onLage: (lage: RostMotorLage) => void
  hamtaTal?: () => TaligenkanningKonstruktor | null
  /** Stoppar mikrofonspår synkront. Behövs när iOS fryser sidan efter hidden. */
  slappMikrofon?: () => void
}

export type RostMotor = {
  vaxla: () => Promise<void>
  stoppa: () => Promise<void>
  /** Samma städning som stoppa, men väntar inte. Används när sidan lämnas. */
  stoppaNu: () => void
  unmount: () => Promise<void>
  lage: () => RostMotorLage
}

export function skapaRostMotor(deps: RostMotorDeps): RostMotor {
  let aktiv = false
  let fas: RostFas = 'vila'
  let startar = false
  let unmounted = false
  let generation = 0
  let bearbetar = false
  let stoppaOmstart = false
  let rec: Taligenkanning | null = null
  let samtal: RostSamtal | null = null
  let senaste: { fraga: string; svar: string | null } | null = null
  let pagaende: Promise<string | null> | null = null
  let lyssnarTimer: ReturnType<typeof setTimeout> | null = null
  let verktygPagar = false

  const hamtaTal = deps.hamtaTal ?? hamtaTaligenkanning

  const rensaLyssnarTimer = () => {
    if (lyssnarTimer === null) return
    clearTimeout(lyssnarTimer)
    lyssnarTimer = null
  }

  const sattLage = (nastaAktiv: boolean, nastaFas: RostFas) => {
    if (aktiv === nastaAktiv && fas === nastaFas) return
    aktiv = nastaAktiv
    fas = nastaFas
    if (!unmounted) deps.onLage({ aktiv, fas })
  }

  const visaNu = (nastaAktiv: boolean, nastaFas: RostFas) => {
    rensaLyssnarTimer()
    sattLage(nastaAktiv, nastaFas)
  }

  const planeraLyssnar = (ms: number, efter?: () => void) => {
    rensaLyssnarTimer()
    lyssnarTimer = setTimeout(() => {
      lyssnarTimer = null
      if (!aktiv || unmounted || verktygPagar) return
      efter?.()
      sattLage(true, 'lyssnar')
    }, ms)
  }

  const korFraga = async (fraga: string) => {
    const t = fraga.trim()
    if (!t) return null
    if (senaste?.fraga === t) return senaste.svar
    if (pagaende) return pagaende
    const jobb = deps.fragaThorkel(t).then(svar => {
      senaste = { fraga: t, svar }
      pagaende = null
      return svar
    }).catch(() => {
      pagaende = null
      return null
    })
    pagaende = jobb
    return jobb
  }

  const stoppaRec = () => {
    stoppaOmstart = true
    const aktuell = rec
    rec = null
    if (!aktuell) return
    try {
      const medAbort = aktuell as Taligenkanning & { abort?: () => void }
      if (typeof medAbort.abort === 'function') medAbort.abort()
      else aktuell.stop()
    } catch { /* redan stoppad */ }
  }

  const stang = () => {
    generation += 1
    startar = false
    bearbetar = false
    verktygPagar = false
    rensaLyssnarTimer()
    stoppaRec()
    deps.slappMikrofon?.()
    const oppet = samtal
    samtal = null
    visaNu(false, 'vila')
    return oppet
  }

  const stoppaNu = () => {
    const oppet = stang()
    if (oppet) void oppet.endSession().catch(() => { /* redan stängd */ })
  }

  const stoppa = async () => {
    const oppet = stang()
    if (oppet) {
      try { await oppet.endSession() } catch { /* redan stängd */ }
    }
  }

  const lyssna = () => {
    if (!aktiv || bearbetar || unmounted) return
    senaste = null
    stoppaOmstart = false
    const Tal = hamtaTal()
    if (!Tal) {
      deps.onFel(ROST_TEXT.saknarTal)
      void stoppa()
      return
    }
    try { rec?.stop() } catch { /* redan stoppad */ }
    const nasta = new Tal()
    nasta.lang = 'sv-SE'
    nasta.interimResults = false
    nasta.continuous = false
    nasta.onresult = ev => {
      const text = ev.results[0]?.[0]?.transcript?.trim() ?? ''
      if (!text || !aktiv) return
      bearbetar = true
      sattLage(true, 'tanker')
      void (async () => {
        const svar = await korFraga(text)
        if (aktiv && svar) {
          sattLage(true, 'pratar')
          await deps.tala(svar)
        }
        bearbetar = false
        if (aktiv && !unmounted) {
          sattLage(true, 'lyssnar')
          lyssna()
        }
      })()
    }
    nasta.onend = () => {
      if (stoppaOmstart || !aktiv || bearbetar || rec !== nasta || unmounted) return
      try { nasta.start() } catch { /* redan igång eller stoppad */ }
    }
    nasta.onerror = ev => {
      if (arMikrofonNekad(ev?.error)) {
        stoppaOmstart = true
        deps.onFel(ROST_TEXT.mikrofonAv)
        void stoppa()
        return
      }
    }
    rec = nasta
    sattLage(true, 'lyssnar')
    try {
      nasta.start()
    } catch {
      deps.onFel(ROST_TEXT.mikrofonAv)
      void stoppa()
    }
  }

  const startaKaskad = () => {
    sattLage(true, 'lyssnar')
    lyssna()
  }

  const startaElevenLabs = async (gen: number) => {
    visaNu(true, 'kopplar')
    const token = await deps.hamtaToken()
    if (gen !== generation || unmounted) return
    if (!token.ok) throw new Error(token.fel || ROST_TEXT.rostFel)
    if (!token.conversationToken && !token.signedUrl) throw new Error(ROST_TEXT.rostFel)

    let verktygAnropat = false
    const borjaTanka = () => {
      verktygAnropat = true
      verktygPagar = true
      visaNu(true, 'tanker')
    }
    const tankeKlar = () => {
      verktygPagar = false
      if (aktiv && gen === generation && fas === 'tanker') {
        planeraLyssnar(ROST_TANKER_HALL_MS)
      }
    }
    const conversation = await deps.startaSamtal({
      conversationToken: token.conversationToken,
      signedUrl: token.signedUrl,
      voiceId: token.voiceId,
      fragaThorkel: async (fraga: string) => {
        borjaTanka()
        try {
          const svar = await korFraga(fraga)
          return talbarText(svar ?? '')
        } finally {
          tankeKlar()
        }
      },
      onModeChange: mode => {
        if (!aktiv || gen !== generation) return
        if (mode === 'speaking') {
          visaNu(true, 'pratar')
          return
        }
        // WebRTC bygger läget på LiveKit ActiveSpeakersChanged, som släpper
        // "speaking" vid korta pauser mellan meningar och under verktygsanrop.
        // UI:t ska inte hoppa till Lyssnar på de blipparna.
        if (verktygPagar) return
        if (fas === 'pratar') {
          planeraLyssnar(ROST_PRATAR_HALL_MS, () => {
            verktygAnropat = false
            senaste = null
          })
          return
        }
        if (fas === 'tanker') {
          planeraLyssnar(ROST_TANKER_HALL_MS, () => {
            verktygAnropat = false
            senaste = null
          })
          return
        }
        verktygAnropat = false
        senaste = null
        visaNu(true, 'lyssnar')
      },
      onMessage: msg => {
        if (msg.source === 'user' && msg.message && !verktygAnropat) {
          borjaTanka()
          void korFraga(msg.message).finally(() => {
            if (gen === generation) tankeKlar()
          })
        }
      },
      onError: () => {
        // Avslutat samtal, till exempel när sidan lämnas, ska inte visa felbanner.
        if (!aktiv || gen !== generation || unmounted) return
        deps.onFel(ROST_TEXT.rostFel)
        void stoppa()
      },
      onDisconnect: () => {
        if (!aktiv || gen !== generation) return
        samtal = null
        verktygPagar = false
        visaNu(false, 'vila')
      },
    })

    if (gen !== generation || unmounted) {
      try { await conversation.endSession() } catch { /* redan stängd */ }
      return
    }

    senaste = null
    samtal = conversation
    // Hälsningen kan redan ha börjat medan sessionen kopplades upp.
    if (fas === 'kopplar') visaNu(true, 'lyssnar')
  }

  const vaxla = async () => {
    if (unmounted) return
    if (startar) return
    if (aktiv) {
      await stoppa()
      return
    }
    startar = true
    const gen = ++generation
    try {
      if (deps.elevenlabsPa()) {
        try {
          await startaElevenLabs(gen)
          return
        } catch {
          if (gen !== generation || unmounted) return
          startaKaskad()
          return
        }
      }
      startaKaskad()
    } catch (e) {
      if (gen !== generation || unmounted) return
      deps.onFel(e instanceof Error ? e.message : ROST_TEXT.rostFel)
      await stoppa()
    } finally {
      if (gen === generation) startar = false
    }
  }

  return {
    vaxla,
    stoppa,
    stoppaNu,
    unmount: async () => {
      unmounted = true
      await stoppa()
    },
    lage: () => ({ aktiv, fas }),
  }
}

export { THORKEL_ROST_FORSTA, THORKEL_ROST_PROMPT }
