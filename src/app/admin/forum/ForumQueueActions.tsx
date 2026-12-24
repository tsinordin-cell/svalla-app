'use client'
import { useState } from 'react'

export default function ForumQueueActions({
  id,
  type,
}: {
  id: string
  type: 'thread' | 'post'
}) {
  const [loading, setLoading] = useState<'approve' | 'delete' | null>(null)
  const [fel, setFel] = useState('')
  const [done, setDone] = useState<'approved' | 'deleted' | null>(null)

  async function act(action: 'approve' | 'delete') {
    const vad = type === 'thread' ? 'tråden' : 'svaret'
    if (action === 'delete' && !confirm(`Ta bort ${vad}? Det går inte att ångra.`)) return
    setLoading(action)
    setFel('')
    try {
      const res = await fetch('/api/admin/forum', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, type, action }),
      })
      if (res.ok) { setDone(action === 'approve' ? 'approved' : 'deleted'); return }
      const data = await res.json().catch(() => null)
      setFel(data?.error ?? 'Det gick inte just nu. Försök igen om en stund.')
    } catch {
      setFel('Ingen kontakt med Svalla just nu. Ladda om sidan och se om inlägget ligger kvar.')
    } finally {
      setLoading(null)
    }
  }

  if (done) {
    return (
      <div style={{
        marginTop: 10, fontSize: 12, fontWeight: 600,
        color: done === 'approved' ? 'var(--sea)' : 'var(--txt3)',
      }}>
        {done === 'approved' ? '✓ Godkänd: visas nu i forumet' : '✓ Borttagen'}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
      <button
        onClick={() => act('approve')}
        disabled={loading !== null}
        style={{
          padding: '7px 16px', borderRadius: 10, fontSize: 13, fontWeight: 600,
          background: loading === 'approve' ? '#ccc' : 'var(--sea-knapp)', color: '#fff',
          border: 'none', cursor: loading !== null ? 'default' : 'pointer',
          transition: 'background 0.15s',
        }}
      >
        {loading === 'approve' ? '…' : '✓ Godkänn'}
      </button>
      <button
        onClick={() => act('delete')}
        disabled={loading !== null}
        style={{
          padding: '7px 16px', borderRadius: 10, fontSize: 13, fontWeight: 600,
          background: 'rgba(239,68,68,0.08)',
          color: loading === 'delete' ? '#ccc' : 'var(--red, #ef4444)',
          border: '1px solid rgba(239,68,68,0.2)',
          cursor: loading !== null ? 'default' : 'pointer',
          transition: 'all 0.15s',
        }}
      >
        {loading === 'delete' ? '…' : '✗ Ta bort'}
      </button>
      {fel && <p role="alert" style={{ flexBasis: '100%', fontSize: 14, lineHeight: 1.45, color: 'var(--red-text)', margin: 0 }}>{fel}</p>}
    </div>
  )
}
