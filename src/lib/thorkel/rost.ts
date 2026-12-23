/**
 * Thorkels röstläge: texter, uppläsning och samtalsinstruktion.
 * Svaren kommer alltid från Thorkels egen motor. ElevenLabs eller webbläsaren
 * sköter bara talet in och rösten ut.
 */

export const ROST_TEXT = {
  knapp: 'Prata med Thorkel',
  avsluta: 'Avsluta röstläget',
  skriv: 'Skriv i stället',
  lyssnar: 'Lyssnar',
  tanker: 'Thorkel tänker',
  pratar: 'Thorkel pratar',
  kopplar: 'Kopplar upp röstläget',
  fraga: 'Fråga Thorkel',
  mikrofonAv: 'Mikrofonen är avstängd. Skriv frågan i rutan.',
  saknarTal: 'Webbläsaren kan inte lyssna. Skriv frågan i rutan.',
  rostFel: 'Röstläget kunde inte startas. Du kan fortsätta med text.',
  forhandsvisning: 'Röstläget körs med webbläsarens tal tills ElevenLabs är inkopplat.',
} as const

export function rostLageText(fas: 'vila' | 'kopplar' | 'lyssnar' | 'tanker' | 'pratar'): string {
  if (fas === 'kopplar') return ROST_TEXT.kopplar
  if (fas === 'tanker') return ROST_TEXT.tanker
  if (fas === 'pratar') return ROST_TEXT.pratar
  if (fas === 'lyssnar') return ROST_TEXT.lyssnar
  return ROST_TEXT.fraga
}

export const THORKEL_ROST_FORSTA = 'Hej. Thorkel här. Vad vill du göra i skärgården?'

/** Instruktion till röstagenten. Thorkels fakta kommer bara från verktyget. */
export const THORKEL_ROST_PROMPT = `Du är Thorkel, Svallas AI-guide som pratar som en skeppare från Möja.
Du är en AI. Låtsas aldrig vara en människa.
Prata kort svenska.

När besökaren frågar något ska du alltid anropa verktyget fraga_thorkel med frågan.
Säg bara det verktyget returnerar. Lägg inte till fakta.
Hitta aldrig på öppettider, priser, båttider eller väder.

Om verktyget nämner platser syns klickbara platskort på skärmen.
Håll det talade svaret kort. En till tre meningar räcker när korten redan syns.`

const STRECK = /[\u2013\u2014]/

/** Tar bort markdown så uppläsningen inte läser länkar och stjärnor. */
export function talbarText(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function rostTexterUtanStreck(): boolean {
  const alla = [
    ...Object.values(ROST_TEXT),
    THORKEL_ROST_FORSTA,
    THORKEL_ROST_PROMPT,
  ]
  return alla.every(t => !STRECK.test(t))
}

export type GuideStromSvar = {
  content: string
  followUps: string[]
  planData: unknown
  transitData: unknown
  platskort: unknown[]
  fel?: string
}

/** Läser Thorkels SSE-svar till ett färdigt meddelande. */
export async function lasGuideStrom(res: Response): Promise<GuideStromSvar> {
  if (!res.body) return { content: '', followUps: [], planData: null, transitData: null, platskort: [], fel: 'tomt svar' }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let accText = ''
  let followUps: string[] = []
  let planData: unknown = null
  let transitData: unknown = null
  let platskort: unknown[] = []
  let fel: string | undefined
  let fick = false

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      try {
        const event = JSON.parse(line.slice(6)) as {
          t?: string
          done?: boolean
          fel?: string
          followUps?: string[]
          planData?: unknown
          transitData?: unknown
          platskort?: unknown[]
        }
        if (event.fel !== undefined) {
          fick = true
          fel = event.fel
        } else if (event.t !== undefined) {
          fick = true
          accText += event.t
        } else if (event.done) {
          fick = true
          followUps = event.followUps ?? []
          planData = event.planData ?? null
          transitData = event.transitData ?? null
          platskort = Array.isArray(event.platskort) ? event.platskort : []
        }
      } catch { /* hoppa över trasig rad */ }
    }
  }

  if (!fick) return { content: '', followUps: [], planData: null, transitData: null, platskort: [], fel: 'tomt svar' }
  return { content: accText, followUps, planData, transitData, platskort, fel }
}

export type TaligenkanningFel = { error?: string }

export type Taligenkanning = {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: ((ev: TaligenkanningFel) => void) | null
  start: () => void
  stop: () => void
}

/** Mikrofonen är nekad eller blockerad. Då ska lyssningen inte startas om. */
export function arMikrofonNekad(fel: string | undefined): boolean {
  return fel === 'not-allowed' || fel === 'service-not-allowed'
}

export type TaligenkanningKonstruktor = new () => Taligenkanning

export function hamtaTaligenkanning(): TaligenkanningKonstruktor | null {
  if (typeof window === 'undefined') return null
  const w = window as Window & {
    SpeechRecognition?: TaligenkanningKonstruktor
    webkitSpeechRecognition?: TaligenkanningKonstruktor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}
