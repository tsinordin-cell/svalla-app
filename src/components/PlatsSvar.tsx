import Icon from '@/components/Icon'
import type { SvarRad } from '@/lib/platsSvar'

/** Svarsrutan överst på platssidan. Samma tanke som på ösidan, men utan anrop: tiderna i realtid står på öns sida. */
export default function PlatsSvar({ namn, rader }: { namn: string; rader: SvarRad[] }) {
  if (rader.length === 0) return null
  return (
    <section className="ps" aria-label={`Öppet och resa: ${namn}`}>
      <style>{CSS}</style>
      {rader.map(r => {
        const inne = <>
          <span className="ps-ikon"><Icon name={r.ikon} size={20} aria-hidden /></span>
          <div>
            <span className="ps-rubrik">{r.rubrik}</span>
            <span className={r.varde.length > 60 ? 'ps-varde ps-lang' : 'ps-varde'}>{r.varde}</span>
            {r.under && <span className="ps-under">{r.under}</span>}
            {r.lank && <span className="ps-lank">{r.lank.text}</span>}
          </div>
          {r.lank && <span className="ps-pil"><Icon name="chevronRight" size={18} aria-hidden /></span>}
        </>
        if (!r.lank) return <div key={r.rubrik} className="ps-rad">{inne}</div>
        return <a key={r.rubrik} className="ps-rad" href={r.lank.href} {...(r.lank.href.startsWith('/') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>{inne}</a>
      })}
    </section>
  )
}

const CSS = `
.ps{background:var(--surface-1);border:1px solid var(--hairline-strong);border-radius:20px;padding:4px 18px;margin:0 0 14px;box-shadow:var(--shadow-soft)}
.ps-rad{display:flex;gap:14px;padding:12px 0;color:inherit;text-decoration:none}
.ps-rad+.ps-rad{border-top:1px solid var(--hairline-strong)}
.ps-rad>div{flex:1;display:flex;flex-direction:column;align-items:flex-start;min-width:0}
.ps-ikon{flex:none;color:var(--sea);margin-top:2px}
.ps-rubrik{font-size:14px;line-height:1.4;color:var(--txt2)}
.ps-varde{font-size:18px;line-height:1.35;font-weight:600;color:var(--txt);overflow-wrap:anywhere}
.ps-lang{font-size:16px;font-weight:500;line-height:1.5}
.ps-under{font-size:14px;line-height:1.5;color:var(--txt2);margin-top:2px}
.ps-lank{font-size:14px;line-height:1.5;font-weight:600;color:var(--sea);margin-top:2px}
.ps-pil{flex:none;align-self:center;color:var(--txt3)}
@media (hover:hover){.ps-rad:hover .ps-lank{text-decoration:underline;text-underline-offset:3px}}
`
