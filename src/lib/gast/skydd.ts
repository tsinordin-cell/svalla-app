/**
 * Skyddstext hämtas bara när den står i den verifierade platsbeskrivningen.
 * Boten räknar inte själv ut lä från vindriktning.
 */

const SKYDD_RE = /skyddad|i lä|alla vindar|lä för|lähamn|vindskydd/i

export function skyddstextFranBeskrivning(beskrivning: string | null): string | null {
  if (!beskrivning) return null
  const meningar = beskrivning.split(/(?<=[.!?])\s+/)
  const traff = meningar.find(m => SKYDD_RE.test(m))
  if (!traff) return null
  return traff.trim()
}
