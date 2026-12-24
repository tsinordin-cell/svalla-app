import { serializeForScript } from '@/lib/serializeForScript'
import { getForumCategories } from '@/lib/forum'
import { getForumStart } from '@/lib/forumStart'
import ForumStartsida from './ForumStartsida'
import type { Metadata } from 'next'
import AppTopBar from '@/components/AppTopBar'
import FlodeFlikar from '@/components/FlodeFlikar'
import { ogSida } from '@/lib/og-standard'

export const metadata: Metadata = {
  title: 'Forum',
  description: 'Diskutera segling, fiske, motorbåt och skärgårdsliv med andra båtentusiaster.',
  alternates: { canonical: 'https://svalla.se/forum' },
  openGraph: {
    images: ogSida('https://svalla.se/forum'),
    title: 'Svalla Forum: skärgårdsliv och båtliv',
    description: 'Diskutera segling, fiske, motorbåt och skärgårdsliv med andra båtentusiaster.',
    url: 'https://svalla.se/forum',
    type: 'website',
  },
}

export const revalidate = 300

export default async function ForumPage() {
 const [categories, { fasta, senaste }] = await Promise.all([getForumCategories(true), getForumStart()])

 const jsonLd = {
 '@context': 'https://schema.org',
 '@type': 'DiscussionForum',
 name: 'Svalla Forum',
 url: 'https://svalla.se/forum',
 description: 'Diskutera segling, fiske, motorbåt och skärgårdsliv med andra båtentusiaster.',
 inLanguage: 'sv',
 }

 // revision 2026-10-02: div i stället för main. Root-layouten har redan ett
 // <main> runt varje sida, och två nästlade main-landmärken förvirrar skärmläsare.
 return (
  <div className="fo-sida">
   <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeForScript(jsonLd) }} />
   {/* 2026-11-23 (menyförslaget): samma topprad som Flöde. */}
   <AppTopBar doljPaDesktop />
   {/* 2026-11-24 (Tom): rubrikrutan borttagen, flikarna säger redan var man är.
       h1 kvar för skärmläsare och sökmotorer. */}
   <h1 className="sr-only">Forum</h1>
   <FlodeFlikar aktiv="forum" bakgrund="var(--white)" />

   <ForumStartsida categories={categories} fasta={fasta} senaste={senaste} />
  </div>
 )
}
