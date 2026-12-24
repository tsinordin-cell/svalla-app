/**
 * Städning av personuppgifter när ett konto raderas.
 *
 * Anropas från POST /api/account/delete. Varje steg är eget: ett fel
 * rapporteras och nästa steg körs ändå, så att kontot fortfarande kan tas bort.
 *
 * PostHog anropas bara när POSTHOG_PERSONAL_API_KEY och POSTHOG_PROJECT_ID
 * båda finns. Saknas någon av dem hoppas steget över. Svalla anropar inte
 * identify(), så personen hos PostHog är i regel inte kopplad till kontot.
 * Texten till användaren lovar därför inte att PostHog-personen tas bort.
 */
import * as Sentry from '@sentry/nextjs'
import { logger } from '@/lib/logger'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** Supabase Storage listar högst 1000 objekt per anrop. */
const SIDA = 1000
const MAX_SIDOR = 50
/** Mejlloggen används för dubblettkoll i några dagar, inte i åratal. */
export const MEJLLOGG_MANADER = 12
const POSTHOG_VARDSKAP = 'https://us.posthog.com'

export interface RaderingsDb {
  from(tabell: string): {
    delete(): {
      eq(kolumn: string, varde: string): PromiseLike<{ error: { message: string } | null }>
    }
    update(rad: Record<string, unknown>): {
      eq(kolumn: string, varde: string): PromiseLike<{ error: { message: string } | null }>
    }
    select(kolumner: string): {
      eq(kolumn: string, varde: string): PromiseLike<{
        data: Record<string, unknown>[] | null
        error: { message: string } | null
      }>
    }
  }
  storage: {
    from(hink: string): {
      list(
        mapp: string,
        opts?: { limit?: number; offset?: number; search?: string },
      ): PromiseLike<{
        data: { name: string }[] | null
        error: { message: string } | null
      }>
      remove(sokvagar: string[]): PromiseLike<{ error: { message: string } | null }>
    }
  }
}

export interface MejlloggRensning {
  from(tabell: string): {
    delete(): {
      lt(kolumn: string, varde: string): PromiseLike<{ error: { message: string } | null }>
    }
  }
}

/** Tabellen eller kolumnen finns inte. Då är det inget att städa, inte ett fel. */
function saknas(meddelande: string): boolean {
  return /does not exist|schema cache|could not find the table/i.test(meddelande)
}

/** Adressen som den står, och i gemener om de skiljer sig. Tomt om det inte är en adress. */
export function epostAdresser(email: string | null | undefined): string[] {
  if (!email) return []
  const trim = email.trim()
  if (!trim.includes('@')) return []
  const lower = trim.toLowerCase()
  return trim === lower ? [trim] : [trim, lower]
}

async function raderaDar(
  db: RaderingsDb,
  tabell: string,
  kolumn: string,
  varde: string,
): Promise<void> {
  const { error } = await db.from(tabell).delete().eq(kolumn, varde)
  if (error && !saknas(error.message)) throw new Error(`${tabell} ${kolumn}: ${error.message}`)
}

async function anonymisera(
  db: RaderingsDb,
  tabell: string,
  kolumn: string,
  varde: string,
  rad: Record<string, unknown>,
): Promise<void> {
  const { error } = await db.from(tabell).update(rad).eq(kolumn, varde)
  if (error && !saknas(error.message)) throw new Error(`${tabell} ${kolumn}: ${error.message}`)
}

/** Kör alla försök. Kastar först när alla är gjorda, om något misslyckades. */
async function alla(steg: Array<() => Promise<void>>): Promise<void> {
  const fel: string[] = []
  for (const kor of steg) {
    try {
      await kor()
    } catch (e) {
      fel.push(e instanceof Error ? e.message : String(e))
    }
  }
  if (fel.length > 0) throw new Error(fel.join('; '))
}

async function raderaAdresser(
  db: RaderingsDb,
  tabell: string,
  kolumn: string,
  adresser: string[],
): Promise<void> {
  if (adresser.length === 0) return
  await alla(adresser.map(adress => () => raderaDar(db, tabell, kolumn, adress)))
}

/** Raderar mejlloggens rader för kontot och för adressen. */
export async function raderaEpostlogg(
  db: RaderingsDb,
  userId: string,
  email: string | null | undefined,
): Promise<void> {
  await alla([
    () => raderaDar(db, 'email_log', 'user_id', userId),
    ...epostAdresser(email).map(adress => () => raderaDar(db, 'email_log', 'email', adress)),
  ])
}

/** Tar bort adressen ur nyhetsbrevslistan, både via konto och via adress. */
export async function taBortPrenumerant(
  db: RaderingsDb,
  userId: string,
  email: string | null | undefined,
): Promise<void> {
  await alla([
    () => raderaDar(db, 'email_subscribers', 'user_id', userId),
    ...epostAdresser(email).map(adress => () => raderaDar(db, 'email_subscribers', 'email', adress)),
  ])
}

/**
 * Ägarens bidrag (namn, e-post, text, bilder) har ingen user_id.
 * Träffar adressen kontots adress tas raden och bildmappen bort.
 */
async function taBortAgarBidrag(db: RaderingsDb, adresser: string[]): Promise<void> {
  if (adresser.length === 0) return
  const ids = new Set<string>()
  for (const adress of adresser) {
    const { data, error } = await db.from('agar_bidrag').select('id').eq('epost', adress)
    if (error) {
      if (saknas(error.message)) return
      throw new Error(`agar_bidrag: ${error.message}`)
    }
    for (const rad of data ?? []) {
      if (typeof rad.id === 'string' && UUID.test(rad.id)) ids.add(rad.id)
    }
  }
  const fel: string[] = []
  for (const id of ids) {
    try {
      await raderaLagringsmapp(db, 'agar-bidrag', id)
    } catch (e) {
      fel.push(e instanceof Error ? e.message : String(e))
    }
    try {
      await raderaDar(db, 'agar_bidrag', 'id', id)
    } catch (e) {
      fel.push(e instanceof Error ? e.message : String(e))
    }
  }
  if (fel.length > 0) throw new Error(fel.join('; '))
}

/**
 * Tar bort filerna i en mapp i en Storage-hink.
 * Listar allt först, så att borttagningen inte förskjuter nästa sida.
 */
export async function raderaLagringsmapp(
  db: RaderingsDb,
  hink: string,
  mapp: string,
): Promise<void> {
  if (!mapp || mapp.startsWith('/') || mapp.includes('..') || mapp.endsWith('/')) {
    throw new Error(`ogiltig sökväg i ${hink}`)
  }
  const storage = db.storage.from(hink)
  const namn: string[] = []
  for (let sida = 0; sida < MAX_SIDOR; sida++) {
    const { data, error } = await storage.list(mapp, { limit: SIDA, offset: sida * SIDA })
    if (error) throw new Error(`${hink} lista: ${error.message}`)
    for (const fil of data ?? []) {
      if (fil.name && fil.name !== '.' && !fil.name.includes('/')) namn.push(fil.name)
    }
    if (!data || data.length < SIDA) break
    if (sida === MAX_SIDOR - 1) throw new Error(`${hink} lista: för många filer`)
  }

  const fel: string[] = []
  for (let i = 0; i < namn.length; i += SIDA) {
    const sokvagar = namn.slice(i, i + SIDA).map(n => `${mapp}/${n}`)
    try {
      const { error } = await storage.remove(sokvagar)
      if (error) fel.push(error.message)
    } catch (e) {
      fel.push(e instanceof Error ? e.message : String(e))
    }
  }
  if (fel.length > 0) throw new Error(`${hink} bort: ${fel.join('; ')}`)
}

/**
 * Tar bort användarens filer i en gemensam mapp, där filnamnet börjar med konto-id:t:
 * profilbilden och turbilderna (lib/sparaProfilbild.ts, lib/turbildNamn.ts).
 *
 * Storage svarar med högst 100 filer om inget annat sägs, och ett nekat anrop kastar inte av
 * sig självt. Därför listas mappen om tills den är tom, så att "borttaget" är kontrollerat.
 */
export async function taBortEgnaFiler(db: Pick<RaderingsDb, 'storage'>, hink: string, mapp: string, userId: string): Promise<void> {
  // Ett tomt eller trasigt id skulle annars kunna träffa andras filer.
  if (!UUID.test(userId)) throw new Error('ogiltigt användar-id')
  const storage = db.storage.from(hink)
  let forra = ''
  for (let varv = 0; varv < MAX_SIDOR; varv++) {
    const { data, error } = await storage.list(mapp, { limit: SIDA, search: userId })
    if (error) throw new Error(`${hink} lista: ${error.message}`)
    const egna = (data ?? []).map(f => f.name).filter(n => n.startsWith(userId))
    if (egna.length === 0) return
    if (egna[0] === forra) throw new Error(`${hink} bort: filer ligger kvar`)
    forra = egna[0]!
    const { error: fel } = await storage.remove(egna.map(n => (mapp ? `${mapp}/${n}` : n)))
    if (fel) throw new Error(`${hink} bort: ${fel.message}`)
  }
  throw new Error(`${hink}: för många filer`)
}

/**
 * Alla publika bilder personen har laddat upp. Körs innan något annat raderas: går en bild
 * inte att ta bort finns kontot kvar och personen kan försöka igen (2026-12-24). Varje plats
 * får tre försök och ett fel på en stoppar inte de andra. Svarar med platserna som inte gick.
 */
export async function raderaPublikaBilder(
  db: RaderingsDb,
  userId: string,
  vidFel: (steg: string, fel: unknown) => void,
  vanta: (ms: number) => Promise<void> = ms => new Promise(r => setTimeout(r, ms)),
): Promise<string[]> {
  const platser: [string, () => Promise<void>][] = [
    ['profilbild', () => taBortEgnaFiler(db, 'images', 'avatars', userId)],
    ['turbilder', () => taBortEgnaFiler(db, 'trips', '', userId)],
    ['forumbilder', async () => {
      if (!UUID.test(userId)) throw new Error('ogiltigt användar-id')
      await raderaLagringsmapp(db, 'forum-images', userId)
    }],
  ]
  const kvar: string[] = []
  for (const [namn, kor] of platser) {
    for (let forsok = 1; ; forsok++) {
      try { await kor(); break } catch (fel) {
        if (forsok < 3) { await vanta(forsok * 500); continue }
        kvar.push(namn)
        vidFel(namn, fel)
        break
      }
    }
  }
  return kvar
}

/**
 * Tar bort personen hos PostHog om en personlig nyckel och ett projekt-id
 * är satta. Annars gör den ingenting. Skickar bara konto-id, aldrig e-post.
 */
type PostHogEnv = {
  POSTHOG_PERSONAL_API_KEY?: string
  POSTHOG_PROJECT_ID?: string
  POSTHOG_API_HOST?: string
  [nyckel: string]: string | undefined
}

export async function raderaPostHogPerson(
  userId: string,
  env: PostHogEnv = process.env,
  hamta: (url: string, init?: RequestInit) => Promise<Response> = fetch,
): Promise<'hoppad' | 'skickad'> {
  const nyckel = env.POSTHOG_PERSONAL_API_KEY?.trim() ?? ''
  const projekt = env.POSTHOG_PROJECT_ID?.trim() ?? ''
  if (!nyckel || !projekt) return 'hoppad'
  if (!UUID.test(userId)) throw new Error('ogiltigt användar-id')
  if (!/^[\w-]+$/.test(projekt)) throw new Error('ogiltigt posthog-projekt')
  const host = (env.POSTHOG_API_HOST?.trim() || POSTHOG_VARDSKAP).replace(/\/$/, '')
  if (!host.startsWith('https://')) throw new Error('ogiltig posthog-adress')
  const res = await hamta(`${host}/api/projects/${encodeURIComponent(projekt)}/persons/bulk_delete/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${nyckel}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ distinct_ids: [userId] }),
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`posthog svarade ${res.status}`)
  return 'skickad'
}

/** Tidpunkt: rader i email_log äldre än så här får tas bort. */
export function mejlloggAldreAn(nu: Date, manader = MEJLLOGG_MANADER): string {
  if (!Number.isFinite(nu.getTime())) throw new Error('ogiltigt datum')
  const d = new Date(nu.getTime())
  d.setUTCMonth(d.getUTCMonth() - manader)
  return d.toISOString()
}

/** Tar bort mejllogg äldre än ett år. Anropas av den dagliga mejlkronan. */
export async function rensaGammalMejllogg(db: MejlloggRensning, nu: Date = new Date()): Promise<string> {
  const grans = mejlloggAldreAn(nu)
  const { error } = await db.from('email_log').delete().lt('sent_at', grans)
  if (error) throw new Error(error.message)
  return grans
}

/** Bekräftelsemejlet. Inget tankstreck: texten ska säga vad som faktiskt händer. */
export function raderingsbekraftelse(): { subject: string; text: string } {
  return {
    subject: 'Ditt Svallakonto har raderats',
    text: [
      'Hej,',
      '',
      'Ditt Svallakonto är raderat. Det går inte att ångra.',
      '',
      'Vi har tagit bort profilen, turerna med GPS och turbilder, profilbilden, forumbilderna, Loppisannonserna, meddelandena, mejlloggen och nyhetsbrevet.',
      '',
      'Det här kan ligga kvar, utan ditt namn:',
      'Forumtexter visas som [Borttaget av användare], så att andras svar fortfarande hör ihop.',
      'Foton du lagt på en plats kan ligga kvar där.',
      'Besöksstatistik kan ligga kvar utan konto, webbläsare eller session. Vilket land besöket kom från kan finnas kvar. Hos PostHog är statistiken anonym och inte kopplad till din e-post.',
      'Feedback du skickat kan ligga kvar, utan koppling till kontot.',
      'Har du avregistrerat mejl sparas adressen, så att vi inte mejlar igen.',
      'Stripe behåller kunduppgiften. En pågående betalning avslutas.',
      'En anmäld kopia av ett meddelande eller en bild kan ligga kvar en tid, som underlag.',
      'Säkerhetskopior kan finnas kvar en tid.',
      '',
      'Tack för tiden hos oss. Du är välkommen tillbaka när du vill.',
      '',
      'Svalla',
    ].join('\n'),
  }
}

export interface StadSteg {
  namn: string
  kor: () => Promise<void>
}

/**
 * Det som user_id-listan i raderingsrutten inte träffar.
 * Forum-bilder ligger i forum-images/{konto}. Hinken trip-images finns
 * inte i Storage (kontrollerat 2026-11-29), så den städas inte.
 */
export function personuppgiftssteg(
  db: RaderingsDb,
  userId: string,
  email: string | null | undefined,
): StadSteg[] {
  const adresser = epostAdresser(email)
  const steg: StadSteg[] = [
    { namn: 'email_log', kor: () => raderaEpostlogg(db, userId, email) },
    { namn: 'email_subscribers', kor: () => taBortPrenumerant(db, userId, email) },
    { namn: 'partner_inquiries', kor: () => raderaAdresser(db, 'partner_inquiries', 'email', adresser) },
    { namn: 'business_leads', kor: () => raderaAdresser(db, 'business_leads', 'contact_email', adresser) },
    { namn: 'agar_bidrag', kor: () => taBortAgarBidrag(db, adresser) },
    {
      namn: 'reports',
      kor: () => alla([
        () => raderaDar(db, 'reports', 'reporter_id', userId),
        () => anonymisera(db, 'reports', 'reviewed_by', userId, { reviewed_by: null }),
      ]),
    },
    {
      namn: 'trip_tags',
      kor: () => alla([
        () => raderaDar(db, 'trip_tags', 'tagged_user_id', userId),
        () => anonymisera(db, 'trip_tags', 'tagged_by_user_id', userId, { tagged_by_user_id: null }),
      ]),
    },
    { namn: 'push_log', kor: () => raderaDar(db, 'push_log', 'target_user_id', userId) },
    {
      namn: 'analytics_events',
      kor: () => anonymisera(db, 'analytics_events', 'user_id', userId, {
        user_id: null,
        session_id: null,
        user_agent: null,
        referer: null,
        props: {},
      }),
    },
    {
      namn: 'place_photos',
      kor: () => anonymisera(db, 'place_photos', 'uploaded_by', userId, {
        uploaded_by: null,
        credit: null,
      }),
    },
    {
      namn: 'site_feedback',
      kor: () => alla([
        () => anonymisera(db, 'site_feedback', 'user_id', userId, { user_id: null }),
        () => anonymisera(db, 'site_feedback', 'resolved_by', userId, { resolved_by: null }),
      ]),
    },
    {
      namn: 'route_feedback',
      kor: () => anonymisera(db, 'route_feedback', 'user_id', userId, { user_id: null }),
    },
    {
      namn: 'affiliate_clicks',
      kor: () => anonymisera(db, 'affiliate_clicks', 'user_id', userId, {
        user_id: null,
        user_agent: null,
        ip_hash: null,
        source_url: null,
      }),
    },
    {
      namn: 'articles',
      kor: () => anonymisera(db, 'articles', 'author_id', userId, {
        author_id: null,
        author_name: null,
      }),
    },
    {
      namn: 'restaurants',
      kor: () => anonymisera(db, 'restaurants', 'verified_by', userId, { verified_by: null }),
    },
  ]
  if (!UUID.test(userId)) {
    steg.push({
      namn: 'lagring',
      kor: async () => { throw new Error('ogiltigt användar-id') },
    })
    return steg
  }
  steg.push(
    { namn: 'forum-images', kor: () => raderaLagringsmapp(db, 'forum-images', userId) },
    { namn: 'posthog', kor: async () => { await raderaPostHogPerson(userId) } },
  )
  return steg
}

/** Kör varje steg. Ett fel anropas via vidFel och stoppar inte de andra. */
export async function stadaPersonuppgifter(
  db: RaderingsDb,
  userId: string,
  email: string | null | undefined,
  vidFel: (steg: string, fel: unknown) => void,
): Promise<void> {
  for (const steg of personuppgiftssteg(db, userId, email)) {
    try {
      await steg.kor()
    } catch (fel) {
      try { vidFel(steg.namn, fel) } catch { /* rapporten får inte stoppa nästa steg */ }
    }
  }
}

/** Loggar ett städningsfel till stdout och till Sentry. Utan e-postadress. */
export function rapporteraRaderingsfel(steg: string, fel: unknown, userId: string): void {
  const meddelande = fel instanceof Error ? fel.message : String(fel)
  logger.error('account-delete', `${steg} cleanup failed`, { e: meddelande, userId })
  const err = fel instanceof Error ? fel : new Error(meddelande)
  Sentry.captureException(err, {
    tags: { scope: 'account-delete', steg },
    extra: { userId },
  })
}
