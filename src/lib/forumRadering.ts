/**
 * Borttagning i forumet (2026-12-24). Används bara på servern, med admin-klienten.
 *
 * Varför: forum_threads och forum_posts har ingen delete-policy, och update-policyn gäller bara egna
 * rader. Användarens klient tog därför 0 rader utan att databasen gav något fel, och rutterna
 * svarade ok. Rätten kontrolleras i rutten med användarens egen klient. Här skrivs det, och varje
 * skrivning läser tillbaka raden: ingen rad är ett fel, aldrig ett ok.
 *
 * Ordningen: bilderna först, sedan en enda skrivning i databasen. Tar bilderna stopp är tråden
 * orörd och pekar fortfarande på dem, så nästa försök tar vid där det slutade.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { BORTTAGEN_TEXT, TOMD_TRAD } from './forumBorttagen'

type Db = Pick<SupabaseClient, 'from'>
type DbMedLagring = Pick<SupabaseClient, 'from' | 'storage'>
type Vanta = (ms: number) => Promise<void>
const vantaPaRiktigt: Vanta = ms => new Promise(r => setTimeout(r, ms))

const HINK = 'forum-images'
/** Notiser som leder till en tråd som inte finns kvar. */
const TRADNOTISER = ['forum_reply', 'forum_like', 'forum_mention', 'forum_best_answer', 'listing_saved']

export interface RaderbarTrad {
  id: string
  user_id: string | null
  body: string
  listing_data?: unknown
}
export interface RaderbartSvar {
  id: string
  thread_id: string
  user_id: string | null
  body: string
}

/** Vad som inte gick, så att rutten kan säga exakt hur det ligger till. */
export class RaderingStoppad extends Error {
  constructor(
    /** lasa: inget är ändrat. bilder: raden är kvar. skriva: raden är kvar. borta: någon annan hann före. */
    readonly steg: 'lasa' | 'bilder' | 'skriva' | 'borta',
    meddelande: string,
    readonly bilderBorta = false,
  ) {
    super(`${steg}: ${meddelande}`)
    this.name = 'RaderingStoppad'
  }
}

/**
 * Hur många svar som andra har skrivit och inte själva tagit bort. Även från raderade konton
 * (user_id är då null) och sådana som väntar på granskning. Kastar om antalet inte går att läsa.
 */
export async function raknaAndrasSvar(db: Db, tradId: string, agare: string | null): Promise<number> {
  let fraga = db.from('forum_posts').select('id', { count: 'exact', head: true })
    .eq('thread_id', tradId).eq('is_deleted', false)
  if (agare) fraga = fraga.or(`user_id.is.null,user_id.neq.${agare}`)
  const { count, error } = await fraga
  if (error || count === null) throw new Error(`svar: ${error?.message ?? 'inget antal'}`)
  return count
}

/** Personens egna uppladdade bilder i en text. Mappen är konto-id:t, så andras filer träffas aldrig. */
export function egnaBilder(text: string, agare: string | null): Map<string, string> {
  const ut = new Map<string, string>()
  if (!agare) return ut
  for (const m of text.matchAll(/https?:\/\/[^\s"\\\]]+?\/forum-images\/([0-9a-f-]{36})\/([\w-]+\.[a-z0-9]+)/gi)) {
    if (m[1]!.toLowerCase() === agare.toLowerCase()) ut.set(m[2]!, m[0])
  }
  return ut
}

/** Tar bort filerna och kontrollerar att de är borta. Tre försök. */
async function taBortFiler(db: DbMedLagring, agare: string, filer: string[], vanta: Vanta): Promise<void> {
  if (filer.length === 0) return
  const hink = db.storage.from(HINK)
  for (let forsok = 1; ; forsok++) {
    try {
      const { data, error } = await hink.remove(filer.map(f => `${agare}/${f}`))
      if (error) throw new Error(error.message)
      if ((data?.length ?? 0) < filer.length) {
        // Färre än väntat: antingen var de redan borta eller så ligger de kvar. Titta efter.
        for (const fil of filer) {
          const { data: kvar, error: listFel } = await hink.list(agare, { search: fil })
          if (listFel) throw new Error(listFel.message)
          if (kvar?.some(k => k.name === fil)) throw new Error('en fil ligger kvar')
        }
      }
      return
    } catch (fel) {
      if (forsok >= 3) throw new RaderingStoppad('bilder', fel instanceof Error ? fel.message : String(fel))
      await vanta(forsok * 500)
    }
  }
}

/** Samma bild kan ligga i en annan tråd eller ett annat svar av samma person. Då rörs den inte. */
async function anvandsPaAnnatStalle(
  db: Db, agare: string, fil: string, bort: { trad?: string; helaTraden?: boolean; svar?: string },
): Promise<boolean> {
  const monster = `%${fil}%`
  const tradar = () => {
    const f = db.from('forum_threads').select('id').eq('user_id', agare)
    return bort.trad ? f.neq('id', bort.trad) : f
  }
  let svar = db.from('forum_posts').select('id').eq('user_id', agare).eq('is_deleted', false).like('body', monster)
  if (bort.svar) svar = svar.neq('id', bort.svar)
  if (bort.trad && bort.helaTraden) svar = svar.neq('thread_id', bort.trad)
  const utfall = await Promise.all([
    tradar().like('body', monster).limit(1),
    tradar().like('listing_data->>images', monster).limit(1),
    svar.limit(1),
  ])
  for (const { data, error } of utfall) {
    if (error) throw new RaderingStoppad('lasa', error.message)
    if (data && data.length > 0) return true
  }
  return false
}

async function raderbara(
  db: Db, agare: string | null, bilder: Map<string, string>, bort: Parameters<typeof anvandsPaAnnatStalle>[3],
): Promise<Map<string, string>> {
  const ut = new Map<string, string>()
  for (const [fil, url] of bilder) {
    if (!(await anvandsPaAnnatStalle(db, agare!, fil, bort))) ut.set(fil, url)
  }
  return ut
}

export interface Tradutfall {
  /** borta: raden finns inte kvar. tomd: andras svar står kvar, resten är tömt. */
  utfall: 'borta' | 'tomd'
  /** Adresserna till bilderna som raderades, för att kunna tömma bildcachen. */
  bilder: string[]
}

/** Tar bort en tråd eller annons: helt om ingen annan har svarat, annars töms den. */
export async function taBortTrad(db: DbMedLagring, trad: RaderbarTrad, vanta: Vanta = vantaPaRiktigt): Promise<Tradutfall> {
  const agare = trad.user_id
  const andras = () => raknaAndrasSvar(db, trad.id, agare).catch((e: unknown) => {
    throw new RaderingStoppad('lasa', e instanceof Error ? e.message : String(e))
  })
  let hela = (await andras()) === 0

  // Tas hela tråden bort följer de egna svaren i den med, och då även deras bilder.
  let text = `${trad.body}\n${JSON.stringify(trad.listing_data ?? null)}`
  if (hela && agare) {
    const { data, error } = await db.from('forum_posts').select('body')
      .eq('thread_id', trad.id).eq('user_id', agare).limit(1000)
    if (error) throw new RaderingStoppad('lasa', error.message)
    for (const s of data ?? []) text += `\n${s.body as string}`
  }
  const bilder = await raderbara(db, agare, egnaBilder(text, agare), { trad: trad.id, helaTraden: hela })
  if (agare) await taBortFiler(db, agare, [...bilder.keys()], vanta)
  const bilderBorta = bilder.size > 0

  // Någon kan ha svarat medan bilderna togs bort. Det svaret får inte följa med.
  if (hela) {
    try { hela = (await andras()) === 0 } catch (e) {
      throw new RaderingStoppad('skriva', e instanceof Error ? e.message : String(e), bilderBorta)
    }
  }

  // Ägaren kontrolleras en gång till i själva skrivningen. Avsändaren tas bort även på en tömd
  // tråd, precis som när ett konto raderas.
  const tabell = db.from('forum_threads')
  const agarkolumn = agare ? 'user_id' : 'id' // raderat konto: ingen ägare att jämföra med
  const { data, error } = hela
    ? await tabell.delete().eq('id', trad.id).eq(agarkolumn, agare ?? trad.id).select('id')
    : await tabell.update({ ...TOMD_TRAD, user_id: null }).eq('id', trad.id).eq(agarkolumn, agare ?? trad.id).select('id')
  if (error) throw new RaderingStoppad('skriva', error.message, bilderBorta)
  if (!data?.length) throw new RaderingStoppad('borta', 'ingen rad')
  return { utfall: hela ? 'borta' : 'tomd', bilder: [...bilder.values()] }
}

/** Tar bort notiser som annars leder till en 404-sida. */
export async function taBortTradnotiser(db: Db, tradId: string): Promise<void> {
  const { error } = await db.from('notifications').delete().eq('reference_id', tradId).in('type', TRADNOTISER)
  if (error) throw new Error(`notiser: ${error.message}`)
}

/**
 * Tar bort ett svar. Raden ligger kvar som borttagen, men texten skrivs över: raden går att läsa
 * genom databasens öppna API även när sidan inte visar den. Svarar med bilderna som raderades.
 */
export async function taBortSvar(db: DbMedLagring, svar: RaderbartSvar, vanta: Vanta = vantaPaRiktigt): Promise<string[]> {
  const bilder = await raderbara(db, svar.user_id, egnaBilder(svar.body, svar.user_id), { svar: svar.id })
  if (svar.user_id) await taBortFiler(db, svar.user_id, [...bilder.keys()], vanta)
  const { data, error } = await db.from('forum_posts').update({ is_deleted: true, body: BORTTAGEN_TEXT })
    .eq('id', svar.id).eq('is_deleted', false).select('id')
  if (error) throw new RaderingStoppad('skriva', error.message, bilder.size > 0)
  if (!data?.length) throw new RaderingStoppad('borta', 'ingen rad')
  return [...bilder.values()]
}

/**
 * Räknar om trådens antal svar och senaste svar efter en borttagning eller ett godkännande.
 * Databasen räknar bara upp, när ett svar skrivs. Var svaret trådens bästa svar släpps markeringen.
 */
export async function raknaOmTrad(db: Db, tradId: string): Promise<void> {
  const [svar, trad] = await Promise.all([
    db.from('forum_posts').select('id, created_at, user_id', { count: 'exact' })
      .eq('thread_id', tradId).eq('is_deleted', false).eq('in_spam_queue', false)
      .order('created_at', { ascending: false }).limit(1),
    db.from('forum_threads').select('created_at, best_post_id').eq('id', tradId).maybeSingle(),
  ])
  if (svar.error || trad.error) throw new Error(`räkna om: ${(svar.error ?? trad.error)!.message}`)
  if (!trad.data) return
  const senast = svar.data?.[0]
  const rad: Record<string, unknown> = {
    reply_count: svar.count ?? 0,
    last_reply_at: senast?.created_at ?? trad.data.created_at,
    last_reply_user_id: senast?.user_id ?? null,
  }
  if (trad.data.best_post_id) {
    const { data: basta, error } = await db.from('forum_posts').select('is_deleted').eq('id', trad.data.best_post_id).maybeSingle()
    if (error) throw new Error(`räkna om: ${error.message}`)
    if (!basta || basta.is_deleted) Object.assign(rad, { best_post_id: null, is_solved: false })
  }
  const { error } = await db.from('forum_threads').update(rad).eq('id', tradId)
  if (error) throw new Error(`räkna om: ${error.message}`)
}
