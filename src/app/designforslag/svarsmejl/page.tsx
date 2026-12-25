import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { renderEmail } from '@/lib/email'
import { svarsmejlVariabler, type Roll } from '@/lib/forumMejlText'
import { avstangt, valsida } from '@/lib/forumMejlSidor'
import { sida } from '@/lib/mejlsida'

/**
 * Förhandsvisning av mejlet när någon svarar i forumet (2026-12-25), renderat av samma kod som
 * skickar det. Allt innehåll är påhittade exempel. ?vy= visar en del i taget, för bilderna.
 * Finns bara i förhandsversioner, aldrig på svalla.se. Inget skickas och inget sparas härifrån.
 */
export const metadata: Metadata = { title: 'Förhandsvisning: mejl vid svar', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

const EXEMPEL = {
  namn: 'karin.seglar',
  rubrik: 'Hur lagar ni mat ombord när det gungar?',
  svar: 'Vi gör allt klart i hamn och värmer det bara ute. Kastrullen står kvar i diskhon när vi seglar, så hamnar ingenting på durken. Har ni termos är soppa det enklaste som finns, och alla blir varma om händerna. Har du provat att ställa brödet i ugnen innan ni lägger ut? Då räcker det till kvällen.',
}

function mejl(roll: Roll) {
  const v = svarsmejlVariabler({ ...EXEMPEL, roll, lank: 'https://svalla.se/forum' })
  const r = renderEmail('forum_svar', v, { lank: 'https://svalla.se/forum', skal: v.skal })
  return { amne: r.subject ?? '', utdrag: EXEMPEL.svar, html: r.html ?? r.error ?? '' }
}

/** Mejlets egen HTML i en egen ram, så att sajtens stilar inte påverkar det. */
function Ram({ html, w, h, namn, mork = false }: { html: string; w: number; h: number; namn: string; mork?: boolean }) {
  return (
    <iframe title={namn} srcDoc={html.replace('<head>', '<head><base target="_blank"><style>html{scrollbar-width:none}</style>')} sandbox="allow-popups"
      style={{ width: w, maxWidth: '100%', height: h, border: 0, borderRadius: 18, display: 'block', background: '#e8eef2', boxShadow: '0 4px 24px rgba(0,30,50,.14)', filter: mork ? 'invert(1) hue-rotate(180deg)' : undefined }} />
  )
}

function Del({ rubrik, text, children }: { rubrik: string; text?: string; children: ReactNode }) {
  return (
    <section style={{ margin: '0 0 44px' }}>
      <h2 style={{ fontSize: 21, margin: '0 0 6px', color: 'var(--txt)' }}>{rubrik}</h2>
      {text && <p style={{ fontSize: 15, lineHeight: 1.55, margin: '0 0 14px', color: 'var(--txt2)', maxWidth: 620 }}>{text}</p>}
      {children}
    </section>
  )
}

export default async function Page({ searchParams }: { searchParams: Promise<{ vy?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { vy } = await searchParams
  const m = mejl('fraga')
  const val = await sida(200, valsida()).text()
  const klart = await sida(200, avstangt(false, false)).text()
  const enskild: Record<string, ReactNode> = {
    mobil: <Ram namn="Mejlet i mobil" html={m.html} w={390} h={930} />,
    foljer: <Ram namn="Till den som följer" html={mejl('foljer').html} w={390} h={930} />,
    mork: <Ram namn="Mejlet i mörkt läge" html={m.html} w={390} h={930} mork />,
    dator: <Ram namn="Mejlet på dator" html={m.html} w={760} h={820} />,
    val: <Ram namn="Stäng av" html={val} w={390} h={620} />,
    klart: <Ram namn="Avstängt" html={klart} w={390} h={620} />,
  }
  if (vy && enskild[vy]) return <div style={{ padding: 12, background: '#cfd9df', minHeight: '100vh', boxSizing: 'border-box' }}>{enskild[vy]}</div>

  return (
    <main style={{ maxWidth: 820, margin: '0 auto', padding: '28px 16px 80px' }}>
      <h1 style={{ fontSize: 30, margin: '0 0 8px', color: 'var(--txt)' }}>Mejl när någon svarar</h1>
      <p style={{ fontSize: 16, lineHeight: 1.6, margin: '0 0 32px', color: 'var(--txt2)', maxWidth: 620 }}>
        Förhandsvisning med påhittade exempel. Inget mejl skickas och inget sparas härifrån.
      </p>
      <Del rubrik="I inkorgen">
        <div style={{ background: '#fff', borderRadius: 16, padding: '14px 16px', maxWidth: 390, boxShadow: '0 2px 12px rgba(0,30,50,.1)', color: '#192830' }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>Svallas forum</div>
          <div style={{ fontSize: 14.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.amne}</div>
          <div style={{ fontSize: 14, color: '#5b6f7a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.utdrag}</div>
        </div>
      </Del>
      <Del rubrik="Mejlet i mobil" text="Knappen går rakt till svaret.">{enskild.mobil}</Del>
      <Del rubrik="Till den som följer en diskussion">{enskild.foljer}</Del>
      <Del rubrik="På dator">{enskild.dator}</Del>
      <Del rubrik="När mejlappen gör om allt till mörkt" text="Efterliknat i webbläsaren. Mejlet ber om ljust läge, men vissa mejlappar vänder färgerna ändå.">{enskild.mork}</Del>
      <Del rubrik="Stäng av, utan att logga in" text="Länken längst ner i mejlet leder hit. I mejlappar med en egen knapp för att avregistrera räcker ett tryck.">
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>{enskild.val}{enskild.klart}</div>
      </Del>
      <Del rubrik="Valet i Inställningar">
        <iframe title="Inställningar" src="/designforslag/installningar/bygge?mejl=1" style={{ width: 390, maxWidth: '100%', height: 760, border: 0, borderRadius: 18, boxShadow: '0 4px 24px rgba(0,30,50,.14)' }} />
      </Del>
      <Del rubrik="Ny punkt i integritetspolicyn" text="Under Vad vi använder uppgifterna till:">
        <blockquote style={{ margin: 0, padding: '14px 18px', background: 'var(--white)', borderRadius: 14, fontSize: 15, lineHeight: 1.65, color: 'var(--txt2)', maxWidth: 620 }}>
          <strong>Mejl om svar i forumet.</strong> Berättigat intresse: att du ska få veta när någon svarar i en diskussion du startat eller följer. Mejlet innehåller namnet på den som svarade och början av svaret. Du stänger av det i mejlet eller under Inställningar. Vi sparar att mejlet skickats och när du öppnade diskussionen efteråt, så att du får högst ett mejl per diskussion tills du har varit inne igen.
        </blockquote>
      </Del>
    </main>
  )
}
