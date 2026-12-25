import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import KategoriInnehall from '@/app/forum/[kategori]/KategoriInnehall'
import type { ThreadWithListing } from '@/app/forum/[kategori]/LoppisGrid'
import Hav from '@/app/forum/Hav'
import InlaggVantar from '@/app/forum/InlaggVantar'
import NyAnnonsForm from '@/app/forum/loppis/ny-annons/NyAnnonsForm'
import LoppisEditForm from '@/app/forum/loppis/[id]/redigera/LoppisEditForm'
import KategoriLaddar from '@/app/forum/[kategori]/loading'
import OForum from '@/app/forum/o/[slug]/OForum'
import SokTraffar from '@/app/forum/sok/SokTraffar'
import AllaTradar from '@/app/forum/alla/AllaTradar'
import { tillRad } from '@/app/forum/TradLista'
import type { Forumtraff } from '@/lib/forumHitta'
import type { ForumThread } from '@/lib/forum'
import { STATIC_CATEGORIES } from '@/lib/forum-categories'
import Mork from '../Mork'

/**
 * Provsida för forumets listor i B Havet (2026-12-24): svåra fall och tomma lägen som inte finns på sajten.
 * ?visa=rader|tom|loppis|loppis-tom|o|o-tom|sok|sok-narmast|sok-tom|alla|alla-tom|redigera|ny-annons|vantar|laddar, ?mork=1. Bara förhandsversioner, aldrig på svalla.se.
 */
export const metadata: Metadata = { title: 'Provsida: forumets listor', robots: { index: false, follow: false } }

const NAMN = 'anvandare_med_mycket_langt_namn_som_inte_far_plats'
const LANG = 'Testfall: en lång fråga med många detaljer om båten, vädret och vägen dit. '
const t = (id: string, d: Partial<ForumThread>): ForumThread => ({
  id, category_id: 'segling', user_id: 'x', title: 'Testfall: vanlig fråga?', body: LANG, is_pinned: false, is_locked: false, view_count: 0,
  reply_count: 2, last_reply_at: '', in_spam_queue: false, created_at: '', author: { username: 'test', avatar: null }, last_reply_author: { username: 'maja' }, ...d,
})
const RADER = [
  t('1', { title: 'Testfall: vilken är den bästa rutten från Stockholm via Vaxholm, Grinda och Möja till Sandhamn om vinden ligger på från sydväst hela helgen?', body: `**Fet text** ${LANG.repeat(4)}`, is_pinned: true, is_solved: true, is_locked: true, author: { username: NAMN, avatar: null }, last_reply_author: { username: NAMN } }),
  t('2', { title: 'Kort?', body: 'Ja.', reply_count: 0, last_reply_author: null }),
  t('3', { author: null, title: 'Ettväldigtlångtordutanmellanslagsomintefårplatspåenradialls', body: '![bild](https://svalla.se/x.jpg)', is_solved: true }),
  t('4', { is_locked: true, reply_count: 128 }),
  t('5', { user_id: '00000000-c0c0-4a00-b000-000000000001', last_reply_user_id: '00000000-c0c0-4a00-b000-000000000001', reply_count: 1, author: { username: 'Svalla', avatar: null } }),
  t('6', { user_id: '00000000-c0c0-4a00-b000-000000000001', last_reply_user_id: 'x', reply_count: 2, author: { username: 'Svalla', avatar: null }, last_reply_author: { username: NAMN } }),
]
const TRAFFAR: Forumtraff[] = RADER.map((r, i) => ({
  id: r.id, category_id: i === 1 ? 'teknik-underhall' : 'segling', title: r.title, excerpt: { text: `…${LANG}${LANG}`, mark: [[1, 9], [14, 18]] }, reply_count: r.reply_count,
  author: r.author?.username ?? null, startinlagg: i > 3, svarFranOss: i === 4, lost: i === 0,
}))
const a = (id: string, d: Partial<ThreadWithListing>): ThreadWithListing => ({ id, title: 'Testfall: annons', body: LANG, created_at: '', boostad: false, svar: 0, startinlagg: false, author: { username: 'test', avatar: null }, listing_data: { price: 150000, category: 'Båt', location: 'Halmstad' }, ...d })
const ANNONSER = [
  a('1', { title: 'Testfall: Comfort 32 från 1979 — välhållen klassisk havssegelbåt med mycket utrustning och nya segel', boostad: true, listing_data: { price: 12500000, category: 'Båt', status: 'reserverad', location: 'Skärgårdsstad utanför Åkersberga i Österåkers kommun' } }),
  a('2', { listing_data: { price: 0, category: 'Övrigt' } }),
  a('3', { listing_data: { category: 'Motor', status: 'sald', location: 'Utö' } }),
  a('4', { title: 'Testfall: tråd utan annons', listing_data: null, svar: 3 }),
]

export default async function Prov({ searchParams }: { searchParams: Promise<{ mork?: string; visa?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const { mork, visa = 'rader' } = await searchParams
  const kategori = STATIC_CATEGORIES.find(c => c.id === (visa.startsWith('loppis') ? 'loppis' : 'nyborjare'))!
  const o = { slug: 'fjaderholmarna', namn: 'Fjäderholmarna' }
  const innehall: Record<string, ReactNode> = {
    rader: <KategoriInnehall kategori={kategori} tradar={RADER} annonser={[]} />,
    tom: <KategoriInnehall kategori={kategori} tradar={[]} annonser={[]} />,
    loppis: <KategoriInnehall kategori={kategori} tradar={[]} annonser={ANNONSER} />,
    'loppis-tom': <KategoriInnehall kategori={kategori} tradar={[]} annonser={[]} />,
    o: <OForum o={o} tradar={RADER.slice(0, 2)} />,
    'o-tom': <OForum o={o} tradar={[]} />,
    sok: <SokTraffar q="testfall fråga" svar={{ results: TRAFFAR, narmast: false, oar: ['moja', 'stora-karlso'] }} />,
    'sok-narmast': <SokTraffar q="ettväldigtlångtsökordsomingenharskrivit möja" svar={{ results: TRAFFAR.slice(0, 2), narmast: true, oar: ['moja'] }} />,
    'sok-tom': <SokTraffar q="ettväldigtlångtsökordsomingenharskrivit" svar={{ results: [], narmast: false, oar: [] }} />,
    alla: <AllaTradar alla={RADER.map(tillRad)} vantar={RADER.slice(1, 2).map(tillRad)} />,
    'alla-tom': <AllaTradar alla={[]} vantar={[]} />,
  }
  if (visa === 'laddar') return <KategoriLaddar />
  if (visa === 'vantar') return <>{mork && <Mork />}<InlaggVantar rubrik="Din fråga är inskickad!" href="/forum/segling" knapp="Tillbaka till Segling">Den innehåller en länk, en bild eller ett ord som vi kontrollerar först. När vi har läst den visas den i <strong>Segling</strong>.</InlaggVantar></>
  if (visa === 'ny-annons') return <>{mork && <Mork />}<NyAnnonsForm /></>
  if (visa === 'redigera') {
    return (
      <>
        {mork && <Mork />}
        <LoppisEditForm threadId="prov" initial={{ title: 'Testfall: Comfort 32', body: LANG, price: '150000', condition: 'Bra', category: 'Båt', location: 'Halmstad', externalLink: '', specs: [{ label: 'Årsmodell', value: '1979' }, { label: 'En lång etikett som inte får plats', value: LANG }] }} />
      </>
    )
  }
  return (
    <div className="fo-sida">
      {mork && <Mork />}
      <Hav till={{ href: '/forum', namn: 'Forum' }}><h1 className="fo-hav-titel">Provsida: {visa}</h1></Hav>
      <div className="fo-sidan">{innehall[visa] ?? notFound()}</div>
    </div>
  )
}
