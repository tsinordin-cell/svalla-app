/** Platshållare i samma mått som guidesidan: toppfotot, den första texten och knapparna. */
const sk = { background: 'rgba(30,92,130,0.09)', borderRadius: 8 } as const

export default function GuideLoading() {
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)' }}>
      <div style={{ height: 'clamp(420px, 56svh, 600px)', background: 'var(--sea-fylld)' }} />
      <div style={{ position: 'relative', marginTop: -28, padding: '28px 16px calc(var(--nav-h, 60px) + 16px)', background: 'var(--bg)', borderRadius: '28px 28px 0 0' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          {[92, 100, 96, 64].map((w, i) => (
            <div key={i} style={{ width: `${w}%`, maxWidth: 680, height: 14, marginBottom: 12, ...sk }} className="sk" />
          ))}
          <div style={{ width: 180, height: 26, margin: '40px 0 16px', ...sk }} className="sk" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {[1, 2, 3, 4].map(i => <div key={i} style={{ height: 148, ...sk, borderRadius: 20 }} className="sk" />)}
          </div>
        </div>
      </div>
      <style>{`
        .sk { animation: sk-pulse 1.6s ease-in-out infinite; }
        @keyframes sk-pulse { 0%,100%{opacity:1} 50%{opacity:.45} }
      `}</style>
    </div>
  )
}
