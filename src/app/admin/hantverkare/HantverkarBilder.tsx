'use client'
import { useId, useState } from 'react'
import Image from 'next/image'
import HantverkarKort from '@/components/HantverkarKort'
import Icon from '@/components/Icon'
import { synligaYrken } from '@/app/o/hantverkare-data'
import { YRKE_IKON, ikonYrke } from '@/lib/hantverkarBild'
import { idag, lasUppgifter, medBilder, type Bildpost, type Bildtyp } from '@/lib/hantverkarBildRegler'
import { lasFoto, lasLogga, type LastBild } from '@/lib/hantverkarBildLas'
import type { Foretag } from './tillAdmin'
import './hantverkarbilder.css'

type Falt = { alt: string; foto: string; fokus: number; ja: string }
type Utkast = Falt & { last?: LastBild }

const ORD: Record<Bildtyp, { rubrik: string; bestamd: string; hjalp: string }> = {
  logga: { rubrik: 'Logga', bestamd: 'loggan', hjalp: 'Vit luft runt loggan skärs bort. PNG, JPG eller SVG.' },
  bild: { rubrik: 'Bild', bestamd: 'bilden', hjalp: 'Ett jobb eller en båt, liggande bild är bäst. JPG eller PNG.' },
}
const DELAR = [[0, 'Överst'], [50, 'Mitten'], [100, 'Nederst']] as const

const tillFalt = (p?: Bildpost): Falt => ({ alt: p?.alt ?? '', foto: p?.foto ?? '', fokus: p?.fokus ?? 50, ja: p?.ja_datum ?? '' })
const skrivDag = (iso: string) => new Date(iso).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Stockholm' })

async function skicka(body: FormData | object): Promise<Bildpost> {
  let svar: Response
  try {
    svar = await fetch('/api/admin/hantverkarbilder', body instanceof FormData
      ? { method: 'POST', body }
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  } catch {
    throw new Error('Ingen kontakt med servern. Försök igen.')
  }
  const d = await svar.json().catch(() => ({})) as { post?: Bildpost; error?: string }
  if (!svar.ok || !d.post) throw new Error(d.error || 'Något gick fel. Försök igen.')
  return d.post
}

/** `prov` är för förhandsvisningen: allt fungerar, men inget skickas till servern. */
export default function HantverkarBilder({ foretag, prov = false }: { foretag: Foretag[]; prov?: boolean }) {
  const [oppet, setOppet] = useState<string | null>(null)
  const [poster, setPoster] = useState(() => new Map(foretag.map(f => [f.h.slug, f.poster])))
  const klart = (typ: Bildtyp) => [...poster.values()].filter(p => p[typ] && !p[typ].dold_at).length

  return (
    <>
      <h1 className="ha-rubrik">Hantverkarnas bilder</h1>
      <p className="ha-ingress">
        Lägg bara in det som företaget själv har skickat och sagt ja till. Det syns direkt på företagets kort på svalla.se.
      </p>
      <p className="ha-antal">{foretag.length} företag, {klart('logga')} med logga och {klart('bild')} med bild</p>
      <ul className="ha-lista">
        {foretag.map(f => (
          <Rad
            key={f.h.slug} f={f} prov={prov} poster={poster.get(f.h.slug) ?? {}}
            oppen={oppet === f.h.slug} vaxla={() => setOppet(o => (o === f.h.slug ? null : f.h.slug))}
            sparad={p => setPoster(m => new Map(m).set(f.h.slug, { ...m.get(f.h.slug), [p.typ]: p }))}
          />
        ))}
      </ul>
    </>
  )
}

function Rad({ f, poster, oppen, vaxla, sparad, prov }: {
  f: Foretag; poster: Foretag['poster']; oppen: boolean; vaxla: () => void; sparad: (p: Bildpost) => void; prov: boolean
}) {
  const id = useId()
  const [utkast, setUtkast] = useState<Record<Bildtyp, Utkast>>(() => ({ logga: tillFalt(poster.logga), bild: tillFalt(poster.bild) }))
  const synlig = (t: Bildtyp) => (poster[t] && !poster[t].dold_at ? poster[t] : undefined)
  const yrke = ikonYrke(synligaYrken(f.h))
  const logga = synlig('logga')

  // Kortet visar det som är på väg in, så att man ser resultatet innan det läggs ut.
  const nu = (t: Bildtyp): Bildpost | undefined => {
    const u = utkast[t], p = synlig(t)
    if (!u.last && !p) return undefined
    return {
      id: p?.id ?? '', slug: f.h.slug, typ: t, skapad_at: '', dold_at: null, ja_datum: u.ja,
      url: u.last?.url ?? p!.url, alt: u.alt || 'Bild', foto: u.foto.trim() || null, fokus: u.fokus,
    }
  }
  const kort = medBilder(f.h, { logga: nu('logga'), bild: nu('bild') })

  return (
    <li className="ha-rad">
      <button type="button" className="ha-knapprad" aria-expanded={oppen} aria-controls={id} onClick={vaxla}>
        <span className={logga ? 'ha-marke ha-marke--logga' : 'ha-marke'}>
          {logga ? <Image src={logga.url} alt="" width={48} height={48} /> : yrke && <Icon name={YRKE_IKON[yrke]} size={32} />}
        </span>
        <span className="ha-vem">
          <span className="ha-namn">{f.h.namn}</span>
          <span className="ha-oar">{f.oar}</span>
        </span>
        <span className="ha-lagen">
          {(['logga', 'bild'] as const).map(t => (
            <span key={t} className={synlig(t) ? 'ha-lage ha-lage--ja' : 'ha-lage'}>
              {synlig(t) && <Icon name="check" size={12} stroke={2.4} />}{synlig(t) ? ORD[t].rubrik : `Ingen ${t}`}
            </span>
          ))}
        </span>
        <span className="ha-pil"><Icon name="chevronRight" size={18} stroke={2} /></span>
      </button>

      {oppen && (
        <div id={id} className="ha-oppet">
          <h2 className="ha-under">Så ser kortet ut</h2>
          <ul className="ha-kort"><HantverkarKort h={kort} oSlug={f.h.oar[0]} /></ul>
          <div className="ha-delar">
            {(['logga', 'bild'] as const).map(t => (
              <Del
                key={t} typ={t} slug={f.h.slug} post={poster[t]} prov={prov} u={utkast[t]}
                setU={a => setUtkast(x => ({ ...x, [t]: { ...x[t], ...a } }))}
                sparad={p => { sparad(p); setUtkast(x => ({ ...x, [t]: tillFalt(p) })) }}
              />
            ))}
          </div>
        </div>
      )}
    </li>
  )
}

function Del({ typ, slug, post, u, setU, sparad, prov }: {
  typ: Bildtyp; slug: string; post?: Bildpost; u: Utkast; setU: (a: Partial<Utkast>) => void; sparad: (p: Bildpost) => void; prov: boolean
}) {
  const id = useId()
  const ord = ORD[typ]
  const [laser, setLaser] = useState(false)
  const [sparar, setSparar] = useState(false)
  const [fel, setFel] = useState<string | null>(null)
  const [klart, setKlart] = useState<string | null>(null)

  const ute = post && !post.dold_at
  const andrat = Boolean(u.last) || (['alt', 'foto', 'fokus', 'ja'] as const).some(k => u[k] !== tillFalt(post)[k])
  const andra = (a: Partial<Utkast>) => { setFel(null); setKlart(null); setU(a) }

  async function valj(fil?: File) {
    if (!fil) return
    setLaser(true); setFel(null); setKlart(null)
    try {
      const last = typ === 'logga' ? await lasLogga(fil) : await lasFoto(fil)
      // En ny fil är en ny bild: beskrivningen, fotografen och företagets ja gällde den förra.
      setU(u.last || !post ? { last } : { last, ...tillFalt() })
    } catch (e) {
      setFel(e instanceof Error ? e.message : 'Filen gick inte att läsa.')
    } finally {
      setLaser(false)
    }
  }

  async function kor(gor: () => Promise<Bildpost>, text: string) {
    setSparar(true); setFel(null); setKlart(null)
    try {
      const p = await gor()
      sparad(p)
      setKlart(text)
    } catch (e) {
      setFel(e instanceof Error ? e.message : 'Något gick fel. Försök igen.')
    } finally {
      setSparar(false)
    }
  }

  function laggUt() {
    if (!u.last && !post) { setFel(`Välj ${ord.bestamd} först.`); return }
    const svar = lasUppgifter(typ, u)
    if ('fel' in svar) { setFel(svar.fel); return }
    void kor(async () => {
      if (prov) return { id: post?.id ?? 'prov', slug, typ, url: u.last?.url ?? post!.url, dold_at: null, skapad_at: new Date().toISOString(), ...svar.uppgifter }
      if (!u.last) return skicka({ id: post!.id, atgard: 'andra', ...u })
      const f = new FormData()
      f.set('slug', slug); f.set('typ', typ); f.set('fil', u.last.fil)
      f.set('alt', u.alt); f.set('foto', u.foto); f.set('fokus', String(u.fokus)); f.set('ja', u.ja)
      return skicka(f)
    }, u.last ? `${ord.rubrik === 'Bild' ? 'Bilden' : 'Loggan'} ligger ute på kortet.` : 'Ändringen är sparad.')
  }

  const vaxla = () => kor(
    async () => (prov ? { ...post!, dold_at: ute ? new Date().toISOString() : null } : skicka({ id: post!.id, atgard: ute ? 'dolj' : 'visa' })),
    ute ? 'Borttagen från kortet. Filen finns kvar.' : 'Syns på kortet igen.',
  )

  const upptagen = laser || sparar
  return (
    <section className="ha-del" aria-labelledby={`${id}r`}>
      <h2 id={`${id}r`} className="ha-under">{ord.rubrik}</h2>
      {post && !u.last && (
        <p className="ha-lagerad">{ute ? `Ligger ute sedan ${skrivDag(post.skapad_at)}.` : 'Borttagen från kortet. Filen finns kvar.'}</p>
      )}

      <label className="ha-valj" data-upptagen={upptagen || undefined}>
        <input type="file" accept={typ === 'logga' ? 'image/png,image/jpeg,image/webp,image/svg+xml' : 'image/*'} disabled={upptagen}
          onChange={e => { void valj(e.target.files?.[0]); e.target.value = '' }} />
        <Icon name="image" size={18} stroke={2} />
        <span>{laser ? 'Läser filen' : u.last || post ? `Byt ${ord.bestamd}` : `Välj ${ord.bestamd}`}</span>
      </label>
      <p className="ha-tips">{u.last?.liten ? 'Filen är liten och kan se suddig ut. Be gärna om en större.' : ord.hjalp}</p>

      {(u.last || post) && (
        <>
          {typ === 'bild' && (
            <>
              <fieldset className="ha-falt">
                <legend>Del av bilden som syns</legend>
                <span className="ha-delval">
                  {DELAR.map(([v, text]) => (
                    <label key={v}>
                      <input type="radio" name={`${id}f`} checked={u.fokus === v} onChange={() => andra({ fokus: v })} />
                      <span>{text}</span>
                    </label>
                  ))}
                </span>
              </fieldset>
              <label className="ha-falt">
                Vad syns på bilden?
                <input type="text" value={u.alt} maxLength={160} placeholder="Ny brygga med trappa ner i vattnet" onChange={e => andra({ alt: e.target.value })} />
                <small>Läses upp för den som inte ser bilden.</small>
              </label>
              <label className="ha-falt">
                Fotograf, om det inte är företaget
                <input type="text" value={u.foto} maxLength={120} onChange={e => andra({ foto: e.target.value })} />
                <small>Skrivs ut längst ner på kortet.</small>
              </label>
            </>
          )}
          <label className="ha-falt">
            Dagen då företaget sa ja
            <input type="date" value={u.ja} max={idag()} onChange={e => andra({ ja: e.target.value })} />
          </label>
          <div className="ha-gor">
            {(andrat || !post) && (
              <button type="button" className="ha-ut" disabled={upptagen} onClick={laggUt}>
                {sparar ? 'Sparar' : u.last ? `Lägg ut ${ord.bestamd}` : 'Spara ändringen'}
              </button>
            )}
            {post && !u.last && (
              <button type="button" className="ha-bort" disabled={upptagen} onClick={() => void vaxla()}>
                {ute ? 'Ta bort från kortet' : 'Visa på kortet igen'}
              </button>
            )}
            {u.last && (
              <button type="button" className="ha-bort" disabled={upptagen} onClick={() => andra({ last: undefined, ...tillFalt(post) })}>Ångra</button>
            )}
          </div>
        </>
      )}
      <div aria-live="polite">
        {fel && <p className="ha-fel" role="alert">{fel}</p>}
        {klart && <p className="ha-klart"><Icon name="check" size={16} stroke={2.4} /> {klart}</p>}
      </div>
    </section>
  )
}
