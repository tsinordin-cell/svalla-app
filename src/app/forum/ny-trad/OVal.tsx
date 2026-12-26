'use client'
import { useId, useState } from 'react'
import Icon from '@/components/Icon'
import { platt } from '@/lib/forumSok'
import { O_NAMN } from '@/lib/oNamn'

const OAR = Object.entries(O_NAMN)

/**
 * Ön frågan handlar om, så att den syns i öns forum (Tom 2026-12-25). Står ön i rubriken är den redan vald.
 * valda = det som gäller nu. onValj('') betyder nej till förslaget, se forumO.ts.
 */
export default function OVal({ valda, onValj }: { valda: string[]; onValj: (slug: string) => void }) {
  const id = useId()
  const [text, setText] = useState('')
  function skriv(v: string) {
    setText(v)
    const traff = OAR.find(([, namn]) => platt(namn) === platt(v.trim()))
    if (traff) { onValj(traff[0]); setText('') }
  }
  if (valda.length > 0) {
    return (
      <div>
        <p className="fo-etikett">Syns också i öns forum</p>
        <div className="fo-o-vald">
          <span><Icon name="pin" size={17} stroke={2} />{valda.map(o => O_NAMN[o]).join(', ')}</span>
          <button type="button" className="fo-knapp fo-knapp--mer" onClick={() => onValj('')}>Ändra</button>
        </div>
      </div>
    )
  }
  return (
    <div>
      <label className="fo-etikett" htmlFor={id}>Handlar det om en ö?<span>Valfritt</span></label>
      <input id={id} className="fo-falt" list={`${id}-l`} value={text} onChange={e => skriv(e.target.value)} placeholder="Skriv namnet på ön" autoComplete="off" />
      <datalist id={`${id}-l`}>{text.trim().length > 0 && OAR.map(([slug, namn]) => <option key={slug} value={namn} />)}</datalist>
    </div>
  )
}
