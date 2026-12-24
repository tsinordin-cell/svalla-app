import Link from 'next/link'
import Icon from '@/components/Icon'
import Startinlagg from '@/components/Startinlagg'
import { SvallaSegel } from '@/components/SvallaLogo'
import { ALL_ISLANDS } from '@/app/o/island-data'
import type { ForumCategory } from '@/lib/forum-categories'
import { antalSvar, antalTradar, type Starttrad } from '@/lib/forumStart'
import { emojiToIcon } from '@/lib/iconMap'
import './forum.css'

// Populära öar som visas direkt i ö-navigeringen (resten nås via "Sök ö")
const PINNED_ISLANDS = [
  'sandhamn', 'grinda', 'vaxholm', 'fjaderholmarna', 'uto',
  'finnhamn', 'moja', 'marstrand', 'gotland', 'arholma',
]

/**
 * Forumets startsida (Tom 2026-12-24, riktning B Havet): sök och skriv överst, sedan diskussionerna,
 * öarna och kategorierna. Inga datum i listorna, de står inne i tråden.
 */
export default function ForumStartsida({ categories, fasta, senaste }: {
 categories: ForumCategory[]
 fasta: Starttrad[]
 senaste: Starttrad[]
}) {
 const kategori = new Map(categories.map(c => [c.id, c]))
 const pinnedIslands = PINNED_ISLANDS.flatMap(slug => ALL_ISLANDS.find(i => i.slug === slug) ?? [])
 return (
   <div className="fo-in">
    <div className="fo-topp">
     <form className="fo-sok" action="/forum/sok" role="search">
      <Icon name="search" size={19} stroke={2} />
      <input type="search" name="q" placeholder="Sök i forumet" aria-label="Sök i forumet" enterKeyHint="search" autoComplete="off" />
     </form>
     <Link href="/forum/ny-trad" className="fo-ny press-feedback">
      <Penna />
      Ny diskussion
     </Link>
    </div>

    {fasta.length > 0 && (
     <>
      <h2 className="sr-only">Fästa diskussioner</h2>
      <ul className="fo-fasta">
       {fasta.map(t => <li key={t.id}><FastKort trad={t} kategori={kategori.get(t.kategori)?.name ?? 'Forum'} /></li>)}
      </ul>
     </>
    )}

    <div className="fo-spalter">
     <div className="fo-spalt-1">
      {senaste.length > 0 && (
       <section aria-labelledby="fo-senaste">
        <div className="fo-h"><h2 id="fo-senaste">Senaste diskussionerna</h2></div>
        <ul className="fo-lista">
         {senaste.map(t => {
          const k = kategori.get(t.kategori)
          return (
           <li key={t.id}>
            <Link href={`/forum/${t.kategori}/${t.id}`} className="fo-rad">
             <span className="fo-rad-ikon" aria-hidden><Icon name={k?.iconName ?? 'compass'} size={25} malad /></span>
             <span className="fo-rad-text">
              <span className="fo-rad-titel">{t.titel}</span>
              <span className="fo-rad-under" style={{ display: 'block' }}>{k?.name ?? 'Forum'} · <b>{antalSvar(t.svar)}</b></span>
              {t.startinlagg && <Startinlagg />}
             </span>
            </Link>
           </li>
          )
         })}
        </ul>
       </section>
      )}

      <section aria-labelledby="fo-oar">
       <div className="fo-h">
        <h2 id="fo-oar">Forum per ö</h2>
        <Link href="/oar" className="fo-lank">Alla öar <Pil /></Link>
       </div>
       <div className="fo-oar">
        {pinnedIslands.map(island => (
         <Link key={island.slug} href={`/forum/o/${island.slug}`} className="fo-o">
          <span aria-hidden><Icon name={emojiToIcon(island.emoji)} size={21} /></span>
          {island.name}
         </Link>
        ))}
       </div>
       <details className="fo-alla">
        <summary>
         <Icon name="search" size={15} stroke={2.2} />
         Hitta din ö: visa alla öforum
        </summary>
        <div className="fo-alla-lista">
         {ALL_ISLANDS.map(island => (
          <Link key={island.slug} href={`/forum/o/${island.slug}`} prefetch={false}>{island.name}</Link>
         ))}
        </div>
       </details>
      </section>
     </div>

     <section className="fo-spalt-2" aria-labelledby="fo-kategorier">
      <div className="fo-h"><h2 id="fo-kategorier">Kategorier</h2></div>
      <ul className="fo-lista">
       {categories.map(cat => (
        <li key={cat.id}>
         <Link href={`/forum/${cat.id}`} className="fo-rad">
          <span className="fo-rad-ikon" aria-hidden><Icon name={cat.iconName} size={25} malad /></span>
          <span className="fo-rad-text">
           <span className="fo-rad-titel">{cat.name}</span>
           <span className="fo-rad-under" style={{ display: 'block' }}>
            {cat.description}{cat.description ? ' · ' : ''}<b>{antalTradar(cat.thread_count)}</b>
           </span>
          </span>
         </Link>
        </li>
       ))}
      </ul>
     </section>
    </div>

    <div className="fo-valkommen">
     <SvallaSegel size={24} color="var(--sea)" />
     <strong>Välkommen till Svalla Forum!</strong>
     Diskutera skärgårdsliv med andra båtentusiaster. Håll en trevlig ton. Vi är alla ute för att njuta av havet.
    </div>
   </div>
 )
}

/** En fäst tråd som ett kort i havet. */
function FastKort({ trad, kategori }: { trad: Starttrad; kategori: string }) {
 const namn = trad.namn ?? 'Borttagen användare'
 return (
  <Link href={`/forum/${trad.kategori}/${trad.id}`} className="fo-kort press-feedback">
   <svg className="fo-stjarnor" viewBox="0 0 160 130" aria-hidden="true" focusable="false">
    {[[126, 22, .4], [90, 38, .22], [42, 18, .25], [138, 96, .3], [108, 118, .2]].map(([x, y, o], i) =>
     <circle key={i} cx={x} cy={y} r=".9" fill="white" fillOpacity={o} />)}
   </svg>
   <svg className="fo-vag" viewBox="0 0 318 64" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d="M0 34C57 22 114 26 175 34S273 44 318 30V64H0Z" fill="white" fillOpacity=".05" />
    <path d="M0 46C64 36 134 42 191 48S280 54 318 44V64H0Z" fill="white" fillOpacity=".06" />
   </svg>
   <div>
    <div className="fo-kort-kat">
     <Nal />
     <span className="sr-only">Fäst i </span>{kategori}
    </div>
    <h3 className="fo-kort-titel">{trad.titel}</h3>
   </div>
   <div className="fo-kort-fot">
    {trad.bild ? (
     // eslint-disable-next-line @next/next/no-img-element
     <img src={trad.bild} alt="" width={28} height={28} className="fo-bild" />
    ) : (
     <span className="fo-bild" aria-hidden>{namn.charAt(0).toUpperCase()}</span>
    )}
    <div className="fo-kort-vem">
     <div className="fo-kort-namn">{namn}</div>
     {trad.startinlagg && <Startinlagg />}
    </div>
    <span className="fo-kort-svar"><Icon name="messageCircle" size={15} stroke={1.8} />{antalSvar(trad.svar)}</span>
   </div>
  </Link>
 )
}

const LINJE = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

function Penna() {
 return (
  <svg width={17} height={17} {...LINJE}>
   <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
   <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z" />
  </svg>
 )
}

function Pil() {
 return <svg width={14} height={14} {...LINJE}><path d="M9 5.5L15.5 12L9 18.5" /></svg>
}

function Nal() {
 return (
  <svg width={14} height={14} {...LINJE}>
   <path d="M12 17v5" />
   <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z" />
  </svg>
 )
}
