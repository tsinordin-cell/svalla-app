import type { Metadata } from 'next'

/**
 * Tillfällig provsida (Tom 2026-12-24). I hemskärmsappen på Toms iPhone blir klockan svart
 * och telefonen lägger en ljus toning över det mörka bandet bakom den. Här provas vad som får
 * telefonen att välja vit klocka på mörk yta. Inte länkad, inte i sajtkartan, inte indexerad.
 * Tas bort när svaret finns.
 */
export const metadata: Metadata = {
  title: 'Prov: klockan',
  robots: { index: false, follow: false },
}

const MORK = '#13202f'
const TONING = 'linear-gradient(90deg, #13202f 0%, #22384f 45%, #1e5c82 100%)'

const VARIANTER: Record<string, { namn: string; vad: string; css: string }> = {
  '0': { namn: '0', vad: 'Som i dag. Jämförelsen.', css: '' },
  a: { namn: 'A', vad: 'Sidans egen bakgrundsfärg är mörk.', css: `body{background:${MORK} !important}` },
  b: { namn: 'B', vad: 'Bakgrunden bakom hela sidan (html) är mörk.', css: `html{background:${MORK} !important}` },
  c: {
    namn: 'C',
    vad: 'Inget separat band. Toppraden själv går ända upp, med en hel mörk färg.',
    css: `.statusrad{display:none !important}body{padding-top:0 !important}.prov-topp{position:sticky;top:0;padding-top:calc(env(safe-area-inset-top,0px) + 14px) !important;background:${MORK} !important}`,
  },
  d: { namn: 'D', vad: 'Sidan säger till telefonen att den är mörk (color-scheme).', css: 'html{color-scheme:dark !important}' },
  e: {
    namn: 'E',
    vad: 'A, B och D samtidigt.',
    css: `html{background:${MORK} !important;color-scheme:dark !important}body{background:${MORK} !important}`,
  },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const sp = await searchParams
  const nyckel = sp.v && VARIANTER[sp.v] ? sp.v : '0'
  const v = VARIANTER[nyckel]!
  return (
    <div style={{ background: '#f2f8fa', minHeight: '100dvh', color: '#13232f' }}>
      {v.css ? <style>{v.css}</style> : null}
      <div className="prov-topp" style={{ background: TONING, color: '#fff', padding: '14px 20px 16px', fontSize: 18, fontWeight: 700 }}>
        Variant {v.namn}
      </div>
      <div style={{ padding: '20px 20px 140px', maxWidth: 560 }}>
        <p style={{ fontSize: 17, lineHeight: 1.5, margin: '0 0 6px' }}>{v.vad}</p>
        <p style={{ fontSize: 15, lineHeight: 1.5, margin: '0 0 22px', color: '#4a5b66' }}>
          Titta på klockan. Rätt är vit klocka på en helt mörkblå yta, utan grått.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          {Object.entries(VARIANTER).map(([k, x]) => (
            <a
              key={k}
              href={`/designforslag/klockan?v=${k}`}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 56, borderRadius: 14,
                fontSize: 18, fontWeight: 700, textDecoration: 'none',
                background: k === nyckel ? '#13202f' : '#ffffff', color: k === nyckel ? '#ffffff' : '#13232f',
                border: '1px solid rgba(10,30,45,0.14)',
              }}
            >
              {x.namn}
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
