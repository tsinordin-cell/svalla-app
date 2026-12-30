import { useMemo } from 'react'
import { qrBana } from './qr'

/** En QR kod. Vit botten även i mörkt läge, annars läser kameran den inte. */
export default function Kod({ text, etikett }: { text: string; etikett: string }) {
  const { rutor, bana } = useMemo(() => qrBana(text), [text])
  return <svg className="ob-kod" viewBox={`0 0 ${rutor} ${rutor}`} role="img" aria-label={etikett} shapeRendering="crispEdges"><path d={bana} fill="black" /></svg>
}
