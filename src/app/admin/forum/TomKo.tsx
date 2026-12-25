/** När fliken är tom. Väntar något i den andra fliken står det här, med länken dit. */
export default function TomKo({ flik, iAndraFliken }: { flik: 'threads' | 'posts'; iAndraFliken: number }) {
  const andra = flik === 'threads' ? 'posts' : 'threads'
  const antal = andra === 'posts' ? `${iAndraFliken} svar` : iAndraFliken === 1 ? '1 tråd' : `${iAndraFliken} trådar`
  return (
    <div style={{
      textAlign: 'center', padding: '60px 20px',
      background: 'var(--white)', borderRadius: 20,
      border: '1px solid var(--hairline-strong)',
    }}>
      <div style={{ marginBottom: 14, display: 'flex', justifyContent: 'center' }}>
        <svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="var(--sea)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 12l3 3 5-6" />
        </svg>
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--txt)', marginBottom: 6 }}>
        {iAndraFliken ? `Inga ${flik === 'threads' ? 'trådar' : 'svar'} väntar` : 'Kön är tom'}
      </div>
      {iAndraFliken ? (
        <a href={`/admin/forum?tab=${andra}`} style={{ display: 'inline-block', padding: '10px 0', fontSize: 14, fontWeight: 600, color: 'var(--sea)' }}>
          {antal} väntar på granskning. Visa {andra === 'posts' ? (iAndraFliken === 1 ? 'svaret' : 'svaren') : iAndraFliken === 1 ? 'tråden' : 'trådarna'}
        </a>
      ) : (
        <div style={{ fontSize: 14, color: 'var(--txt3)' }}>Inget väntar på granskning.</div>
      )}
    </div>
  )
}
