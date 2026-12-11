#!/usr/bin/env node
/**
 * Vintertrafikvakten (2026-11-30, kortet "Veckoinsamling av vintertrafik,
 * avstängningar och is").
 *
 * Läser trafikbolagets egna störningsmeddelanden för båt och färja i SL:s
 * öppna störnings-API (Waxholmsbolaget och SL:s övriga båtlinjer, ingen nyckel)
 * och samlar dem på ett kort på /team, med Tom som skapare och ansvarig.
 * Vakten ÄNDRAR INGET på sajten. Den är insamling: underlaget för att senare
 * kunna visa operativ information på ösidorna, med trafikbolaget som källa.
 *
 * Körs varje morgon. Bara meddelanden som inte redan står på kortet läggs
 * till, överst, och förra texten flyttas under "Tidigare körningar", så att
 * kortet blir en logg över vintern utan dubbletter. Kommer inget nytt skrivs
 * inget.
 *
 *   node scripts/vintertrafik-vakt.mjs --torr
 *   node scripts/vintertrafik-vakt.mjs --fil=prov.json --torr   (läs ett sparat svar)
 */
import { readFileSync } from 'node:fs'
import { skrivKort, stampel, supabase } from './tidtabellsvakt.mjs'

export const SL_URL = 'https://deviations.integration.sl.se/v1/messages?transport_mode=SHIP&transport_mode=FERRY&future=true'
export const TITEL = 'VINTERTRAFIK: störningar i båttrafiken, insamling'
const TIDIGARE = 'Tidigare körningar:'
const MAX = 8000
const INSTRUKTION = 'Källan är trafikbolagets eget meddelande.'

/** "2026-11-29T16:00:00+01:00" -> "29 nov 16:00", i svensk tid. */
export function svTid(iso) {
  if (!iso) return '?'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '?'
  const f = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
  return f.format(d).replace('.', '').replace(' kl', '')
}

/** Ett meddelande ur SL:s svar till en rad på kortet. Tar bara det svenska. */
export function rad(m) {
  const varianter = Array.isArray(m?.message_variants) ? m.message_variants : []
  const v = varianter.find(x => x?.language === 'sv') ?? varianter[0] ?? {}
  const linjer = (m?.scope?.lines ?? []).map(l => `${l.group_of_lines ?? ''} ${l.designation ?? ''}`.trim()).filter(Boolean)
  const bryggor = (m?.scope?.stop_areas ?? []).map(s => s?.name).filter(Boolean)
  const delar = [
    `- [${[...new Set(linjer)].join(', ') || v.scope_alias || 'okänd linje'}] ${String(v.header ?? '').trim() || '(rubrik saknas)'}.`,
    `${svTid(m?.publish?.from)} till ${svTid(m?.publish?.upto)}.`,
  ]
  if (bryggor.length) delar.push(`Bryggor: ${[...new Set(bryggor)].join(', ')}.`)
  const detaljer = String(v.details ?? '').replace(/\s+/g, ' ').trim()
  if (detaljer) delar.push(`Trafikbolaget skriver: "${detaljer.slice(0, 300)}${detaljer.length > 300 ? '…' : ''}"`)
  if (v.weblink) delar.push(`Länk: ${v.weblink}`)
  delar.push(`(ärende ${m?.deviation_case_id ?? '?'})`)
  return delar.join(' ')
}

/** Kortets nya text: denna körning överst, tidigare körningar under, kapat till MAX tecken. */
export function kortText(meddelanden, tidigareText, nu) {
  const sorterade = nya(meddelanden, tidigareText).sort((a, b) => String(a?.publish?.from ?? '').localeCompare(String(b?.publish?.from ?? '')))
  const huvud = [
    `${nu} (vintertrafikvakten): MÄTT i SL:s öppna störningsdata för båt och färja. ${sorterade.length} nya meddelanden sedan förra körningen.`,
    `${INSTRUKTION} Vakten ändrar inget på sajten. Gör så här: läs meddelandet, och om det gäller en ö på sajten och varar mer än någon dag, notera det här så att vi kan visa det på ösidan när den delen är byggd.`,
    '',
    ...(sorterade.length ? sorterade.map(rad) : ['- Inga nya meddelanden.']),
  ].join('\n')
  const forra = gammalLogg(tidigareText)
  const text = forra ? `${huvud}\n\n${TIDIGARE}\n${forra}` : huvud
  return text.length > MAX ? `${text.slice(0, MAX - 1)}…` : text
}

/** Meddelanden vars ärendenummer inte redan står på kortet, äldst först. */
export function nya(meddelanden, tidigareText) {
  const t = String(tidigareText ?? '')
  return [...meddelanden]
    .filter(m => !t.includes(`(ärende ${m?.deviation_case_id ?? '?'})`))
    .sort((a, b) => String(a?.publish?.from ?? '').localeCompare(String(b?.publish?.from ?? '')))
}

/** Förra körningens text, med dess egen logg, utan rubriken "Tidigare körningar:". */
export function gammalLogg(tidigareText) {
  const t = String(tidigareText ?? '').trim()
  if (!t) return ''
  return t.split('\n').filter(r => r.trim() !== TIDIGARE && !r.startsWith(INSTRUKTION)).join('\n')
}

async function hamta() {
  const r = await fetch(SL_URL, { headers: { accept: 'application/json' } })
  if (!r.ok) throw new Error(`SL:s störnings-API svarade ${r.status}`)
  const data = await r.json()
  if (!Array.isArray(data)) throw new Error('SL:s störnings-API svarade inte med en lista')
  return data
}

async function main() {
  const arg = (n) => (process.argv.find(a => a.startsWith(`--${n}=`)) || '').split('=')[1]
  const torr = process.argv.includes('--torr')
  const fil = arg('fil')
  const meddelanden = fil ? JSON.parse(readFileSync(fil, 'utf8')) : await hamta()
  const kanSkriva = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
  let tidigare = ''
  if (kanSkriva) {
    const oppna = await supabase(`team_tasks?select=id,description&title=eq.${encodeURIComponent(TITEL)}&status=neq.done`)
    tidigare = oppna[0]?.description ?? ''
  }
  const antalNya = nya(meddelanden, tidigare).length
  const text = kortText(meddelanden, tidigare, stampel())
  console.log(`== ${TITEL}: ${meddelanden.length} meddelanden i SL:s data, ${antalNya} nya.\n${text}`)
  if (antalNya === 0 && tidigare) { console.log('\nInget nytt sedan förra körningen: kortet lämnas som det är.'); return }
  if (torr) { console.log('\nTorrkörning: inget kort skrivet.'); return }
  if (!kanSkriva) { console.error('Kortet kunde inte skrivas: SUPABASE_URL eller SUPABASE_SERVICE_ROLE_KEY saknas i GitHub.'); process.exit(1) }
  console.log(`${TITEL}: ${await skrivKort({ titel: TITEL, text, prioritet: 'normal', forfaller: null })}`)
}

if (import.meta.url === `file://${process.argv[1]}`) await main()
