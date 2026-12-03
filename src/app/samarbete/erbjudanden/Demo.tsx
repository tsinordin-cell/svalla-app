'use client'

import { useState } from 'react'
import Icon from '@/components/Icon'
import { Kort, KALENDER_CSS } from '@/app/erbjudanden/Kalender'
import { TYPER, laggTill, veckodag, veckodagNr, dagNr, manad, type KalenderPost, type Typ } from '@/lib/kalender'

/**
 * Demoläget på /samarbete/erbjudanden (Claes i ett möte): skriv verksamhetens namn och ö
 * och se kortet som besökaren ser det. Ingenting sparas eller skickas.
 *
 * "Gör ett utkast" använder enkla regler, inte AI: första meningen blir rubrik, resten text,
 * typen gissas ur några ord. Allt tas ur texten som klistrades in, inget läggs till.
 */

type O = { slug: string; name: string; omrade: KalenderPost['omrade']; bild?: { url: string; fotograf: string; licens: string } }
type Props = { idag: string; oar: O[] }

const MAN = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december']
const DAGAR = ['måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag', 'söndag']
const TYPORD: [Exclude<Typ, 'datum'>, RegExp][] = [
  ['hamn', /gästhamn|båtplats|gästplats|vinterplats|förtöj|septik|bränsle|tanka/i],
  ['upplevelse', /bastu|kajak|paddl|tur\b|turen|guide|vandring|fiske|dyk|cykel|uthyrning/i],
  ['evenemang', /quiz|konsert|musik|marknad|fest|spelar|uppträd|dans|bingo|trubadur/i],
  ['boende', /rum\b|rummen|natt|nätter|boende|övernatt|utcheckning|incheckning|stuga|vandrarhem|frukost ingår/i],
  ['mat', /meny|lunch|middag|soppa|fika|kaffe|mat|krog|restaurang|bord|räk|fisk|julbord|brunch|glögg/i],
]

function kapa(s: string, max: number): string {
  if (s.length <= max) return s
  const k = s.slice(0, max)
  return k.slice(0, Math.max(k.lastIndexOf(' '), max - 12)).replace(/[,;:]$/, '') + '…'
}

function utkast(rad: string, idag: string) {
  const ren = rad.replace(/\s+/g, ' ').trim()
  const meningar = (ren.match(/[^.!?]+[.!?]*/g) ?? []).map(m => m.trim()).filter(Boolean)
  const rubrik = kapa((meningar[0] ?? '').replace(/[.!?]+$/, ''), 70)
  const text = kapa(meningar.slice(1).join(' '), 220)
  const typ = TYPORD.find(([, re]) => re.test(ren))?.[0]
  const dag = ren.match(new RegExp(`varje (${DAGAR.join('|')}|helg)`, 'i'))
  const upprepas = dag ? 'Varje ' + (dag[1] ?? '').toLowerCase() : undefined
  const ar = Number(idag.slice(0, 4))
  const datum = Array.from(ren.matchAll(new RegExp(`(\\d{1,2})\\s+(${MAN.join('|')})`, 'gi'))).map(m => {
    const man = MAN.indexOf((m[2] ?? '').toLowerCase()) + 1
    const iso = (y: number) => `${y}-${String(man).padStart(2, '0')}-${String(Number(m[1])).padStart(2, '0')}`
    return iso(ar) < idag ? iso(ar + 1) : iso(ar)
  })
  const varningar: string[] = []
  if (/\d+\s*(kr\b|kronor|:-|%)|procent|halva priset|rabatt/i.test(ren)) {
    varningar.push('Texten nämner pris eller rabatt. Skriv hellre vad som ingår, till exempel "kaffet ingår". Anger ni procent ska den gälla mot lägsta priset de senaste 30 dagarna, och det intygar ni när ni lägger upp.')
  }
  return { rubrik, text, typ, upprepas, fran: datum[0], till: datum[1] ?? datum[0], varningar }
}

export default function Demo({ idag, oar }: Props) {
  const [namn, setNamn] = useState('')
  const [oSlug, setOSlug] = useState(oar.find(o => o.slug === 'sandhamn')?.slug ?? oar[0]?.slug ?? '')
  const [typ, setTyp] = useState<Exclude<Typ, 'datum'>>('mat')
  const [rubrik, setRubrik] = useState('')
  const [text, setText] = useState('')
  const [fran, setFran] = useState(laggTill(idag, 2))
  const [till, setTill] = useState(laggTill(idag, 4))
  const [villkor, setVillkor] = useState('')
  const [upprepas, setUpprepas] = useState<string | undefined>(undefined)
  const [klistra, setKlistra] = useState('')
  const [info, setInfo] = useState<{ ok: string; varningar: string[] } | null>(null)
  const [foto, setFoto] = useState<string | null>(null)
  const [vag, setVag] = useState<'skriv' | 'klistra' | 'foto'>('skriv')

  const o = oar.find(x => x.slug === oSlug)
  const slut = till < fran ? fran : till
  const post: KalenderPost = {
    id: 'demo', slag: 'erbjudande', typ,
    rubrik: rubrik || 'Fisksoppa på bryggan hela helgen',
    text: text || 'Skriv några rader om vad gästen får. Det ni skriver här är det besökaren läser.',
    start: fran, slut, omrade: o?.omrade ?? 'hela', lang: false, ungefar: false,
    oSlug: o?.slug, oNamn: o?.name, verksamhet: namn || 'Ert ställe',
    villkor: villkor || undefined, upprepas,
    lank: { href: '#demo', text: 'Läs mer' },
    bild: foto ? { url: foto, fotograf: 'ert eget foto', licens: 'visas bara här' } : undefined,
  }
  const remsa = Array.from({ length: 5 }, (_, i) => laggTill(fran, i - 2))

  const gorUtkast = () => {
    const u = utkast(klistra, idag)
    if (!u.rubrik) { setInfo({ ok: 'Klistra in en text först, till exempel ert senaste inlägg.', varningar: [] }); return }
    setRubrik(u.rubrik); setText(u.text)
    if (u.typ) setTyp(u.typ)
    setUpprepas(u.upprepas)
    if (u.fran) { setFran(u.fran); setTill(u.till ?? u.fran) }
    else if (u.upprepas) {
      // "Varje fredag" utan datum: nästa fredag från i dag, så att kortet hamnar på rätt veckodag.
      const nr = DAGAR.indexOf(u.upprepas.slice(6))
      if (nr >= 0) {
        let d = idag
        while (veckodagNr(d) !== (nr + 1) % 7) d = laggTill(d, 1)
        setFran(d); setTill(d)
      }
    }
    const fylld = ['rubrik', u.text && 'text', u.typ && 'typ', u.upprepas && 'upprepning', u.fran && 'datum'].filter(Boolean).join(', ')
    setInfo({ ok: `Utkastet fyllde i ${fylld} ur er egen text. Kontrollera och ändra fritt.`, varningar: u.varningar })
  }

  return (
    <div className="dm">
      <style>{KALENDER_CSS + DEMO_CSS}</style>
      <div className="dm-form">
        <div className="dm-vagar" role="tablist" aria-label="Hur vill ni lägga upp?">
          <button role="tab" aria-selected={vag === 'skriv'} className={vag === 'skriv' ? 'pa' : ''} onClick={() => setVag('skriv')}><Icon name="edit" size={16} />Skriv själv</button>
          <button role="tab" aria-selected={vag === 'klistra'} className={vag === 'klistra' ? 'pa' : ''} onClick={() => setVag('klistra')}><Icon name="clipboard" size={16} />Klistra in</button>
          <button role="tab" aria-selected={vag === 'foto'} className={vag === 'foto' ? 'pa' : ''} onClick={() => setVag('foto')}><Icon name="camera" size={16} />Foto</button>
        </div>

        {vag === 'klistra' && (
          <div className="dm-ruta">
            <label htmlFor="dm-klistra">Klistra in ert inlägg eller er text</label>
            <textarea id="dm-klistra" rows={4} value={klistra} onChange={e => setKlistra(e.target.value)} placeholder="Fisksoppa på bryggan i helgen! Vi lagar soppa på dagens fångst 12 december. Boka bord i förväg." />
            <button className="dm-knapp" onClick={gorUtkast}>Gör ett utkast</button>
            <p className="dm-not">Utkastet görs med enkla regler här i förhandsvisningen, inte med AI. Inget läggs till som inte står i er text, och ni godkänner alltid innan något syns.</p>
            {info && (
              <div className="dm-info" role="status">
                <p>{info.ok}</p>
                {info.varningar.map(v => <p key={v} className="dm-varning">{v}</p>)}
              </div>
            )}
          </div>
        )}

        {vag === 'foto' && (
          <div className="dm-ruta">
            <label htmlFor="dm-foto">Fotografera affischen eller välj en bild</label>
            <input id="dm-foto" type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) setFoto(URL.createObjectURL(f)) }} />
            <p className="dm-not">I förhandsvisningen visas bilden bara i kortet här, den laddas inte upp. I den skarpa versionen läses texten på affischen in i fälten, och ni godkänner.</p>
            {foto && <button className="dm-lank" onClick={() => setFoto(null)}>Ta bort bilden</button>}
          </div>
        )}

        <div className="dm-falt">
          <label>Verksamhetens namn<input value={namn} onChange={e => setNamn(e.target.value)} placeholder="Ert ställe" maxLength={50} /></label>
          <label>Ö eller ort
            <select value={oSlug} onChange={e => setOSlug(e.target.value)}>
              {oar.map(x => <option key={x.slug} value={x.slug}>{x.name}</option>)}
            </select>
          </label>
        </div>
        <div className="dm-typer" aria-label="Typ">
          {TYPER.filter(t => t.id !== 'datum').map(t => (
            <button key={t.id} className={'ek-chip ikon' + (typ === t.id ? ' pa' : '')} aria-pressed={typ === t.id} onClick={() => setTyp(t.id as Exclude<Typ, 'datum'>)}>
              <Icon name={t.ikon} size={20} malad />{t.namn}
            </button>
          ))}
        </div>
        <label className="dm-hel">Rubrik, det ni erbjuder<input value={rubrik} onChange={e => setRubrik(e.target.value)} placeholder="Fisksoppa på bryggan hela helgen" maxLength={70} /></label>
        <label className="dm-hel">Kort text<textarea rows={3} value={text} onChange={e => setText(e.target.value)} placeholder="Vad får gästen? Skriv som ni pratar." maxLength={220} /></label>
        <div className="dm-falt">
          <label>Från<input type="date" value={fran} min={idag} onChange={e => setFran(e.target.value)} /></label>
          <label>Till<input type="date" value={slut} min={fran} onChange={e => setTill(e.target.value)} /></label>
        </div>
        <label className="dm-hel">Villkor, om det finns<input value={villkor} onChange={e => setVillkor(e.target.value)} placeholder="Boka bord i förväg." maxLength={90} /></label>
        <p className="dm-not">Ingenting sparas eller skickas. Det här är bara en visning.</p>
      </div>

      <div className="dm-telefon" aria-label="Så ser besökaren kortet">
        <div className="dm-skarm ek">
          <div className="dm-skarm-topp">
            <small>Vad händer i skärgården?</small>
            <div className="dm-mini">
              {remsa.map(d => (
                <span key={d} className={d === fran ? 'pa' : ''}><small>{veckodag(d)}</small><b>{dagNr(d)}</b><em>{manad(d)}</em></span>
              ))}
            </div>
          </div>
          <div className="dm-skarm-kort">
            <Kort p={post} dag={fran} idag={idag} sparad={false} onSpara={() => undefined} onDela={() => undefined} medBild={!!foto} />
          </div>
        </div>
      </div>
    </div>
  )
}

const DEMO_CSS = `
.dm{display:grid;grid-template-columns:minmax(0,1fr);gap:28px;align-items:start}
.dm .ek-chip{height:40px}
.dm-form{background:#fffdf8;border-radius:24px;border:1px solid rgba(150,110,60,.16);padding:20px;display:flex;flex-direction:column;gap:14px}
.dm-vagar{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;background:#e8dfcf;border-radius:14px;padding:4px}
.dm-vagar button{border:0;background:transparent;border-radius:10px;height:42px;font:inherit;font-weight:700;font-size:14px;color:#3d5664;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer}
.dm-vagar button.pa{background:#0d2440;color:#fff}
.dm-ruta{background:#f3ece0;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px}
.dm label{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:700;color:#0d2440}
.dm input,.dm select,.dm textarea{font:inherit;font-size:16px;font-weight:400;color:#192830;background:#fff;border:1.5px solid rgba(13,36,64,.18);border-radius:12px;padding:11px 12px;min-height:46px;width:100%;box-sizing:border-box}
.dm input[type=file]{padding:9px}
.dm textarea{resize:vertical}
.dm input:focus,.dm select:focus,.dm textarea:focus{outline:2px solid #c8642a;outline-offset:1px;border-color:transparent}
.dm-falt{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.dm-typer{display:flex;flex-wrap:wrap;gap:8px}
.dm-knapp{align-self:flex-start;height:46px;padding:0 20px;border-radius:999px;border:0;background:#c8642a;color:#fff;font:inherit;font-weight:700;cursor:pointer}
.dm-lank{align-self:flex-start;border:0;background:none;color:#b5591a;font:inherit;font-weight:700;text-decoration:underline;cursor:pointer;padding:0}
.dm-not{margin:0;font-size:12.5px;line-height:1.5;color:#6b7f88}
.dm-info{background:#fff;border-radius:12px;padding:10px 12px;font-size:13.5px;line-height:1.5;color:#1e6b4f}
.dm-info p{margin:0}
.dm-info .dm-varning{color:#8a4a12;margin-top:8px}
.dm-telefon{background:#0d2440;border-radius:44px;padding:12px;box-shadow:0 24px 60px rgba(13,36,64,.28);max-width:380px;width:100%;justify-self:center;position:sticky;top:90px}
.dm-skarm{background:#f3ece0;border-radius:34px;overflow:hidden;padding:0 0 14px!important;min-height:520px}
.dm-skarm-topp{background:#fffdf8;padding:20px 14px 12px;border-bottom:1px solid rgba(150,110,60,.16)}
.dm-skarm-topp>small{display:block;font-family:'Playfair Display',Georgia,serif;font-size:19px;color:#0d2440;margin-bottom:10px}
.dm-mini{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.dm-mini span{border:1.5px solid rgba(150,110,60,.22);border-radius:10px;padding:5px 0;display:flex;flex-direction:column;align-items:center;color:#0d2440;background:#fffdf8}
.dm-mini small{font-size:9.5px;font-weight:700;text-transform:uppercase;color:#6b7f88}
.dm-mini b{font-family:'Playfair Display',Georgia,serif;font-weight:400;font-size:19px;line-height:1.1}
.dm-mini em{font-style:normal;font-size:9.5px;font-weight:700;color:#b5591a}
.dm-mini span.pa{background:#0d2440;border-color:#0d2440;color:#fff}
.dm-mini span.pa small{color:rgba(255,255,255,.75)}
.dm-mini span.pa em{color:#f2a25c}
.dm-skarm-kort{padding:12px 10px 0}
.dm-skarm .ek-kort-inre{grid-template-columns:54px minmax(0,1fr)!important;gap:12px!important;padding:14px!important}
.dm-skarm .ek-bricka{height:70px!important}
.dm-skarm .ek-kort h4{font-size:19px}
.dm-skarm .ek-kort-bild{height:150px}
.dm-skarm .ek-kort.stor{display:block!important}
@media (min-width:980px){
  .dm{grid-template-columns:minmax(0,1fr) 380px;gap:48px}
  .dm-form{padding:28px}
}
@media (max-width:480px){
  .dm-form{padding:16px}
  .dm-falt{grid-template-columns:minmax(0,1fr)}
  .dm-telefon{position:static;border-radius:38px;padding:10px}
  .dm-skarm{border-radius:30px}
}
`
