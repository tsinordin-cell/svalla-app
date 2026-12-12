/**
 * Kör Thorkels testbatteri mot en eller flera modeller och skriver resultatet.
 *
 *   ANTHROPIC_API_KEY=… NEXT_PUBLIC_SUPABASE_URL=… NEXT_PUBLIC_SUPABASE_ANON_KEY=… \
 *     npx tsx scripts/thorkel-test/kor.ts --modell claude-haiku-4-5-20251001 [--fragor v1,v2] [--ut katalog]
 *
 * Varje fråga ställs i ett nytt samtal, med samma motor som svalla.se/guide
 * (src/lib/thorkel/motor.ts). Bara läsning: databasen läses med den publika nyckeln.
 * Samma körning finns som /api/guide/batteri på förhandsvisningar, där nyckeln redan finns.
 */
import fs from 'fs'
import path from 'path'
import { createClient } from '@supabase/supabase-js'
import { FRAGOR, KR_PER_USD, korFraga, hamtaBatteriPlatser } from '@/lib/thorkel/batteri'

function arg(namn: string): string | undefined {
  const i = process.argv.indexOf(`--${namn}`)
  return i === -1 ? undefined : process.argv[i + 1]
}

async function main() {
  const apiKey = process.env.ANTHROPIC_API_KEY
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!apiKey || !url || !anon) throw new Error('ANTHROPIC_API_KEY, NEXT_PUBLIC_SUPABASE_URL och NEXT_PUBLIC_SUPABASE_ANON_KEY krävs')
  const modeller = (arg('modell') ?? 'claude-haiku-4-5-20251001').split(',')
  const urval = arg('fragor')?.split(',')
  const ut = arg('ut') ?? '/mnt/project-files/thorkel-test/batteri'
  const extra = arg('extra') ? JSON.parse(arg('extra')!) as Record<string, unknown> : undefined
  const maxTokens = arg('max-tokens') ? Number(arg('max-tokens')) : undefined
  fs.mkdirSync(ut, { recursive: true })

  const supabase = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } })
  const platser = await hamtaBatteriPlatser(supabase)
  const fragor = FRAGOR.filter(f => !urval || urval.includes(f.id))

  for (const modell of modeller) {
    const resultat = []
    for (const f of fragor) {
      const r = await korFraga(f, { supabase, apiKey, modell, platser, extra, maxTokens })
      resultat.push(r)
      console.log(`${modell} ${f.id} ${r.godkand ? 'GODKÄNT' : 'FEL'} ${r.fel.join('; ')} (${r.usd.toFixed(4)} USD)`)
    }
    const godkanda = resultat.filter(r => r.godkand).length
    const totalUsd = resultat.reduce((s, r) => s + r.usd, 0)
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
    const bas = path.join(ut, `${modell}-${stamp}`)
    fs.writeFileSync(`${bas}.json`, JSON.stringify({ modell, godkanda, antal: resultat.length, totalUsd, totalKr: totalUsd * KR_PER_USD, resultat }, null, 2))
    const md = [
      `# Thorkel, ${modell}: ${godkanda} av ${resultat.length} godkända`,
      `Kostnad: ${totalUsd.toFixed(3)} USD (${(totalUsd * KR_PER_USD).toFixed(2)} kr)`,
      '',
      '| Fråga | Resultat | Fel | Varningar |',
      '|---|---|---|---|',
      ...resultat.map(r => `| ${r.id} ${r.fraga} | ${r.godkand ? 'GODKÄNT' : 'FEL'} | ${r.fel.join('; ')} | ${r.varningar.join('; ')} |`),
      '',
      ...resultat.map(r => `## ${r.id}. ${r.fraga}\n\n${r.svar ?? '(inget svar)'}\n`),
    ].join('\n')
    fs.writeFileSync(`${bas}.md`, md)
    console.log(`\n${modell}: ${godkanda}/${resultat.length} godkända, ${totalUsd.toFixed(3)} USD. Sparat: ${bas}.md`)
  }
}

main().catch(e => { console.error(e); process.exit(1) })
