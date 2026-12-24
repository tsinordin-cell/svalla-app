'use client'
import { useEffect, useState } from 'react'
import { Ctx } from '@/app/forum/[kategori]/[trad]/ForumViewer'
import ForumPostActions from '@/app/forum/[kategori]/[trad]/ForumPostActions'
import ForumQueueActions from '@/app/admin/forum/ForumQueueActions'

/** Samma komponenter som på riktigt, men servern är låtsad: inget anrop lämnar sidan. */
const kort = { background: 'var(--white)', border: '1px solid var(--surface-3)', borderRadius: 14, padding: 16, marginBottom: 16 } as const
const rubrik = { fontSize: 16, margin: '0 0 6px', color: 'var(--txt)' } as const
const text = { fontSize: 14, lineHeight: 1.6, color: 'var(--txt2)', margin: 0 } as const

export default function Prov() {
  const [gar, setGar] = useState(true)
  const [omgang, setOmgang] = useState(0)
  useEffect(() => {
    const riktig = window.fetch
    window.fetch = async (vart, val) => {
      const url = String(vart instanceof Request ? vart.url : vart)
      if (!/\/api\/(admin\/)?forum/.test(url)) return riktig(vart, val)
      await new Promise(r => setTimeout(r, 700))
      return gar
        ? Response.json({ ok: true, utfall: 'tomd' })
        : Response.json({ error: String(val?.body ?? '').includes('approve')
            ? 'Tråden gick inte att godkänna just nu. Försök igen om en stund.'
            : 'Tråden gick inte att ta bort just nu. Den ligger kvar oförändrad. Försök igen om en stund.' }, { status: 503 })
    }
    return () => { window.fetch = riktig }
  }, [gar])
  return (
    <Ctx.Provider value={{ viewerId: 'jag', isThreadOwner: true, likedPostIds: new Set(), isSubscribed: false, isSaved: false, setIsSubscribed: () => {}, setIsSaved: () => {} }}>
      <main style={{ minHeight: '100vh', maxWidth: 760, margin: '0 auto', padding: '24px 16px 140px', background: 'var(--bg)' }}>
        <h1 style={{ fontSize: 20, margin: '0 0 8px' }}>Kontrollsida: ta bort i forumet</h1>
        <p style={{ ...text, marginBottom: 12 }}>Samma knappar som i forumet och i din granskningskö. Inget sparas och inget tas bort här.</p>
        <label style={{ ...text, display: 'flex', gap: 8, marginBottom: 20 }}>
          <input type="checkbox" checked={!gar} onChange={e => { setGar(!e.target.checked); setOmgang(o => o + 1) }} /> Låtsas att det går fel
        </label>
        <div key={omgang}>
          <div style={kort}>
            <h2 style={rubrik}>Din tråd: Bästa ankringen vid Möja?</h2>
            <p style={text}>Vi är fyra på båten och vill ligga skyddat för sydväst.</p>
            <ForumPostActions postId="prov" threadId="prov" authorId="jag" initialBody="Vi är fyra på båten." initialTitle="Bästa ankringen vid Möja?" isThread categoryId="segling" />
          </div>
          <div style={kort}>
            <h2 style={rubrik}>I granskningskön: någon annans tråd</h2>
            <p style={text}>Hur djupt är det vid gästbryggan? Vi sticker 1,9 meter.</p>
            <ForumQueueActions id="prov" type="thread" />
          </div>
        </div>
      </main>
    </Ctx.Provider>
  )
}
