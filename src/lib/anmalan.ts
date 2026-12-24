/**
 * Anmälningar: mejlet till admin, och anmälan av trådar och svar i forumet (2026-12-24).
 * Används bara på servern.
 *
 * Databasen tar emot anmälningar av trådar men inte av enskilda svar, och en person kan bara ha en
 * anmälan per tråd. Därför hör anmälan av ett svar till tråden, och noteringen börjar med vilket svar
 * det gäller: [svar:id]. Anmäler samma person ett svar till läggs det till i samma anmälan.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { sendAdminEmail } from './email'
import { REASON_LABELS, createReport, type ReportReason } from './moderation'

const MAX_NOTERING = 500
const HELA = '[tråden]'
const SVAR = /\[svar:([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\]/gi

/** Svaren som en notering pekar ut, och noteringen utan märkena. */
export function lasNotering(notering: string | null | undefined): { svar: string[]; text: string } {
  const n = notering ?? ''
  return {
    svar: [...new Set([...n.matchAll(SVAR)].map(m => m[1]!.toLowerCase()))],
    text: n.replace(SVAR, '').replaceAll(HELA, 'Hela tråden:').replace(/[ \t]+/g, ' ').split('\n').map(r => r.trim()).filter(Boolean).join('\n'),
  }
}

type Utfall = { id: string } | { redan: true } | { fel: string; status: number }

export async function anmalIForumet(
  /** Personens egen klient: den ser bara publicerade inlägg och sina egna. */
  egen: SupabaseClient,
  /** Serverns klient, för att lägga till ett svar i en anmälan som redan finns. */
  tjanst: Pick<SupabaseClient, 'from'>,
  vem: string,
  a: { typ: 'forum_thread' | 'forum_post'; id: string; anledning: ReportReason; notering?: string },
): Promise<Utfall> {
  const arSvar = a.typ === 'forum_post'
  const { data: rad, error } = arSvar
    ? await egen.from('forum_posts').select('id, user_id, thread_id').eq('id', a.id).eq('is_deleted', false).eq('in_spam_queue', false).maybeSingle()
    : await egen.from('forum_threads').select('id, user_id').eq('id', a.id).eq('in_spam_queue', false).maybeSingle()
  if (error) return { fel: 'Kunde inte spara anmälan. Försök igen om en stund.', status: 500 }
  if (!rad) return { fel: arSvar ? 'Svaret finns inte längre.' : 'Tråden finns inte längre.', status: 404 }
  if (rad.user_id === vem) return { fel: arSvar ? 'Du kan inte anmäla ditt eget svar.' : 'Du kan inte anmäla din egen tråd.', status: 400 }

  const trad = arSvar ? (rad as { thread_id: string }).thread_id : a.id
  const marke = arSvar ? `[svar:${a.id}]` : ''
  const text = (a.notering ?? '').replace(SVAR, '').replaceAll(HELA, '').trim()
  const id = await createReport(egen, vem, {
    targetType: 'forum_thread', targetId: trad, reason: a.anledning,
    note: `${marke} ${text}`.trim().slice(0, MAX_NOTERING) || undefined,
  })
  if (!id) return { fel: 'Kunde inte spara anmälan. Försök igen om en stund.', status: 500 }
  if (id !== 'already_reported') return { id }

  const { data: gammal, error: lasfel } = await tjanst.from('reports').select('id, note')
    .eq('reporter_id', vem).eq('target_type', 'forum_thread').eq('target_id', trad).maybeSingle()
  if (lasfel || !gammal) return { fel: 'Kunde inte spara anmälan. Försök igen om en stund.', status: 500 }
  const forut = (gammal.note as string | null) ?? ''
  const { svar } = lasNotering(forut)
  if (arSvar ? svar.includes(a.id.toLowerCase()) : !svar.length || forut.includes(HELA)) return { redan: true }

  // En notering utan märken gäller hela tråden, och det ska synas när ett svar läggs till
  const grund = svar.length || forut.includes(HELA) ? forut : `${HELA} ${forut}`.trim()
  const rader = `${grund}\n${marke || HELA} ${REASON_LABELS[a.anledning]}.`
  if (rader.length > MAX_NOTERING) return { fel: 'Du har anmält flera inlägg i den här tråden. Vi går igenom dem.', status: 429 }
  const { data: sparad, error: skrivfel } = await tjanst.from('reports')
    .update({ note: `${rader} ${text}`.trim().slice(0, MAX_NOTERING), status: 'open' })
    .eq('id', gammal.id).eq('reporter_id', vem).select('id')
  if (skrivfel || !sparad?.length) return { fel: 'Kunde inte spara anmälan. Försök igen om en stund.', status: 500 }
  return { id: gammal.id as string }
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/** Mejlet till admin när något anmäls. Samma för allt som går att anmäla. */
export async function mejlaOmAnmalan(a: { typ: string; anledning: ReportReason; notering?: string; id: string }): Promise<void> {
  const anledning = REASON_LABELS[a.anledning] ?? a.anledning
  await sendAdminEmail({
    subject: `🚨 Ny anmälan på Svalla | ${anledning}`,
    html: `
      <h2 style="margin:0 0 16px;font-family:sans-serif">Ny anmälan</h2>
      <table style="border-collapse:collapse;font-family:sans-serif;font-size:14px">
        <tr><td style="padding:4px 12px 4px 0;color:#666">Typ:</td><td><strong>${a.typ}</strong></td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#666">Anledning:</td><td><strong>${anledning}</strong></td></tr>
        ${a.notering ? `<tr><td style="padding:4px 12px 4px 0;color:#666">Notering:</td><td>${escapeHtml(a.notering)}</td></tr>` : ''}
        <tr><td style="padding:4px 12px 4px 0;color:#666">Rapport-ID:</td><td><code>${a.id}</code></td></tr>
      </table>
      <p style="margin-top:20px">
        <a href="https://svalla.se/admin/moderation" style="display:inline-block;background:#0a4a5e;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-family:sans-serif;font-size:14px">
          Öppna moderationskön →
        </a>
      </p>
    `,
  }).catch(() => {}) // Tyst fel: anmälan är redan sparad
}
