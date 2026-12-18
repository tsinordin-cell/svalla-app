import type { Metadata } from 'next'
import Link from 'next/link'
import EmailSignup from '@/components/EmailSignup'
import SvallaLogo from '@/components/SvallaLogo'
import BackButtonInline from '@/components/BackButtonInline'
import { toppbild, vagbild, type Bild } from '@/lib/platsbilder'

// OMSKRIVEN 2026-09-21. Sidan lovade "varannan tisdag" och visade ett "utdrag ur
// utgåva #1 — skickas 12 aug 2026" samt "Nästa brev skickas Tisdag 12 aug 2026".
// MÄTT: email_log innehåller bara välkomst- och påminnelsemejl; inget nyhetsbrev
// har skickats. Smakprovet innehöll dessutom obelagda uppgifter (vattentemperatur,
// stängningsdatum, en avgångstid från Stavsnäs). Sidan lovar nu bara det som
// stämmer: vad brevet handlar om, inga annonser, avregistrering när man vill.
//
// NY GRAFIK 2026-11-29 (Thomas: "Vi borde uppdatera det grafiska på dessa sidor"):
// samma formspråk som ösidorna (Navet). Toppbild med foto i stället för den blå
// toningen, Playfair i rubrikerna, sandfärgad yta och fotokort. Alla foton kommer ur
// platsbilder.ts (fria licenser) och visar fotograf och licens, precis som på ösidorna.
// Texten är oförändrad.

export const metadata: Metadata = {
  title: 'Skärgårdsnyheter: nyhetsbrevet om skärgården',
  description: 'Nya guider, säsongsstarter och ändringar som påverkar turen ut, när det händer något. Gratis, inga annonser.',
  alternates: { canonical: 'https://svalla.se/nyhetsbrev' },
}

const INNEHALL: { t: string; d: string; foto: Bild | undefined; plats: string }[] = [
  { t: 'Säsongen drar igång', d: 'När krogar, gästhamnar och sommarlinjer öppnar, med länk till den som driver dem.', foto: toppbild('moja'), plats: 'Möja' },
  { t: 'Nya och uppdaterade guider', d: 'Öar, badplatser och färdvägar, med källan angiven för varje uppgift.', foto: toppbild('uto'), plats: 'Utö' },
  { t: 'Ändringar som påverkar resan', d: 'Nya tidtabeller och linjer som flyttas, så att du inte står på fel brygga.', foto: vagbild('vaxholm', 'dag'), plats: 'Vaxholm' },
]

const TOPP = toppbild('sandhamn')

function kredit(f: Bild | undefined, plats: string) {
  return f ? `${plats}. Foto: ${f.fotograf}, ${f.licens}` : ''
}

const CSS = `
.nb{min-height:100vh;background:#f7f1e7;color:#0d2440}
.nb-topp{position:relative;display:flex;flex-direction:column;justify-content:space-between;min-height:clamp(520px,78vh,720px);color:#fff;background:#1e5c82 center/cover no-repeat}
.nb-topp::before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,24,38,.45) 0%,rgba(8,24,38,.3) 40%,rgba(8,24,38,.86) 100%)}
.nb-rad{position:relative;width:100%;max-width:1080px;margin:0 auto;padding:calc(14px + env(safe-area-inset-top,0px)) 20px 0;display:flex;align-items:center;justify-content:space-between}
.nb-inre{position:relative;width:100%;max-width:1080px;margin:0 auto;padding:40px 20px 72px;text-shadow:0 1px 12px rgba(0,0,0,.35)}
.nb-eti{font:700 12.5px Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#f2c27a;margin:0 0 12px}
.nb-h1{font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:clamp(40px,7vw,76px);line-height:1;letter-spacing:-.02em;margin:0 0 14px;max-width:14ch;text-wrap:balance}
.nb-ingress{font-size:clamp(16px,2vw,19px);line-height:1.5;margin:0 0 24px;max-width:46ch;color:rgba(255,255,255,.95)}
.nb-form{max-width:460px;text-shadow:none}
.nb-fot{font-size:12.5px;color:rgba(255,255,255,.75);margin:10px 0 0}
.nb-kredit{position:absolute;right:12px;bottom:40px;font-size:10px;color:rgba(255,255,255,.7);text-shadow:none}
.nb-yta{position:relative;margin-top:-30px;background:#f7f1e7;border-radius:28px 28px 0 0;padding:34px 0 0}
.nb-sek{max-width:1080px;margin:0 auto;padding:0 20px}
.nb-h2{font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:clamp(26px,3.4vw,36px);line-height:1.12;letter-spacing:-.01em;margin:0}
.nb-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:18px}
.nb-kort{position:relative;display:flex;flex-direction:column;justify-content:flex-end;min-height:240px;padding:18px;border-radius:20px;overflow:hidden;color:#fff;background:#1e5c82 center/cover no-repeat}
.nb-kort::before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,24,38,0) 25%,rgba(8,24,38,.85) 100%)}
.nb-kort>*{position:relative}
.nb-kort h3{font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:22px;line-height:1.15;margin:0 0 6px}
.nb-kort p{font-size:14.5px;line-height:1.5;margin:0;color:rgba(255,255,255,.92)}
.nb-kort-kredit{position:absolute;top:10px;right:12px;max-width:75%;text-align:right;font-size:10px;line-height:1.3;color:rgba(255,255,255,.8);text-shadow:0 1px 2px rgba(0,0,0,.55)}
.nb-not{font-size:16px;line-height:1.7;color:#3d5865;margin:22px 0 0;max-width:62ch}
.nb-botten{max-width:560px;margin:52px auto 0;padding:0 20px}
.nb-lankar{text-align:center;padding:44px 20px 64px;font-size:14px}
.nb-lankar a{color:#1e5c82;font-weight:600;text-decoration:none}
.nb-lankar span{margin:0 12px;color:#5b7280}
@media (max-width:760px){
  .nb-grid{grid-template-columns:1fr}
  .nb-kort{min-height:200px}
  .nb-inre{padding:28px 16px 56px}
  .nb-kredit{bottom:36px}
}
`

export default function NyhetsbrevPage() {
  return (
    <div className="nb under-klockan under-klockan--mork">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <header className="nb-topp" style={TOPP ? { backgroundImage: `url("${TOPP.url}")` } : undefined}>
        {/* Tillbaka och logga (Tom 2026-11-20). Tillbaka går till föregående sida,
            annars startsidan; loggan leder alltid till startsidan. */}
        <div className="nb-rad">
          <BackButtonInline fallback="/" ljus />
          <Link href="/" aria-label="Svalla, till startsidan" style={{ display: 'inline-flex' }}>
            <SvallaLogo height={26} color="#ffffff" />
          </Link>
          <div style={{ width: 36 }} aria-hidden />
        </div>
        <div className="nb-inre">
          <p className="nb-eti">Skärgårdsnyheter</p>
          <h1 className="nb-h1">Skärgården i inkorgen: när det händer något</h1>
          <p className="nb-ingress">Nya guider, säsongsstarter och ändringar som påverkar turen ut. Gratis och utan annonser.</p>
          <div className="nb-form">
            <EmailSignup variant="inline" source="nyhetsbrev-page-hero" title="" description="" buttonLabel="Prenumerera" />
          </div>
          <p className="nb-fot">Avregistrera dig när du vill.</p>
        </div>
        {TOPP && <span className="nb-kredit">{kredit(TOPP, 'Sandhamn')}</span>}
      </header>

      <main className="nb-yta">
        <section className="nb-sek">
          <h2 className="nb-h2">Det här skriver vi om</h2>
          <div className="nb-grid">
            {INNEHALL.map(({ t, d, foto, plats }) => (
              <div key={t} className="nb-kort" style={foto ? { backgroundImage: `url("${foto.url}")` } : undefined}>
                {foto && <span className="nb-kort-kredit">{kredit(foto, plats)}</span>}
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
          <p className="nb-not">Skärgårdsnyheter är nytt. Vi skickar när vi har något som är värt din tid, inte för att fylla ett schema.</p>
        </section>

        <div className="nb-botten">
          <EmailSignup
            variant="card"
            source="nyhetsbrev-page-bottom"
            title="Prenumerera på Skärgårdsnyheter"
            description="Gratis, inga annonser. Avregistrera när du vill."
            buttonLabel="Prenumerera"
          />
        </div>

        <div className="nb-lankar">
          <Link href="/guider">Läs guiderna</Link>
          <span>·</span>
          <Link href="/">Utforska Svalla</Link>
        </div>
      </main>
    </div>
  )
}
