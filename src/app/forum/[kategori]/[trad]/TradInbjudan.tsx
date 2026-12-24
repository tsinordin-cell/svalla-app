import Link from 'next/link'

/** Rutan där utloggade kommer in i diskussionen. Kommer tillbaka till tråden efteråt. */
export default function TradInbjudan({ kategori, trad }: { kategori: string; trad: string }) {
  const loppis = kategori === 'loppis'
  const tillbaka = `returnTo=/forum/${kategori}/${trad}`
  return (
    <div className="fo-ruta fo-inbjudan">
      <h2>{loppis ? 'Vill du kontakta säljaren?' : 'Vill du vara med och svara?'}</h2>
      <p>
        {loppis
          ? 'Skapa konto eller logga in för att skicka meddelande och kommentera annonser.'
          : 'Skapa konto eller logga in för att svara, gilla och bevaka tråden.'}
      </p>
      <div>
        <Link href={`/logga-in?mode=ny&${tillbaka}`} className="fo-ny">Skapa konto</Link>
        <Link href={`/logga-in?${tillbaka}`} className="fo-ny fo-ny--ljus">Logga in</Link>
      </div>
    </div>
  )
}
