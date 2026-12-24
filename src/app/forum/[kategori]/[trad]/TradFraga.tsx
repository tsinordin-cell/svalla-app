import type { ReactNode } from 'react'
import { renderForumBody } from '@/lib/forum-render'
import { arLangText } from '@/lib/forum-utils'
import LangText from './LangText'

/** Frågan på ljus botten under havet. */
export default function TradFraga({ body, children }: { body: string; children?: ReactNode }) {
  return (
    <section className="fo-fraga" aria-label="Frågan">
      <LangText lang={arLangText(body)}>{renderForumBody(body)}</LangText>
      {children && <div className="fo-atgarder">{children}</div>}
    </section>
  )
}
