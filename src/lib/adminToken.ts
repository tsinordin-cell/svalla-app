/**
 * adminToken.ts
 * Edge-compatible HMAC helper för admin-cookie.
 *
 * Cookievärdet är "<utfärdat i ms>.<HMAC-SHA256(ADMIN_PASSWORD, 'svalla-admin-v2:<utfärdat>')>".
 * Utan att känna till lösenordet går det inte att beräkna rätt token,
 * även om man vet cookie-namnet och har sett källkoden.
 *
 * 2026-11-28: tidsstämpeln gör att servern själv avvisar kakor som är äldre
 * än ADMIN_TOKEN_MAX_AGE_MS. Förut var värdet samma för evigt tills lösenordet
 * byttes (granskningskort 49b365b2). Gamla kakor utan tidsstämpel avvisas, så
 * alla admin loggas ut en gång när det här går live.
 */

const MSG_PREFIX = 'svalla-admin-v2:'

/** Hur länge en admin-inloggning gäller: 7 dagar. */
export const ADMIN_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

async function importKey(password: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  )
}

async function signera(password: string, utfardat: number): Promise<string> {
  const key = await importKey(password)
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(MSG_PREFIX + utfardat))
  return Array.from(new Uint8Array(sig))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

/** Beräknar cookie-värdet för ett lösenord, utfärdat nu (eller vid `utfardat`). */
export async function computeAdminToken(password: string, utfardat: number = Date.now()): Promise<string> {
  const t = Math.floor(utfardat)
  return `${t}.${await signera(password, t)}`
}

/**
 * Konstant-tids jämförelse av signaturen. Returnerar true bara om token är
 * signerad med lösenordet och inte är äldre än ADMIN_TOKEN_MAX_AGE_MS.
 */
export async function verifyAdminToken(
  token: string,
  password: string,
  nu: number = Date.now(),
): Promise<boolean> {
  if (!token || !password) return false
  const punkt = token.indexOf('.')
  if (punkt <= 0) return false
  const tidText = token.slice(0, punkt)
  if (!/^\d{1,16}$/.test(tidText)) return false
  const utfardat = Number(tidText)
  // Framtida tidsstämpel (mer än 5 min klockskillnad) eller för gammal: nej.
  if (utfardat > nu + 5 * 60 * 1000) return false
  if (nu - utfardat > ADMIN_TOKEN_MAX_AGE_MS) return false
  const sig = token.slice(punkt + 1)
  const expected = await signera(password, utfardat)
  if (expected.length !== sig.length) return false
  let mismatch = 0
  for (let i = 0; i < expected.length; i++) {
    mismatch |= expected.charCodeAt(i) ^ sig.charCodeAt(i)
  }
  return mismatch === 0
}
