import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import InlaggVantar from '@/app/forum/InlaggVantar'
import VantandeAnnonser from '@/app/loppis/mina-annonser/VantandeAnnonser'
import TomKo from '@/app/admin/forum/TomKo'
import AnmaltInlagg from '@/app/admin/moderation/AnmaltInlagg'
import Mork from '../Mork'

/** Provsida för det som bara syns när något väntar på granskning (2026-12-24). Bara förhandsversioner. */
export const metadata: Metadata = { title: 'Provsida: granskning i forumet', robots: { index: false, follow: false } }

const del = { maxWidth: 800, margin: '0 auto', padding: '16px' }

export default async function Prov({ searchParams }: { searchParams: Promise<{ vy?: string; mork?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { vy, mork } = await searchParams
  const m = mork ? <Mork /> : null
  if (vy === 'trad') return <>{m}<InlaggVantar rubrik="Tråden är inskickad!" href="/forum/segling" knapp="Tillbaka till Segling">Den innehåller en länk, en bild eller ett ord som vi kontrollerar först. När vi har läst den visas den i <strong>Segling</strong>.</InlaggVantar></>
  if (vy === 'annons') return <>{m}<InlaggVantar rubrik="Annonsen är inskickad!" href="/loppis/mina-annonser" knapp="Till Mina annonser">Bilder och länkar från nya säljare granskas först. När vi har godkänt annonsen visas den i <strong>Loppis</strong>. Du ser den redan nu under Mina annonser.</InlaggVantar></>
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {m}
      <div style={{ ...del, maxWidth: 760 }}><VantandeAnnonser annonser={[{ id: '1', titel: 'Testfall: ankare med kätting', pris: '1 200 kr', bild: null, datum: '24 dec. 2026' }]} /></div>
      <div style={del}><TomKo flik="threads" iAndraFliken={2} /></div>
      <div style={del}><div style={{ background: 'var(--white)', borderRadius: 14, border: '1px solid var(--hairline-strong)', padding: 16 }}>
        <AnmaltInlagg inlagg={[
          { id: 'a', vad: 'Svar', namn: 'test', utdrag: 'Testfall: texten i svaret som någon har anmält.', href: '#' },
          { id: 'b', vad: 'Svar', namn: null, utdrag: 'Redan borttaget', href: null },
        ]} />
      </div></div>
    </div>
  )
}
