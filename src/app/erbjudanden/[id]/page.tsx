import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import SidHuvud from '@/components/SidHuvud'
import PublicFooter from '@/components/PublicFooter'
import Icon from '@/components/Icon'
import { ALL_ISLANDS } from '@/app/o/island-data'
import { OBILDER } from '@/app/o/obilder.generated'
import { aktuellaDatum } from '@/lib/skargardsdatum'
import { EXEMPEL, exempelPost, typInfo, periodText, dagNr, manad, veckodag, omradeFor } from '@/lib/kalender'

/**
 * /erbjudanden/[id]: ett erbjudandes egen sida (förhandsvisning 2026-12-03).
 * Alla erbjudanden är exempel: påhittad verksamhet på en riktig ö. Ön, bilden och
 * fotografen är riktiga. Oindexerad, eftersom ett erbjudande är kortlivat.
 */
export const revalidate = 3600

export function generateStaticParams() {
  return EXEMPEL.map(e => ({ id: e.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const e = EXEMPEL.find(x => x.id === id)
  if (!e) return { robots: { index: false, follow: false } }
  return {
    title: { absolute: `${e.rubrik} | Vad händer i skärgården | Svalla` },
    description: e.text,
    robots: { index: false, follow: true },
  }
}

export default async function ErbjudandeSida({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const e = EXEMPEL.find(x => x.id === id)
  const o = e ? ALL_ISLANDS.find(x => x.slug === e.o) : undefined
  if (!e || !o) notFound()

  const idag = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
  const b = OBILDER[o.slug]
  const bild = b ? { url: b.url, fotograf: b.fotograf, licens: b.licens } : undefined
  const p = exempelPost(e, idag, { slug: o.slug, name: o.name, region: o.region }, bild)
  const typ = typInfo(p.typ)

  // Mer på ön: andra exempel på samma ö eller i samma område, och riktiga datum som länkar till ön.
  const fler = EXEMPEL.filter(x => x.id !== e.id)
    .flatMap(x => {
      const ox = ALL_ISLANDS.find(y => y.slug === x.o)
      return ox && omradeFor(ox.region) === omradeFor(o.region) ? [{ x, o: ox }] : []
    })
    .slice(0, 3)
  const datumPaOn = aktuellaDatum(idag).filter(d => d.lank.href === `/o/${o.slug}`).slice(0, 2)

  return (
    <div style={{ minHeight: '100vh', background: '#f3ece0' }}>
      <SidHuvud />
      <style>{CSS}</style>
      <div className="eb">
        <nav className="eb-smula" aria-label="Brödsmulor">
          <Link href="/erbjudanden">Vad händer i skärgården</Link><span aria-hidden="true">/</span><span>{o.name}</span>
        </nav>

        <article className="eb-kort">
          <div className="eb-bild" style={bild ? { backgroundImage: `linear-gradient(180deg, rgba(8,24,38,.05), rgba(8,24,38,.55)), url('${bild.url}')` } : undefined}>
            <span className="eb-ex">Exempel</span>
            {p.reklam && <span className="eb-reklam">Reklam</span>}
            {bild && <i>Foto: {bild.fotograf}, {bild.licens}</i>}
          </div>

          <div className="eb-inre">
            <div className="eb-huvud">
              <div className="eb-bricka" aria-hidden="true">
                <small>{p.start === idag ? 'i dag' : veckodag(p.start)}</small>
                <b>{dagNr(p.start)}</b>
                <em>{manad(p.start)}</em>
              </div>
              <div>
                <span className="eb-typ"><Icon name={typ.ikon} size={22} malad />{typ.namn}</span>
                <h1>{p.rubrik}</h1>
                <p className="eb-vem"><Icon name="pin" size={15} /> {e.verksamhet}, <Link href={`/o/${o.slug}`}>{o.name}</Link></p>
              </div>
            </div>

            <dl className="eb-fakta">
              <div><dt>När</dt><dd>{p.upprepas ? `${p.upprepas}, ${periodText(p.start, p.slut)}` : periodText(p.start, p.slut)}</dd></div>
              <div><dt>Villkor</dt><dd>{e.villkor}</dd></div>
            </dl>

            <section className="eb-text">
              <h2>Från {e.verksamhet}</h2>
              <p>{e.text}</p>
              <p>{e.mer}</p>
              <p className="eb-kalla">Texten kommer från verksamheten. Svalla har inte prövat erbjudandet. Exemplet är påhittat och visar hur en sida ser ut.</p>
            </section>

            <div className="eb-knappar">
              <span className="eb-knapp" aria-disabled="true">Till verksamhetens sida</span>
              <Link href={`/o/${o.slug}`} className="eb-knapp ljus">Allt om {o.name}</Link>
            </div>
            <p className="eb-svag">I exemplet finns ingen riktig verksamhet att gå vidare till. Skarpt går knappen till verksamhetens egen sida eller bokning.</p>
          </div>
        </article>

        {(fler.length > 0 || datumPaOn.length > 0) && (
          <section className="eb-mer">
            <h2>Mer i samma del av skärgården</h2>
            <div className="eb-mer-lista">
              {datumPaOn.map(d => (
                <Link key={d.iso + d.vad} href={d.lank.href} className="eb-mer-kort datum">
                  <small>{d.nar} · Källgranskat</small><b>{d.kort ?? d.vad}</b>
                </Link>
              ))}
              {fler.map(({ x, o: ox }) => (
                <Link key={x.id} href={`/erbjudanden/${x.id}`} className="eb-mer-kort">
                  <small>{ox.name} · Exempel</small><b>{x.rubrik}</b>
                </Link>
              ))}
            </div>
            <Link href="/erbjudanden" className="eb-tillbaka"><Icon name="chevronLeft" size={16} stroke={2.2} />Hela kalendern</Link>
          </section>
        )}
      </div>
      <PublicFooter />
    </div>
  )
}

const CSS = `
.eb{max-width:880px;margin:0 auto;padding:18px 16px 64px;color:#192830;font-family:Inter,system-ui,sans-serif}
.eb h1,.eb h2{font-family:'Playfair Display',Georgia,serif;font-weight:400;color:#0d2440;margin:0}
.eb-smula{display:flex;gap:8px;font-size:13.5px;color:#52717f;margin-bottom:14px}
.eb-smula a{color:#b5591a;font-weight:600;text-decoration:none}
.eb-kort{background:#fffdf8;border-radius:26px;overflow:hidden;border:1px solid rgba(150,110,60,.16);box-shadow:0 14px 40px rgba(60,40,15,.1)}
.eb-bild{position:relative;height:clamp(220px,38vw,360px);background:#0d2440 center/cover no-repeat}
.eb-bild i{position:absolute;right:14px;bottom:10px;font-size:10.5px;font-style:normal;color:rgba(255,255,255,.85)}
.eb-ex,.eb-reklam{position:absolute;top:16px;font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;border-radius:999px;padding:4px 10px}
.eb-ex{left:16px;color:#7a5a1e;background:#fbe8c0;border:1px dashed #c9a35a}
.eb-reklam{right:16px;color:#3d5664;background:#fff}
.eb-inre{padding:24px 22px 28px;display:flex;flex-direction:column;gap:20px}
.eb-huvud{display:grid;grid-template-columns:74px minmax(0,1fr);gap:18px;align-items:start}
.eb-bricka{background:#0d2440;color:#fff;border-radius:16px;height:90px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.eb-bricka small{font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;opacity:.8}
.eb-bricka b{font-family:'Playfair Display',Georgia,serif;font-weight:400;font-size:34px;line-height:1}
.eb-bricka em{font-style:normal;font-size:12px;font-weight:700;color:#f2a25c}
.eb-typ{display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#b5591a}
.eb h1{font-size:clamp(28px,4.4vw,44px);line-height:1.08;margin:6px 0 8px}
.eb-vem{margin:0;font-size:15px;font-weight:600;color:#0d2440;line-height:1.45}
.eb-vem svg{display:inline-block;vertical-align:-2px;margin-right:4px}
.eb-vem a{color:#b5591a}
.eb-fakta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0}
.eb-fakta div{background:#f3ece0;border-radius:14px;padding:12px 14px}
.eb-fakta dt{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#b5591a;margin-bottom:3px}
.eb-fakta dd{margin:0;font-size:15px;line-height:1.45;color:#0d2440;font-weight:600}
.eb-text h2{font-size:24px;margin-bottom:8px}
.eb-text p{margin:0 0 10px;font-size:16px;line-height:1.65;color:#3d5664}
.eb-text p.eb-kalla{font-size:13px;color:#6b7f88;border-left:3px solid #e8dfcf;padding-left:10px}
.eb-knappar{display:flex;flex-wrap:wrap;gap:10px}
.eb-knapp{display:inline-flex;align-items:center;height:50px;padding:0 22px;border-radius:999px;background:#c8642a;color:#fff;font-weight:700;font-size:15px;text-decoration:none;opacity:.55;cursor:not-allowed}
.eb-knapp.ljus{background:#fff;color:#0d2440;border:1.5px solid rgba(13,36,64,.2);opacity:1;cursor:pointer}
.eb-svag{margin:-8px 0 0;font-size:12.5px;color:#6b7f88}
.eb-mer{margin-top:36px}
.eb-mer h2{font-size:26px;margin-bottom:14px}
.eb-mer-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
.eb-mer-kort{display:flex;flex-direction:column;gap:4px;background:#fffdf8;border:1px solid rgba(150,110,60,.16);border-radius:16px;padding:14px 16px;text-decoration:none;color:#0d2440}
.eb-mer-kort.datum{background:#fffaf0;border-color:rgba(201,163,90,.45)}
.eb-mer-kort small{font-size:11.5px;font-weight:700;color:#b5591a}
.eb-mer-kort b{font-size:15.5px;line-height:1.35}
.eb-mer-kort:hover{border-color:#c8642a}
.eb-tillbaka{display:inline-flex;align-items:center;gap:4px;margin-top:16px;font-weight:700;color:#0d2440;text-decoration:none}
@media (max-width:480px){
  .eb-inre{padding:20px 16px 24px}
  .eb-huvud{grid-template-columns:62px minmax(0,1fr);gap:14px}
  .eb-bricka{height:78px}
  .eb-fakta{grid-template-columns:minmax(0,1fr)}
}
`
