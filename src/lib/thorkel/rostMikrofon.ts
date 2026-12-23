/**
 * Håller koll på mikrofonströmmar som röstläget öppnar.
 * ElevenLabs släpper spåren först efter ett await i endSession. På iOS
 * kan sidan frysas innan det hinner köras, så vi stoppar spåren själva
 * och synkront när användaren lämnar sidan.
 */

export type RostGetUserMedia = (constraints?: MediaStreamConstraints) => Promise<MediaStream>

export type RostMediaDevices = {
  getUserMedia: RostGetUserMedia
}

function sidanArDoldNu(): boolean {
  if (typeof document === 'undefined') return false
  return document.visibilityState === 'hidden' || document.hidden === true
}

const strommar = new Set<MediaStream>()
let original: RostGetUserMedia | null = null
let anrop: RostGetUserMedia | null = null
let mal: RostMediaDevices | null = null

function hamtaMediaDevices(): RostMediaDevices | null {
  if (typeof navigator === 'undefined') return null
  const devices = navigator.mediaDevices
  if (!devices?.getUserMedia) return null
  return devices
}

function sparaStrom(stream: MediaStream) {
  strommar.add(stream)
  for (const spar of stream.getTracks()) {
    spar.addEventListener('ended', () => {
      if (stream.getTracks().every(t => t.readyState === 'ended')) strommar.delete(stream)
    })
  }
}

/** Börja spara strömmar från getUserMedia. Anropas när röstläget kan starta. */
export function bevakaRostMikrofon(devices: RostMediaDevices | null = hamtaMediaDevices()): void {
  if (!devices || original) return
  mal = devices
  original = devices.getUserMedia
  anrop = original.bind(devices)
  devices.getUserMedia = (constraints) => anrop!(constraints).then(stream => {
    sparaStrom(stream)
    // hann sidan lämnas medan tillståndsfrågan eller uppkopplingen pågick
    if (sidanArDoldNu()) slappRostMikrofon()
    return stream
  })
}

/** Stoppar alla sparade mikrofonspår. Måste kunna köras synkront i visibilitychange. */
export function slappRostMikrofon(): void {
  for (const stream of strommar) {
    for (const spar of stream.getTracks()) {
      try { spar.stop() } catch { /* redan stoppad */ }
    }
  }
  strommar.clear()
}

/** Släpper mikrofonen och lämnar tillbaka webbläsarens getUserMedia. */
export function slutaBevakaRostMikrofon(): void {
  slappRostMikrofon()
  if (original && mal) mal.getUserMedia = original
  original = null
  anrop = null
  mal = null
}

/** Bara för tester: hur många strömmar som fortfarande bevakas. */
export function rostMikrofonAntal(): number {
  return strommar.size
}
