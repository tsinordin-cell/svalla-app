import Link from 'next/link'
import type { ForumThread } from '@/lib/forum'
import type { ForumCategory } from '@/lib/forum-categories'
import LoppisGrid, { type ThreadWithListing } from './LoppisGrid'
import TradLista, { tillRad } from '../TradLista'
import Tomt from '../Tomt'

/** Det som står under vågen i en kategori: trådarna, annonserna eller det tomma läget. */
export default function KategoriInnehall({ kategori, tradar, annonser }: {
  kategori: ForumCategory
  tradar: ForumThread[]
  annonser: ThreadWithListing[]
}) {
  if (kategori.id === 'loppis') {
    if (annonser.length > 0) return <LoppisGrid threads={annonser} />
    return (
      <Tomt ikon="tag" rubrik="Inga annonser än" text="Har du en båt, en motor eller något annat från bryggan att sälja? Lägg upp den första annonsen.">
        <Link href="/forum/loppis/ny-annons" className="fo-ny">Lägg upp annons</Link>
      </Tomt>
    )
  }
  if (tradar.length === 0) {
    return (
      <Tomt ikon={kategori.iconName} rubrik="Inga diskussioner än" text={`Undrar du något om ${kategori.name.toLowerCase()}? Fråga här, eller berätta något du själv har lärt dig.`}>
        <Link href={`/forum/ny-trad?kategori=${kategori.id}`} className="fo-ny">Ställ den första frågan</Link>
      </Tomt>
    )
  }
  return (
    <>
      <h2 className="sr-only">Diskussioner</h2>
      <TradLista rader={tradar.map(tillRad)} />
    </>
  )
}
