import type { AnmaltInlagg as Inlagg } from '@/lib/anmaltIForumet'

/** Det som anmälts i forumet: texten som den ser ut nu, och länken till exakt det inlägget. */
export default function AnmaltInlagg({ inlagg }: { inlagg: Inlagg[] }) {
  return (
    <>
      {inlagg.map(a => (
        <div key={a.id} style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 14, background: 'var(--bg)', border: '1px solid var(--hairline-strong)' }}>
          <div style={{ fontSize: 12, color: 'var(--txt3)', marginBottom: 4 }}>
            {a.vad}{a.namn && <> av <strong>@{a.namn}</strong></>}
          </div>
          <div style={{ fontSize: 14, color: 'var(--txt)', lineHeight: 1.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{a.utdrag}</div>
          {a.href && (
            <a href={a.href} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', padding: '10px 0 4px', fontSize: 14, fontWeight: 600, color: 'var(--sea)' }}>
              Öppna {a.vad === 'Svar' ? 'svaret' : a.vad === 'Annons' ? 'annonsen' : 'tråden'} ↗
            </a>
          )}
        </div>
      ))}
    </>
  )
}
