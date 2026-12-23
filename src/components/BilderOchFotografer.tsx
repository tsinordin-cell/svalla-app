/**
 * Sidans bilder samlade på ett ställe: vilket kort, vem som tog bilden, licens och original.
 *
 * CC BY och CC BY-SA kräver fotograf, licens och länkar på ett rimligt sätt, inte ovanpå bilden.
 * Därför ligger de här, uppmärkta med kortets namn, och korten visar bara fotot (Tom 2026-12-23).
 */
export type NamngivenBild = {
  kort: string
  bild: { url: string; fotograf: string; licens: string; ovrig?: boolean; kalla?: string; licensUrl?: string }
}

export default function BilderOchFotografer({ bilder, ort }: { bilder: NamngivenBild[]; ort: string }) {
  // Samma foto kan sitta på flera kort: en rad per foto, med alla kortens namn.
  const perFoto = new Map<string, { kort: string[]; bild: NamngivenBild['bild'] }>()
  for (const { kort, bild } of bilder) {
    const id = bild.kalla ?? bild.url
    const rad = perFoto.get(id)
    if (!rad) perFoto.set(id, { kort: [kort], bild })
    else if (!rad.kort.includes(kort)) rad.kort.push(kort)
  }
  if (perFoto.size === 0) return null
  return (
    <details className="bf">
      <style>{CSS}</style>
      <summary>Bilder och fotografer</summary>
      <ul>
        {[...perFoto.entries()].map(([id, { kort, bild }]) => (
          <li key={id}>
            <b>{kort.join(', ')}</b>
            <span>
              {bild.ovrig ? `Bild från ${ort}. ` : ''}Foto {bild.fotograf},{' '}
              {bild.licensUrl ? <a href={bild.licensUrl} target="_blank" rel="noopener noreferrer license">{bild.licens}</a> : bild.licens}
              {bild.kalla && <> · <a href={bild.kalla} target="_blank" rel="noopener noreferrer">Original</a></>}
            </span>
          </li>
        ))}
      </ul>
    </details>
  )
}

const CSS = `
.bf{margin-top:24px;font-size:14px;line-height:1.5;color:var(--txt2)}
.bf summary{cursor:pointer;padding:12px 4px;min-height:44px;font-weight:600}
.bf ul{list-style:none;margin:0;padding:4px 4px 16px;display:grid;gap:12px}
.bf li{display:flex;flex-direction:column}
.bf b{color:var(--txt);font-weight:600}
.bf a{color:var(--sea);text-underline-offset:3px}
@media (min-width:768px){.bf ul{grid-template-columns:1fr 1fr;gap:12px 32px}}
`
