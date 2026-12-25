import Link from 'next/link'
import type { ForumThread } from '@/lib/forum'
import { ofragor } from '@/lib/forumO'
import TradLista, { tillRad } from '../../TradLista'
import Tomt from '../../Tomt'
import { Pil } from '../../Ikoner'

/** Öns diskussioner och färdiga frågor att börja med. Få diskussioner får också förslag: då är sidan aldrig en återvändsgränd. */
export default function OForum({ o, tradar }: { o: { slug: string; namn: string }; tradar: ForumThread[] }) {
  const ny = `/forum/ny-trad?island=${o.slug}`
  const forslag = tradar.length < 5 && (
    <>
      <div className="fo-h"><h2>{tradar.length > 0 ? 'Undrar du något annat?' : 'Eller börja med en av de här'}</h2></div>
      <ul className="fo-lista">
        {ofragor(o.slug).map(fraga => (
          <li key={fraga}>
            <Link href={`${ny}&titel=${encodeURIComponent(fraga)}`} className="fo-lank-rad"><span>{fraga}</span><Pil /></Link>
          </li>
        ))}
      </ul>
    </>
  )
  return (
    <>
      {tradar.length > 0 ? (
        <>
          <h2 className="sr-only">Diskussioner</h2>
          <TradLista rader={tradar.map(tillRad)} />
        </>
      ) : (
        <Tomt ikon="island" rubrik={`Bli den första att skriva om ${o.namn}`} text="Inga frågor är för enkla. Lokalkännedom är guld värd.">
          <Link href={ny} className="fo-ny">Skriv en egen fråga</Link>
        </Tomt>
      )}
      {forslag}
      <ul className="fo-lista fo-vidare">
        <li><Link href={`/o/${o.slug}`} className="fo-lank-rad"><span>Allt om {o.namn}</span><Pil /></Link></li>
        <li><Link href="/forum" className="fo-lank-rad"><span>Till forumets startsida</span><Pil /></Link></li>
      </ul>
    </>
  )
}
