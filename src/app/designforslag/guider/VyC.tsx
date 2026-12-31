import Link from 'next/link'
import Icon from '@/components/Icon'
import ShareButton from '@/components/ShareButton'
import { Avsnittsvy, BlockVy, Html, Slut } from './delar'
import { Bildbok, veckorUr, type Underlag } from './underlag'

/** C, Resemagasinet: läsning först. Stor typografi, fotot som uppslag, innehållsförteckning som följer med på dator. */
export default function VyC({ u }: { u: Underlag }) {
  const bok = new Bildbok()
  const topp = bok.ta('Överst på sidan', u.topp)
  const lista = <ol>{u.avsnitt.map(a => <li key={a.id}><a href={`#${a.id}`}>{a.rubrik}</a></li>)}</ol>
  return (
    <div className="gd gd-c">
      <header className="gd-c-topp">
        <div className="gd-c-rad">
          <Link href={u.hem.href} className="gd-c-bak"><Icon name="chevronLeft" size={16} stroke={2.4} />{u.hem.text}</Link>
          <span>{u.guide.category} · {u.guide.readTime}</span>
        </div>
        <h1>{u.rubrik}</h1>
        {u.underrubrik && <p className="gd-c-under">{u.underrubrik.charAt(0).toUpperCase() + u.underrubrik.slice(1)}</p>}
        <div className="gd-c-foto" style={bakgrundC(topp?.url)} />
        <p className="gd-c-ingress">{u.guide.excerpt}</p>
        <ShareButton title={u.guide.title} description={u.guide.excerpt} surface="designforslag" variant="ljus" etikett="Dela guiden" />
      </header>
      <div className="gd-c-spalter">
        <nav className="gd-c-sidolista" aria-label="Innehåll"><b>I guiden</b>{lista}</nav>
        <div className="gd-c-spalt">
          <div className="gd-text">{u.ingress.map((b, i) => <BlockVy key={i} b={b} bok={bok} />)}</div>
          <details className="gd-c-innehall"><summary>I guiden</summary>{lista}</details>
          {u.avsnitt.map((a, n) => {
            const veckor = a.block.map(veckorUr).find(Boolean)
            return (
              <section key={a.id} id={a.id} className="gd-c-avsnitt">
                <span className="gd-c-nr" aria-hidden="true">{n + 1}</span>
                <h2>{a.rubrik}</h2>
                {veckor && (
                  <table className="gd-c-tabell"><tbody>
                    {veckor.map(v => <tr key={v.nr}><th scope="row">{v.nr}</th><td><b>{v.datum}</b><Html h={v.kommuner} /></td></tr>)}
                  </tbody></table>
                )}
                <Avsnittsvy block={veckor ? a.block.filter(b => !veckorUr(b)) : a.block} bok={bok} stor />
              </section>
            )
          })}
          <Slut u={u} bok={bok} />
        </div>
      </div>
    </div>
  )
}
const bakgrundC = (url?: string) => (url ? { backgroundImage: `url("${url}")` } : { display: 'none' })
