import Link from 'next/link'

/** Rutan där utloggade kommer in på en annons i Loppis. Kommer tillbaka till annonsen efteråt. I diskussionerna går det att skriva direkt, se ForumReplyForm. */
export default function TradInbjudan({ kategori, trad }: { kategori: string; trad: string }) {
  const tillbaka = `returnTo=/forum/${kategori}/${trad}`
  return (
    <div className="fo-ruta fo-inbjudan">
      <h2>Vill du kontakta säljaren?</h2>
      <p>Skapa konto eller logga in för att skicka meddelande och kommentera annonser.</p>
      <div>
        <Link href={`/logga-in?mode=ny&${tillbaka}`} className="fo-ny">Skapa konto</Link>
        <Link href={`/logga-in?mode=login&${tillbaka}`} className="fo-ny fo-ny--ljus">Logga in</Link>
      </div>
    </div>
  )
}
