'use client'
import { Suspense, useEffect } from 'react'
import GuideChatt, { type Message } from '@/app/guide/GuideChatt'
import type { Platskort } from '@/lib/thorkel/platskort'
import { ALLMANT_FEL, UTE_PA_SJON } from '@/lib/thorkel/felText'

export default function Visning({ v, mork, marstrand, bjorko }: { v: string; mork: boolean; marstrand: Platskort[]; bjorko: Platskort[] }) {
  // ?tema=mork: visa mörkt läge utan att ändra något sparat val (återställs när sidan lämnas).
  useEffect(() => {
    if (!mork) return
    const html = document.documentElement
    const fore = html.getAttribute('data-theme')
    // Sajtens temaväljare sätter sitt eget tema efter den här effekten, så sätt mörkt igen strax efter.
    html.setAttribute('data-theme', 'dark')
    const t = setTimeout(() => html.setAttribute('data-theme', 'dark'), 300)
    return () => { clearTimeout(t); if (fore) html.setAttribute('data-theme', fore); else html.removeAttribute('data-theme') }
  }, [mork])
  const chatt: Message[] = [
    { role: 'user', content: 'Var kan man ta en varm fika vintertid?' },
    { role: 'assistant', content: 'Gärna. Var är du någonstans? Då vet jag vilka ställen som ligger nära dig.', followUps: ['I Stockholm inne', 'I skärgården', 'Någon annan plats'] },
    { role: 'user', content: 'Var kan jag äta på Marstrand?' },
    { role: 'assistant', content: 'Här är tre krogar på Marstrand som jag har i Svalla. Vintertider har jag inte, så ring innan du går.', platskort: marstrand, followUps: ['Hur tar jag mig dit?', 'Finns det boende?'] },
    { role: 'user', content: 'Finns det boende på Björkö i Öckerö?' },
    { role: 'assistant', content: 'Solhem Björkö har vandrarhem och camping. Öppettiderna har jag inte, så hör med dem innan.', platskort: bjorko },
  ]
  // ?v=krediter-fore och ?v=krediter: vad gästen ser när krediterna hos Anthropic är slut, före och efter (2026-12-13).
  const fraga: Message = { role: 'user', content: 'Går båten till Grinda i dag?' }
  const krediter: Record<string, Message[]> = {
    'krediter-fore': [fraga, { role: 'assistant', content: ALLMANT_FEL }],
    krediter: [fraga, { role: 'assistant', content: UTE_PA_SJON }],
  }
  const start = v === 'chatt' ? chatt : krediter[v] ?? []
  return (
    <Suspense>
      {/* Tipsa-knappen visas inte på /guide, så den döljs här också. */}
      <style>{`button[aria-label="Skicka feedback eller tips till Svalla"]{display:none!important}`}</style>
      <GuideChatt forhandsvisning startMeddelanden={start} tvingaSmal={v === 'tangentbord'} />
    </Suspense>
  )
}
