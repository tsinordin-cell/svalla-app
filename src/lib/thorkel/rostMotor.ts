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
}

export type RostMotor = {
  vaxla: () => Promise<void>
  stoppa: () => Promise<void>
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

  const hamtaTal = deps.hamtaTal ?? hamtaTaligenkanning

  const sattLage = (nastaAktiv: boolean, nastaFas: RostFas) => {
    aktiv = nastaAktiv
    fas = nastaFas
    if (!unmounted) deps.onLage({ aktiv, fas })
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
    try { rec?.stop() } catch { /* redan stoppad */ }
    rec = null
  }

  const stoppa = async () => {
    generation += 1
    startar = false
    bearbetar = false
    stoppaRec()
    const oppet = samtal
    samtal = null
    sattLage(false, 'vila')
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
    sattLage(true, 'kopplar')
    const token = await deps.hamtaToken()
    if (gen !== generation || unmounted) return
    if (!token.ok) throw new Error(token.fel || ROST_TEXT.rostFel)
    if (!token.conversationToken && !token.signedUrl) throw new Error(ROST_TEXT.rostFel)

    let verktygAnropat = false
    const conversation = await deps.startaSamtal({
      conversationToken: token.conversationToken,
      signedUrl: token.signedUrl,
      voiceId: token.voiceId,
      fragaThorkel: async (fraga: string) => {
        verktygAnropat = true
        sattLage(true, 'tanker')
        const svar = await korFraga(fraga)
        sattLage(true, 'pratar')
        return talbarText(svar ?? '')
      },
      onModeChange: mode => {
        if (!aktiv || gen !== generation) return
        if (mode === 'listening') {
          verktygAnropat = false
          senaste = null
        }
        sattLage(true, mode === 'speaking' ? 'pratar' : 'lyssnar')
      },
      onMessage: msg => {
        if (msg.source === 'user' && msg.message && !verktygAnropat) {
          verktygAnropat = true
          sattLage(true, 'tanker')
          void korFraga(msg.message).then(() => {
            if (aktiv && gen === generation) sattLage(true, 'pratar')
          })
        }
      },
      onError: () => {
        deps.onFel(ROST_TEXT.rostFel)
        void stoppa()
      },
      onDisconnect: () => {
        if (!aktiv || gen !== generation) return
        samtal = null
        sattLage(false, 'vila')
      },
    })

    if (gen !== generation || unmounted) {
      try { await conversation.endSession() } catch { /* redan stängd */ }
      return
    }

    senaste = null
    samtal = conversation
    sattLage(true, 'lyssnar')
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
    unmount: async () => {
      unmounted = true
      await stoppa()
    },
    lage: () => ({ aktiv, fas }),
  }
}

export { THORKEL_ROST_FORSTA, THORKEL_ROST_PROMPT }
