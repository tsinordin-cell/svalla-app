import type { CSSProperties } from 'react'

/**
 * En rubrikstil för alla delar av ruttsidan (lugnare ruttsida 2026-12-10).
 * Samma stil som "Öar längs rutten" hade sedan tidigare, nu även för restid,
 * vind och stopp, så sidan läses som en helhet.
 */
export const RUBRIK: CSSProperties = {
  // Samma rakt skurna typsnitt som "Planerad rutt" i sidhuvudet. Rubrikerna
  // får annars Playfair globalt, som blir svårläst i 12 px versaler.
  fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', system-ui, Helvetica, Arial, sans-serif",
  fontVariantNumeric: 'lining-nums',
  fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase',
  color: 'var(--sea)', margin: '0 0 10px',
}

/** Avstånd mellan sidans delar */
export const DEL_AVSTAND = 28
