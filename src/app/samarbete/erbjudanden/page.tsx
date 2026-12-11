import type { Metadata } from 'next'
import Link from 'next/link'
import SvallaLogo from '@/components/SvallaLogo'
import Icon from '@/components/Icon'
import { OBILDER } from '@/app/o/obilder.generated'
import { ALL_ISLANDS, ANTAL_OAR } from '@/app/o/island-data'
import { omradeFor } from '@/lib/kalender'
import Demo from './Demo'

/**
 * SÄLJSIDA: VAD HÄNDER I SKÄRGÅRDEN, för verksamheter (förhandsvisning 2026-12-03).
 * Claes visar den i mötet. Demoläget visar verksamhetens eget kort direkt.
 *
 * Sant på sidan: antalet öar räknas ur island-data. "Gratis under piloten", "betald plats
 * märks alltid Reklam" och "ni godkänner texten" är reglerna i superprompten version 2.
 * Inga påhittade siffror och inga citat. Rapporten visas utan siffror.
 * Oindexerad och olänkad, som /samarbete/hotell.
 */
export const metadata: Metadata = {
  title: { absolute: 'Sätt det som händer hos er i skärgårdens kalender | Svalla' },
  description: 'Fisksoppa i helgen, bastu på fredag eller vinterplatser i hamnen. Så syns det som händer hos er på Svalla, dagen det gäller.',
  robots: { index: false, follow: false },
}

const MEJL = 'info@svalla.se'
const MAILTO = `mailto:${MEJL}?subject=${encodeURIComponent('Vi vill vara med i Vad händer i skärgården')}&body=${encodeURIComponent('Hej Svalla!\n\nVi vill gärna vara med i kalendern.\n\nVerksamhetens namn:\nÖ eller ort:\nVad som händer hos oss, och när:\nKontaktperson:\n\nHälsningar\n')}`

export default function ErbjudandenSalj() {
  const idag = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
  const bild = (slug: string) => {
    const b = OBILDER[slug]
    return b ? { url: b.url, fotograf: b.fotograf, licens: b.licens } : undefined
  }
  const oar = ALL_ISLANDS
    .map(o => ({ slug: o.slug, name: o.name, omrade: omradeFor(o.region), bild: bild(o.slug) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'sv'))
  const hero = bild('sandhamn')
  const slut = bild('smogen') ?? hero
  const heroStil = hero ? { backgroundImage: `linear-gradient(180deg, rgba(8,24,38,.35) 0%, rgba(8,24,38,.2) 40%, rgba(8,24,38,.85) 100%), url('${hero.url}')` } : undefined
  const slutStil = slut ? { backgroundImage: `linear-gradient(180deg, rgba(8,24,38,.55), rgba(8,24,38,.88)), url('${slut.url}')` } : undefined

  return (
    <div className="se">
      <style>{CSS}</style>

      <header className="se-topp">
        <Link href="/" aria-label="Svalla, till startsidan"><SvallaLogo height={22} color="#0d2440" /></Link>
        <span>För verksamheter i skärgården</span>
      </header>

      <section className="se-hero" style={heroStil}>
        <div className="se-hero-inre">
          <span className="se-gratis">Gratis under piloten</span>
          <h1>Händer det något hos er? Sätt det i skärgårdens kalender.</h1>
          <p>Fisksoppa i helgen, bastu på fredag, vinterplatser i hamnen. På Svalla syns det dagen det gäller, där folk planerar sin tur ut. När dagen har gått försvinner det av sig själv.</p>
          <div className="se-knappar">
            <a className="se-knapp" href="#demo">Prova med ert namn</a>
            <a className="se-knapp ljus" href={MAILTO}>Vi vill vara med</a>
          </div>
        </div>
        {hero && <i className="se-foto">Foto: {hero.fotograf}, {hero.licens}</i>}
      </section>

      <section className="se-del" id="demo">
        <div className="se-rubrik">
          <small>Se det direkt</small>
          <h2>Ert kort, som besökaren ser det</h2>
          <p>Skriv ert namn, välj ön och vad som händer. Kortet till höger är exakt det som visas i kalendern. Ingenting sparas eller skickas.</p>
        </div>
        <Demo idag={idag} oar={oar} />
      </section>

      <section className="se-del">
        <div className="se-rubrik">
          <small>Fyra vägar in</small>
          <h2>Ni behöver inte logga in för att vara med</h2>
          <p>Tre av vägarna kräver inget konto. Ett konto behövs först när ni vill se hur det gick.</p>
        </div>
        <div className="se-fyra">
          <article><span className="se-ikon"><Icon name="clipboard" size={20} /></span><b>Klistra in</b><p>Klistra in ert senaste inlägg. Fälten fylls i ur er text, och ni godkänner.</p></article>
          <article><span className="se-ikon"><Icon name="camera" size={20} /></span><b>Fotografera affischen</b><p>Ta en bild på lappen vid kassan. Samma sak: ni ser kortet och säger ja.</p></article>
          <article><span className="se-ikon"><Icon name="mail" size={20} /></span><b>Skicka ett mejl</b><p>En rad om vad som händer och när, till <a href={MAILTO}>{MEJL}</a>. Vi lägger in det.</p></article>
          <article><span className="se-ikon"><Icon name="handshake" size={20} /></span><b>Låt oss göra det</b><p>Vi skriver kortet ur det ni berättar och lägger upp det när ni har sagt ja till texten.</p></article>
        </div>
      </section>

      <section className="se-del">
        <div className="se-rubrik">
          <small>Därför säger ni ja</small>
          <h2>Lite jobb, rätt dag, rätt ö</h2>
        </div>
        <ul className="se-lista">
          <li><Icon name="check" size={18} stroke={2.6} /><span><b>Gratis under piloten</b>Det kostar inget att lägga upp. Betald plats kan komma senare och märks då alltid Reklam.</span></li>
          <li><Icon name="calendar" size={18} /><span><b>Syns dagen det gäller</b>Besökaren väljer i dag, i helgen eller en dag längre fram och ser det som händer just då.</span></li>
          <li><Icon name="pin" size={18} /><span><b>På rätt ö</b>Kortet visar er ö, och Svalla har sidor om {ANTAL_OAR.toLocaleString('sv-SE')} öar med båtar dit, mat och boende.</span></li>
          <li><Icon name="sparkles" size={18} /><span><b>Inget att underhålla</b>När dagen har gått försvinner kortet. Inga gamla erbjudanden ligger kvar.</span></li>
          <li><Icon name="star" size={18} /><span><b>I seriöst sällskap</b>Det mesta på Svalla är källgranskat, och reklam märks alltid. Er text står som er text.</span></li>
        </ul>
      </section>

      <section className="se-del">
        <div className="se-rapport-ram">
          <div className="se-rubrik">
            <small>Ni ser vad det ger</small>
            <h2>Efteråt får ni en enkel rapport</h2>
            <p>Hur många som såg ert kort, hur många som gick vidare till er och hur många som sparade det. Bara besökare som har sagt ja till statistik räknas, och det står i rapporten.</p>
            <p className="se-svag">Vi lovar inga siffror i förväg. De fylls i när piloten är igång.</p>
          </div>
          <div className="se-rapport" aria-label="Så ser rapporten ut, utan siffror">
            <div className="se-rapport-topp"><small>Rapport</small><b>Ert erbjudande</b><span className="se-ex">Exempel</span></div>
            {['Visningar av kortet', 'Klick till er sida', 'Sparade av besökare'].map((t, i) => (
              <div className="se-stapel" key={t}><span>{t}</span><b>…</b><i style={{ width: `${88 - i * 26}%` }} /></div>
            ))}
          </div>
        </div>
      </section>

      <section className="se-del">
        <div className="se-rubrik"><small>Vanliga invändningar</small><h2>Det ni kanske undrar</h2></div>
        <div className="se-fragor">
          <details open><summary>Vi har inte tid.</summary><p>Klistra in ett inlägg ni redan skrivit, eller ta en bild på affischen. Hinner ni inte det, skicka en rad till {MEJL} så lägger vi in det.</p></details>
          <details><summary>Vi har redan Instagram.</summary><p>Behåll det. Här når ni dem som planerar en tur ut och letar efter vad som händer en viss dag. Länka gärna till ert inlägg från kortet.</p></details>
          <details><summary>Vad kostar det?</summary><p>Ingenting under piloten. Om betald plats kommer senare märks den alltid Reklam, och det gratis kortet finns kvar.</p></details>
          <details><summary>Kan ni skriva något om oss som inte stämmer?</summary><p>Vi publicerar er egen text och ni ser kortet innan det syns. Hittar ni ett fel rättar vi det.</p></details>
          <details><summary>Får vi skriva rabatt i procent?</summary><p>Hellre det som ingår, till exempel “kaffet ingår” eller “sen utcheckning”. Anger ni procent ska den gälla mot lägsta priset de senaste 30 dagarna, och det intygar ni när ni lägger upp. Svalla räknar aldrig ut besparingar.</p></details>
          <details><summary>Vad händer när dagen har gått?</summary><p>Kortet försvinner ur kalendern av sig självt. Ni behöver inte göra något.</p></details>
        </div>
      </section>

      <section className="se-slut" style={slutStil}>
        <SvallaLogo height={30} color="#ffffff" />
        <h2>Det som händer hos er, där folk planerar sin tur.</h2>
        <p>Skicka en rad om vad som händer och när, så lägger vi upp ert första kort.</p>
        <div className="se-knappar">
          <a className="se-knapp" href={MAILTO}>Vi vill vara med</a>
          <Link className="se-knapp ljus" href="/erbjudanden">Se kalendern</Link>
        </div>
        {slut && <i className="se-foto">Foto: {slut.fotograf}, {slut.licens}</i>}
      </section>

      <footer className="se-fot">
        <span>Svalla · Skärgården börjar här · <a href={`mailto:${MEJL}`}>{MEJL}</a></span>
        <span>Kortet i demon, erbjudandena i kalendern och rapporten är exempel. Antalet öar räknas ur Svallas egen data.</span>
      </footer>
    </div>
  )
}

const CSS = `
.se{background:#f3ece0;color:#192830;font-family:Inter,system-ui,sans-serif;overflow-x:clip}
.se h1,.se h2{font-family:'Playfair Display',Georgia,serif;font-weight:400;color:inherit;margin:0}
.se a{color:inherit}
.fb-flytande{display:none!important}
.se-topp{display:flex;align-items:center;justify-content:space-between;gap:16px;max-width:1160px;margin:0 auto;padding:18px 24px}
.se-topp span{font-size:12.5px;color:#52717f}
.se-hero{position:relative;min-height:74vh;display:flex;align-items:flex-end;background:#0d2440 center/cover no-repeat;color:#fff;margin:0 16px;border-radius:28px;overflow:hidden}
.se-hero-inre{max-width:1160px;width:100%;margin:0 auto;padding:48px 40px 60px}
.se-gratis{display:inline-block;font-size:11.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#1e6b4f;background:#dff0e6;border-radius:999px;padding:6px 12px}
.se-hero h1{font-size:clamp(36px,6.2vw,76px);line-height:1.02;margin:16px 0 18px;max-width:900px;text-shadow:0 2px 18px rgba(0,0,0,.25)}
.se-hero p{font-size:clamp(16px,1.6vw,19px);line-height:1.6;max-width:620px;margin:0 0 26px;color:rgba(255,255,255,.92);text-shadow:0 1px 10px rgba(0,0,0,.3)}
.se-knappar{display:flex;flex-wrap:wrap;gap:12px}
.se-knapp{display:inline-flex;align-items:center;height:52px;padding:0 26px;border-radius:999px;background:#c8642a;color:#fff!important;font-weight:700;font-size:15.5px;text-decoration:none;box-shadow:0 8px 24px rgba(200,100,42,.35)}
.se-knapp.ljus{background:rgba(255,255,255,.14);border:1.5px solid rgba(255,255,255,.7);box-shadow:none}
.se-foto{position:absolute;right:18px;bottom:12px;font-size:10.5px;font-style:normal;color:rgba(255,255,255,.75)}
.se-del{max-width:1160px;margin:0 auto;padding:80px 24px 0}
.se-rubrik{max-width:680px;margin-bottom:28px}
.se-rubrik small{font-size:11.5px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#b5591a}
.se-rubrik h2{font-size:clamp(30px,4.2vw,48px);line-height:1.08;margin:10px 0 12px;color:#0d2440}
.se-rubrik p{font-size:16.5px;line-height:1.6;color:#3d5664;margin:0}
.se-svag{font-size:13.5px!important;color:#6b7f88!important;margin-top:12px!important}
.se-fyra{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.se-fyra article{background:#fffdf8;border-radius:20px;padding:24px;border:1px solid rgba(150,110,60,.14)}
.se-ikon{width:44px;height:44px;border-radius:50%;background:#fde9c8;color:#b5591a;display:flex;align-items:center;justify-content:center;margin-bottom:16px}
.se-fyra b{display:block;font-family:'Playfair Display',Georgia,serif;font-size:21px;font-weight:400;color:#0d2440;margin-bottom:6px}
.se-fyra p{margin:0;font-size:14.5px;line-height:1.55;color:#3d5664}
.se-fyra a{color:#b5591a;font-weight:600}
.se-lista{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.se-lista li{display:flex;gap:14px;align-items:flex-start;background:#fffdf8;border-radius:18px;padding:18px 20px;border:1px solid rgba(150,110,60,.14);font-size:15px;line-height:1.55;color:#3d5664}
.se-lista li>svg{flex-shrink:0;margin-top:3px;color:#c8642a}
.se-lista b{display:block;color:#0d2440;font-size:16.5px;margin-bottom:2px}
.se-rapport-ram{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,460px);gap:48px;align-items:center;background:#fffdf8;border-radius:28px;padding:44px;border:1px solid rgba(150,110,60,.14)}
.se-rapport-ram .se-rubrik{margin:0}
.se-rapport{background:#f3ece0;border-radius:22px;padding:26px;display:grid;gap:18px}
.se-rapport-topp{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}
.se-rapport-topp small{width:100%;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#b5591a}
.se-rapport-topp b{font-family:'Playfair Display',Georgia,serif;font-size:26px;font-weight:400;color:#0d2440}
.se-ex{display:inline-block;font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#7a5a1e;background:#fbe8c0;border:1px dashed #c9a35a;border-radius:999px;padding:3px 9px}
.se-stapel{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;align-items:end}
.se-stapel span{font-size:14.5px;color:#3d5664}
.se-stapel b{font-family:'Playfair Display',Georgia,serif;font-size:24px;font-weight:400;color:#9aa9b0;line-height:1}
.se-stapel i{grid-column:1/-1;height:8px;border-radius:4px;background:repeating-linear-gradient(90deg,rgba(200,100,42,.45) 0 10px,rgba(200,100,42,.2) 10px 20px)}
.se-fragor{display:grid;gap:10px;max-width:760px}
.se-fragor details{background:#fffdf8;border-radius:16px;border:1px solid rgba(150,110,60,.14);padding:0 22px}
.se-fragor summary{cursor:pointer;list-style:none;padding:18px 0;font-weight:700;font-size:16px;color:#0d2440;display:flex;justify-content:space-between;gap:12px}
.se-fragor summary::-webkit-details-marker{display:none}
.se-fragor summary::after{content:'+';font-size:22px;line-height:1;color:#b5591a}
.se-fragor details[open] summary::after{content:'\\2212'}
.se-fragor p{margin:0 0 18px;font-size:15px;line-height:1.6;color:#3d5664}
.se-slut{position:relative;margin:96px 16px 0;border-radius:28px;overflow:hidden;background:#0d2440 center/cover no-repeat;color:#fff;padding:96px 24px 104px;text-align:center;display:flex;flex-direction:column;align-items:center}
.se-slut h2{font-size:clamp(32px,5vw,58px);line-height:1.05;margin:22px 0 14px;max-width:860px}
.se-slut p{font-size:17px;line-height:1.6;color:rgba(255,255,255,.88);margin:0 0 28px}
.se-slut .se-knappar{justify-content:center}
.se-fot{max-width:1160px;margin:0 auto;padding:28px 24px 48px;display:flex;flex-direction:column;gap:6px;font-size:12.5px;color:#6b7f88}
.se-fot a{color:#b5591a}
@media (max-width:980px){
  .se-fyra{grid-template-columns:repeat(2,minmax(0,1fr))}
  .se-lista{grid-template-columns:minmax(0,1fr)}
  .se-rapport-ram{grid-template-columns:minmax(0,1fr);gap:28px;padding:30px 22px}
}
@media (max-width:640px){
  .se-topp{padding:14px 18px}
  .se-topp span{display:none}
  .se-hero{margin:0 10px;min-height:82vh;border-radius:22px}
  .se-hero-inre{padding:30px 22px 44px}
  .se-knapp{height:50px;padding:0 22px;font-size:15px}
  .se-del{padding:60px 16px 0}
  .se-fyra{grid-template-columns:minmax(0,1fr)}
  .se-slut{margin:72px 10px 0;padding:72px 22px 84px;border-radius:22px}
}
`
