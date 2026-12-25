import Link from 'next/link'
import type { ForumThread } from '@/lib/forum'
import TradLista, { tillRad } from '../../TradLista'
import Tomt from '../../Tomt'
import { Pil } from '../../Ikoner'

/** Öns diskussioner, eller förslag på en första fråga. */
export default function OForum({ o, tradar }: { o: { slug: string; namn: string }; tradar: ForumThread[] }) {
  const ny = `/forum/ny-trad?island=${o.slug}`
  return (
    <>
      {tradar.length > 0 ? (
        <>
          <h2 className="sr-only">Diskussioner</h2>
          <TradLista rader={tradar.map(tillRad)} />
        </>
      ) : (
        <>
          <Tomt ikon="island" rubrik={`Bli den första att skriva om ${o.namn}`} text="Inga frågor är för enkla. Lokalkännedom är guld värd.">
            <Link href={ny} className="fo-ny">Skriv en egen fråga</Link>
          </Tomt>
          <div className="fo-h"><h2>Eller börja med en av de här</h2></div>
          <ul className="fo-lista">
            {[
              `Vad ska man inte missa på ${o.namn}?`,
              `Var äter man bäst på ${o.namn}?`,
              `Tips inför första besöket på ${o.namn}?`,
              `Hur tar man sig enklast till ${o.namn}?`,
              `Passar ${o.namn} för barn?`,
            ].map(fraga => (
              <li key={fraga}>
                <Link href={`${ny}&titel=${encodeURIComponent(fraga)}`} className="fo-lank-rad"><span>{fraga}</span><Pil /></Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <ul className="fo-lista fo-vidare">
        <li><Link href={`/o/${o.slug}`} className="fo-lank-rad"><span>Allt om {o.namn}</span><Pil /></Link></li>
        <li><Link href="/forum" className="fo-lank-rad"><span>Alla forumets kategorier</span><Pil /></Link></li>
      </ul>
    </>
  )
}
