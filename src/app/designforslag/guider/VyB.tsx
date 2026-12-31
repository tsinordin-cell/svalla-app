import Link from 'next/link'
import Icon from '@/components/Icon'
import ShareButton from '@/components/ShareButton'
import GuideUppskattning from '@/components/GuideUppskattning'
import { Avsnittsvy, BlockVy, Slut } from './delar'
import { Bildbok, TID_PA_ON, oFoto, rubrikVeckor, veckorUr, type Underlag } from './underlag'
import VeckaValjare from './VeckaValjare'

/** B, Välj er vecka: guiden som ett verktyg. Ett val överst styr vad som ligger öppet. All text finns i sidan. */
export default function VyB({ u }: { u: Underlag }) {
  const bok = new Bildbok()
  const forsta = u.avsnitt[0]
  const veckor = forsta?.block.map(veckorUr).find(Boolean) ?? []
  const delar = u.avsnitt.filter(a => a !== forsta || !veckor.length).map(a => ({
    id: a.id, rubrik: a.rubrik, veckor: rubrikVeckor(a.rubrik),
    nod: <Avsnittsvy block={a.block} bok={bok} utanFoto={/stängt/i.test(a.rubrik)} />,
  }))
  const oar = Object.keys(TID_PA_ON).filter(s => u.oar.some(o => o.slug === s)).map(s => ({
    slug: s, namn: u.oar.find(o => o.slug === s)?.name ?? s, foto: bok.ta(u.oar.find(o => o.slug === s)?.name ?? s, oFoto(s))?.url ?? null,
  }))
  return (
    <div className="gd gd-b">
      <header className="gd-b-topp">
        <div className="gd-b-inre">
          <div className="gd-b-rad">
            <Link href={u.hem.href} className="gd-glas"><Icon name="chevronLeft" size={16} stroke={2.4} />{u.hem.text}</Link>
            <ShareButton title={u.guide.title} description={u.guide.excerpt} surface="designforslag" variant="bild" />
          </div>
          <h1>{u.rubrik}{u.underrubrik && <small>{u.underrubrik.charAt(0).toUpperCase() + u.underrubrik.slice(1)}</small>}</h1>
        </div>
      </header>
      <div className="gd-b-inre">
        <VeckaValjare
          fraga={veckor.length ? 'Vilken vecka har ni lov?' : ''}
          veckor={veckor} delar={delar} oar={oar}
          efter={<>{(forsta && veckor.length ? forsta.block.filter(b => !veckorUr(b)) : []).map((b, i) => <BlockVy key={i} b={b} bok={bok} />)}</>}
          ingress={<><p className="gd-p">{u.guide.excerpt}</p><GuideUppskattning slug={u.guide.slug} />{u.ingress.map((b, i) => <BlockVy key={i} b={b} bok={bok} />)}</>}
        />
        <Slut u={u} bok={bok} />
      </div>
    </div>
  )
}
