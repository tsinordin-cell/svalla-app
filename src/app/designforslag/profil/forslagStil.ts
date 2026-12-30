/** Stilen för de tre förslagen. Läggs ovanpå profilStil.ts. */
export const FORSLAG_STIL = `
.fs .fs-luft{margin-top:12px}
.fs-tomt{margin:0;padding:20px 2px;font-size:16px;line-height:1.5;color:var(--txt2)}
.fs-vem{display:flex;align-items:center;gap:16px}
.fs-vem>div:nth-child(2){flex:1;min-width:0}
.fs-vem .pv-namn{margin:0}
.fs-tva{display:flex;gap:8px}
.fs-tva .pv-knapp{flex:1;justify-content:center}

.fs :is(.fs-karta,.fs-omslag){margin-top:calc(-45px - var(--topp-luft) - env(safe-area-inset-top,0px))}
.fs-omslag .pv-foljer,.fs-omslag .pv-foljer *{color:rgba(255,255,255,.94)!important}
.fs-kalla{margin:10px 0 0;font-size:12px;color:var(--txt3)}

.fs-karta{position:relative;height:min(52vh,440px);overflow:hidden;background:var(--map-preview-bg)}
.fs-karta>svg{position:absolute;inset:0;width:100%;height:100%}
.fs-karta::before{content:"";position:absolute;z-index:1;inset:0 0 auto;height:130px;background:linear-gradient(to bottom,rgba(8,28,46,.94),rgba(8,28,46,.7) 40%,transparent);pointer-events:none}
.fs-karta .route-map-attr{bottom:34px;right:8px}
.fs-kartlapp{position:absolute;z-index:2;left:16px;bottom:64px;display:flex;align-items:center;gap:10px;min-height:48px;padding:8px 14px;border-radius:14px;background:var(--white);color:var(--txt2);font-size:14px;text-decoration:none;box-shadow:0 4px 18px rgba(0,45,60,.2)}
.fs-kartlapp b{display:block;color:var(--txt);font-size:16px}
.fs-ark{position:relative;z-index:2;margin-top:-28px;padding-top:24px;border-radius:28px 28px 0 0;background:var(--bg);box-shadow:0 -6px 24px rgba(0,45,60,.14)}
.fs-kort .pv-avatar{width:72px;height:72px;font-size:24px;border:0}
.fs-bat{display:flex;gap:18px;margin:0 0 16px;font-size:14px;font-weight:600;color:var(--txt2)}
.fs-bat span{display:inline-flex;align-items:center;gap:6px}
.fs-kort .pv-bio{margin-top:12px}
.fs-kort .fs-vem+.fs-tva{margin-top:16px}
.fs-matt{display:flex;gap:28px;margin:22px 2px 0}
.fs-matt dd{margin:0;font-size:32px;font-weight:700;letter-spacing:-1px;line-height:1;color:var(--sea);font-variant-numeric:lining-nums}
.fs-matt dt{margin-top:4px;font-size:14px;color:var(--txt3)}
.fs-rad{display:flex;gap:12px;margin:0 -16px;padding:0 16px 6px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:16px;scrollbar-width:none}
.fs-rad::-webkit-scrollbar{display:none}
.fs-rad .pv-tur{flex:0 0 min(62vw,250px);aspect-ratio:4/5;border-radius:20px;scroll-snap-align:start}
.fs-rad .route-map-attr,.fs-mosaik .route-map-attr{right:4px;bottom:4px;font-size:8.5px;padding:1px 5px}
.fs-rutor{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.fs-rutor a{display:flex;flex-direction:column;justify-content:space-between;gap:14px;min-height:92px;padding:16px;border-radius:18px;background:var(--white);color:var(--txt);font-size:16px;font-weight:600;text-decoration:none;box-shadow:0 1px 8px rgba(0,45,60,.06)}
.fs-rutor svg{color:var(--sea)}

.fs-omslag{position:relative;min-height:min(84vh,760px);display:flex;align-items:flex-end;overflow:hidden;background:linear-gradient(165deg,#0d2240 0%,#1a4a5e 55%,#0a7b8c 100%);color:#fff}
.fs-omslag::after{content:"";position:absolute;inset:0;background:linear-gradient(to bottom,rgba(5,20,34,.5) 0%,transparent 24%,transparent 34%,rgba(5,20,34,.72) 66%,rgba(5,20,34,.94) 100%)}
.fs-omslag-text{position:relative;z-index:1;width:100%;max-width:560px;margin:0 auto;padding:0 20px 24px}
.fs-omslag h1{margin:0;font-family:var(--font-display),Georgia,serif;font-size:44px;font-weight:700;letter-spacing:-1px;line-height:1.05;color:#fff;overflow-wrap:anywhere}
.fs-omslag p{margin:8px 0 0;font-size:16px;line-height:1.45;color:rgba(255,255,255,.94)}
.fs-omslag p.fs-liten{margin-top:2px;font-size:14px;color:rgba(255,255,255,.84)}
.fs-omslag p.fs-mening{margin:4px 0 18px;font-size:14px;color:rgba(255,255,255,.84)}
.fs-mening b{font-size:20px;color:#fff;font-variant-numeric:lining-nums}
.fs-mening b:not(:first-child){margin-left:16px}
.fs-omslag .pv-knapp{background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.4);color:#fff}
.fs-mosaik{display:grid;grid-template-columns:1fr 1fr;gap:3px;margin-top:3px}
.fs-mosaik .pv-tur{border-radius:0;box-shadow:none;aspect-ratio:4/5}
.fs-mosaik .pv-tur:nth-child(3n+1){grid-column:1/-1;aspect-ratio:4/3}
.fs-mosaik .pv-tur:nth-child(3n+2):last-child{grid-column:1/-1;aspect-ratio:4/3}
.fs-mosaik .pv-tur:nth-child(3n+1) .pv-tur-plats{font-family:var(--font-display),Georgia,serif;font-size:24px}
.fs-foto .pv-rubrik{font-size:32px;letter-spacing:-.6px}
.fs-foto .pv-del{margin-top:44px}
.fs-foto .pv-rad{padding-left:0;padding-right:0}
.fs-foto .pv-rad+.pv-rad::before,.fs-logg .pv-rad+.pv-rad::before{left:36px}
.fs-band{margin:0 -16px 20px;padding:2px 16px;overflow-x:auto;scrollbar-width:none}
.fs-band::-webkit-scrollbar{display:none}
.fs-band .pv-marken{display:flex;gap:6px}
.fs-band .pv-marken li{flex:0 0 96px;font-size:12px}
.fs-band .pv-medalj{width:64px;height:64px}

.fs-logg .fs-vem{padding-top:20px}
.fs-logg .pv-avatar{width:64px;height:64px;font-size:24px;border:0;box-shadow:none}
.fs-logg .fs-vem p{margin:2px 0 0;font-size:14px;color:var(--txt3)}
.fs-logg .fs-vem .pv-knapp{width:44px;padding:0;justify-content:center}
.fs-logg .pv-bio{margin:14px 0 0;font-size:16px}
.fs-foljrad{display:flex;align-items:center;justify-content:space-between}
.fs-foljrad .pv-textlank{margin:0}
.fs-tavla{margin-top:10px;padding:20px 0 0;border-top:2px solid var(--txt)}
.fs-tavla p{display:flex;align-items:baseline;gap:10px;margin:0;font-size:18px;color:var(--txt2)}
.fs-tavla b{font-family:var(--font-display),Georgia,serif;font-size:44px;line-height:1;letter-spacing:-1px;color:var(--txt);font-variant-numeric:lining-nums}
.fs-tavla p.fs-tavla-under{margin-top:6px;font-size:16px}
.fs-tavla .pv-manader{padding:18px 0 4px}
.fs-tavla .pv-manader b{font-family:inherit;font-size:14px;line-height:1.3;letter-spacing:0}
.fs-logg .pv-del{margin-top:36px}
.fs-logg .pv-rubrikrad{margin:0 0 4px;padding-top:14px;border-top:2px solid var(--txt)}
.fs-logg .pv-rad{padding-left:0;padding-right:0;min-height:56px}
.fs-manad h3{margin:16px 0 0;font-family:inherit;font-size:14px;font-weight:650;color:var(--txt3)}
.fs-manad h3::first-letter{text-transform:uppercase}
.fs-post{display:flex;align-items:center;gap:14px;min-height:88px;border-bottom:1px solid var(--surface-3);color:var(--txt);text-decoration:none}
.fs-dag{width:36px;flex-shrink:0;font-family:var(--font-display),Georgia,serif;font-size:24px;font-weight:700;font-variant-numeric:lining-nums;color:var(--sea)}
.fs-post-text{flex:1;min-width:0}
.fs-post-text b{display:block;font-size:18px;font-weight:650;line-height:1.25}
.fs-post-text>span{font-size:14px;color:var(--txt3)}
.fs-mini{position:relative;flex-shrink:0;width:72px;height:72px;border-radius:12px;overflow:hidden;display:flex;align-items:center;justify-content:center;color:var(--txt3);background:var(--surface-2)}
.fs-mini .route-map-attr{display:none}
.fs-stapel{display:flex;align-items:center;margin:14px 0 18px}
.fs-stapel .pv-medalj+.pv-medalj{margin-left:-6px}
.fs-stapel>span:last-child:not(.pv-medalj){margin-left:12px;font-size:16px;font-weight:600;color:var(--txt2)}
.fs-logg .pv-nasta{margin-top:12px}
@media (min-width:1024px){.fs :is(.fs-karta,.fs-omslag){margin-top:0}}
@media (min-width:700px){.fs-mosaik{max-width:860px;margin-left:auto;margin-right:auto}}
`
