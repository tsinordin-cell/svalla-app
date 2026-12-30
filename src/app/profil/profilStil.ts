/** Den egna profilens stil. Ingen text under 12 px, inget att trycka på under 44 px. */
export const PROFIL_STIL = `
.pv{min-height:100vh;background:var(--bg);padding-bottom:calc(var(--nav-h) + env(safe-area-inset-bottom,0px) + 24px)}
.pv-karta{position:relative;overflow:hidden;overflow:clip;background:#0d2a40}
.pv .pv-karta{height:calc(clamp(290px,40vh,340px) + env(safe-area-inset-top,0px))!important}
.pv-karta-yta{position:absolute;inset:0;pointer-events:none}
.pv-karta-yta>svg{position:absolute;inset:0;width:100%;height:100%}
.pv-karta-yta .route-map-attr{right:8px;bottom:36px}
.pv-karta-skugga{position:sticky;top:0;z-index:1;height:calc(96px + env(safe-area-inset-top,0px));background:linear-gradient(to bottom,rgba(8,28,46,.94),rgba(8,28,46,.7) 45%,transparent);pointer-events:none}
.pv-kartlapp{position:absolute;z-index:2;left:max(16px,calc(50% - 264px));bottom:62px;max-width:calc(100% - 32px);display:flex;align-items:center;gap:10px;min-height:44px;padding:0 14px;border-radius:14px;background:var(--white);color:var(--txt2);font-size:14px;text-decoration:none;box-shadow:0 4px 18px rgba(0,45,60,.2)}
.pv-kartlapp>span{min-width:0;display:flex;align-items:baseline;gap:8px;white-space:nowrap}
.pv-kartlapp b{overflow:hidden;text-overflow:ellipsis;color:var(--txt);font-size:16px}
.pv-ark{position:relative;z-index:2;margin-top:-28px;padding-top:24px;border-radius:28px 28px 0 0;background:var(--bg);box-shadow:0 -6px 24px rgba(0,45,60,.14)}
.pv-vem{display:flex;align-items:center;gap:16px}
.pv-vem-text{flex:1;min-width:0}
.pv-om{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:4px;font-size:14px;font-weight:600;color:var(--txt2)}
.pv-vem+.pv-om{margin-top:14px}
.pv-om:empty{display:none}
.pv-om>span{display:inline-flex;align-items:center;gap:6px}
.pv-om>.pv-om-rad{color:var(--acc-text)}
[data-theme="dark"] .pv-om>.pv-om-rad{color:#f0a868}
.pv-knappar{display:flex;gap:8px;margin-top:16px}
.pv-knappar .pv-knapp{flex:1;justify-content:center}
.pv-siffror{display:flex;gap:clamp(10px,5vw,28px);margin:22px 2px 20px}
.pv-siffror dt{white-space:nowrap}
@media (max-width:374px){.pv-siffror dt{font-size:12px!important}.pv-siffror dd{font-size:24px!important}}
.pv-siffror>div{display:flex;flex-direction:column-reverse}
.pv-siffror dd{margin:0;font-size:32px;font-weight:700;letter-spacing:-1px;line-height:1;color:var(--sea);font-variant-numeric:lining-nums tabular-nums}
.pv-siffror dt{margin-top:4px;font-size:14px;color:var(--txt3)}
.pv-sidled{display:flex;gap:12px;margin:0 -16px;padding:0 16px 6px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:16px;scrollbar-width:none}
@media (hover:none){.pv-sidled::-webkit-scrollbar{display:none}}
@media (hover:hover){.pv-sidled{scrollbar-width:thin;scrollbar-color:var(--surface-3) transparent;padding-bottom:12px}}
.pv-sidled .pv-tur{flex:0 0 min(62vw,250px);aspect-ratio:4/5;border-radius:20px;scroll-snap-align:start}
.pv-logg h3{margin:18px 0 0;font-family:inherit;font-size:14px;font-weight:650;color:var(--txt3)}
.pv-logg section:first-child h3{margin-top:0}
.pv-post{display:flex;align-items:center;gap:14px;min-height:88px;border-bottom:1px solid var(--surface-3);color:var(--txt);text-decoration:none}
.pv-dag{width:36px;flex-shrink:0;font-family:var(--font-display),Georgia,serif;font-size:24px;font-weight:700;font-variant-numeric:lining-nums;color:var(--sea)}
.pv-post-text{flex:1;min-width:0}
.pv-post-text b{display:block;font-size:18px;font-weight:650;line-height:1.25;overflow-wrap:anywhere}
.pv-post-text>span{font-size:14px;color:var(--txt3)}
.pv-mini{position:relative;flex-shrink:0;width:72px;height:72px;border-radius:12px;overflow:hidden;display:flex;align-items:center;justify-content:center;color:var(--txt3);background:var(--surface-2)}
.pv-mini .route-map-attr{display:none}
.pv-kalla{margin:10px 0 0;font-size:12px;color:var(--txt3)}
.pv-rutor{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pv-rutor a{display:flex;flex-direction:column;justify-content:space-between;gap:14px;min-height:92px;padding:16px;border-radius:18px;background:var(--white);color:var(--txt);font-size:16px;font-weight:600;line-height:1.25;text-decoration:none;box-shadow:0 1px 8px rgba(0,45,60,.06)}
.pv-rutor svg{color:var(--sea)}
@media (min-width:1024px){.pv-karta.profil-hero .pv-karta-skugga{display:none}}
.pv-inre{max-width:560px;margin:0 auto;padding:0 16px}
.pv a,.pv button{-webkit-tap-highlight-color:transparent}
.pv a:focus-visible,.pv button:focus-visible{outline:2px solid var(--sea);outline-offset:2px}
.pv-avatar{width:72px;height:72px;border-radius:50%;flex-shrink:0;background:var(--grad-sea);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:600;overflow:hidden}
[data-theme="dark"] .pv-avatar{background:linear-gradient(145deg,#1c7f98,#174e6b)}
.pv-avatar img{width:100%;height:100%;object-fit:cover;display:block}
.pv-knapp{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--surface-3);background:var(--white);color:var(--sea);font:inherit;font-size:14px;font-weight:650;display:inline-flex;align-items:center;gap:6px;cursor:pointer;text-decoration:none;white-space:nowrap}
.pv-namn{font-family:inherit;font-variant-numeric:lining-nums;font-size:24px;font-weight:700;letter-spacing:-.4px;color:var(--txt);margin:0;line-height:1.2;overflow-wrap:anywhere}
.pv-foljer{display:flex;gap:18px}
.pv-bio{font-size:15px;line-height:1.5;color:var(--txt2);margin:12px 0 10px}
.pv-webb{display:inline-flex;align-items:center;gap:6px;min-height:44px;font-size:14px;font-weight:600;color:var(--sea);text-decoration:none;overflow-wrap:anywhere}
.pv-del{margin-top:28px}
.pv-rubrikrad{display:flex;align-items:baseline;gap:8px;margin:0 2px 12px}
.pv-rubrik{font-family:var(--font-display),Georgia,serif;font-size:22px;font-weight:700;color:var(--txt);margin:0;line-height:1.2}
.pv-antal{font-size:14px;font-weight:600;color:var(--txt3);font-variant-numeric:lining-nums}
.pv-tur{position:relative;display:block;overflow:hidden;background:linear-gradient(160deg,#0d2240 0%,#1a4a5e 55%,#0a7b8c 100%);text-decoration:none;color:#fff;border-radius:16px;aspect-ratio:1/1}
.pv-tur[data-arstid="vinter"]{background:linear-gradient(165deg,#1b2a41 0%,#3d5a78 60%,#7d9bb3 100%)}
.pv-tur[data-arstid="var"]{background:linear-gradient(165deg,#12344a 0%,#2b6a6c 60%,#7fa88a 100%)}
.pv-tur[data-arstid="sommar"]{background:linear-gradient(165deg,#0d3a5c 0%,#14808f 58%,#e0b266 125%)}
.pv-tur[data-arstid="host"]{background:linear-gradient(165deg,#1b2540 0%,#5b4256 58%,#c0703a 125%)}
.pv-tur--stor{border-radius:22px;aspect-ratio:4/3;box-shadow:0 8px 28px rgba(0,45,60,.16)}
.pv-tur-ikon{position:absolute;inset:0 0 25%;display:flex;align-items:center;justify-content:center;opacity:.45}
.pv-tur-text{position:absolute;left:0;right:0;bottom:0;padding:44px 12px 11px;background:linear-gradient(to top,rgba(5,20,34,.82) 0%,rgba(5,20,34,.55) 55%,transparent 100%)}
.pv-tur--stor .pv-tur-text{padding:64px 18px 16px}
.pv-tur-plats{display:block;font-size:15px;font-weight:700;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pv-tur--stor .pv-tur-plats{font-family:var(--font-display),Georgia,serif;font-size:25px}
.pv-tur-fakta{display:block;font-size:12.5px;font-weight:500;color:rgba(255,255,255,.88);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pv-tur--stor .pv-tur-fakta{font-size:14px;margin-top:4px}
.pv-tur--karta .pv-tur-text{padding-bottom:28px;background:linear-gradient(to top,rgba(5,20,34,.94) 0%,rgba(5,20,34,.82) 48%,rgba(5,20,34,.3) 80%,transparent 100%)}
.pv-tur--stor.pv-tur--karta .pv-tur-text{padding-bottom:32px}
.pv-ankare{position:absolute;top:10px;right:10px;display:flex;gap:2px;padding:6px 8px;border-radius:999px;background:rgba(5,20,34,.6)}
:is(.pv-turer,.pv-sidled) .route-map-attr{right:4px;bottom:4px;font-size:8.5px;padding:1px 5px}
.pv-turer{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
.pv-bred{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;min-height:48px;margin-top:12px;border-radius:14px;border:1px solid var(--surface-3);background:var(--white);color:var(--sea);font:inherit;font-size:15px;font-weight:650;cursor:pointer;text-decoration:none}
.pv-kort{background:var(--white);border-radius:20px;box-shadow:0 1px 8px rgba(0,45,60,.06);overflow:hidden}
.pv-kort--luft{padding:18px 16px}
.pv-rad{display:flex;align-items:center;gap:14px;min-height:60px;padding:10px 16px;text-decoration:none;color:var(--txt);position:relative}
.pv-rad+.pv-rad::before{content:"";position:absolute;top:0;left:52px;right:0;height:1px;background:var(--surface-3)}
.pv-rad-ikon{width:22px;display:flex;justify-content:center;color:var(--sea);flex-shrink:0}
.pv-rad-text{flex:1;min-width:0}
.pv-rad-namn{display:block;font-size:16px;font-weight:600}
.pv-rad-under{display:block;font-size:13px;color:var(--txt3);margin-top:1px}
.pv-pil{color:var(--txt3);flex-shrink:0}
.pv-marken{display:grid;grid-template-columns:repeat(3,1fr);gap:16px 8px;list-style:none;margin:0;padding:0}
.pv-marken li{display:flex;flex-direction:column;align-items:center;gap:7px;text-align:center;font-size:12.5px;font-weight:600;line-height:1.25;color:var(--txt);min-width:0;overflow-wrap:anywhere;hyphens:auto;-webkit-hyphens:auto}
.pv-medalj{width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#1e5c82;background:linear-gradient(160deg,#fffaf0,#f1e3c4);box-shadow:inset 0 0 0 2px #cda45a,0 3px 10px rgba(0,45,60,.12);flex-shrink:0}
.pv-medalj--last{background:var(--surface-2);color:var(--txt3);box-shadow:none}
.pv-medalj--liten{width:42px;height:42px}
.pv-nasta{display:flex;align-items:center;gap:14px}
.pv-marken+.pv-nasta{margin-top:18px;padding-top:18px;border-top:1px solid var(--surface-3)}
.pv-nasta-text{flex:1;min-width:0}
.pv-nasta-topp{display:flex;justify-content:space-between;gap:10px;font-size:15px;font-weight:650;color:var(--txt)}
.pv-nasta-topp span:last-child{font-size:13px;font-weight:600;color:var(--txt2);white-space:nowrap;align-self:center}
.pv-stapel{height:6px;border-radius:3px;background:var(--surface-3);overflow:hidden;margin-top:8px}
.pv-stapel>div{height:100%;border-radius:3px;background:var(--sea)}
.pv-lista{list-style:none;margin:16px 0 0;padding:0}
.pv-lista li{display:flex;align-items:center;gap:14px;padding:9px 0;border-top:1px solid var(--surface-3)}
.pv-lista strong{display:block;font-size:15px;font-weight:650;color:var(--txt)}
.pv-lista span{font-size:13px;color:var(--txt3)}
.pv-manader{padding:18px 16px 12px;display:flex;gap:10px;align-items:flex-end}
.pv-manader>div{flex:1;text-align:center;font-size:12.5px;color:var(--txt3)}
.pv-manader b{display:block;min-height:18px;font-size:13px;font-weight:650;color:var(--txt)}
.pv-manader i{display:block;border-radius:6px 6px 2px 2px;background:var(--sea);margin:5px auto 7px;max-width:44px}
.pv-manader i.pv-tom{background:var(--surface-3);border-radius:2px}
.pv-tomt .pv-medalj{margin:0 auto}
.pv-tomt{text-align:center;padding:30px 22px 26px}
.pv-tomt h2{font-family:var(--font-display),Georgia,serif;font-size:22px;font-weight:700;color:var(--txt);margin:14px 0 6px}
.pv-tomt p{font-size:15px;line-height:1.5;color:var(--txt2);margin:0 auto 18px;max-width:300px}
.pv-huvudknapp{display:flex;align-items:center;justify-content:center;gap:7px;min-height:50px;border-radius:999px;background:var(--sea-knapp);color:#fff;font-size:16px;font-weight:650;text-decoration:none}
.pv-textlank{display:inline-flex;align-items:center;min-height:44px;margin-top:6px;font-size:14px;font-weight:600;color:var(--sea);text-decoration:none}
.pv-turer--forst{margin-top:0}
.pv-flikar{display:flex;gap:22px;margin:0 2px 14px;border-bottom:1px solid var(--surface-3)}
.pv-flikar button{min-height:46px;padding:0;margin-bottom:-1px;border:0;border-bottom:2px solid transparent;background:none;font:inherit;font-size:16px;font-weight:650;color:var(--txt3);cursor:pointer;white-space:nowrap}
.pv-flikar button span{font-size:13px;font-weight:600}
.pv-flikar button[aria-pressed="true"]{color:var(--txt);border-bottom-color:var(--sea)}
.pv-oar{display:flex;flex-wrap:wrap;gap:8px}
.pv-o{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px;background:var(--white);border:1px solid var(--surface-3);font-size:14px;font-weight:600;color:var(--txt);text-decoration:none}
.pv-o--fler{background:none;border-color:transparent;padding:0 6px;color:var(--txt3)}
.pv-annons{display:block;text-decoration:none;color:var(--txt);border-radius:16px}
.pv-annons-bild{position:relative;display:flex;align-items:center;justify-content:center;aspect-ratio:4/3;background:var(--surface-2);color:var(--txt3)}
.pv-annons-text{display:block;padding:10px 12px 12px;font-size:13px;line-height:1.35;color:var(--txt2)}
.pv-annons-text strong{display:block;font-size:15px;color:var(--txt)}
.pv-annons-text span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pv-forum+.pv-forum{margin-top:18px}
.pv-forum h3{font-family:inherit;font-size:14px;font-weight:650;color:var(--txt2);margin:0 2px 8px}
.pv-inlagg{display:block;padding:13px 16px;text-decoration:none;font-size:13px;color:var(--txt3)}
.pv-inlagg+.pv-inlagg{border-top:1px solid var(--surface-3)}
.pv-inlagg strong{display:block;font-size:15px;font-weight:600;line-height:1.35;color:var(--txt)}
.pv-inlagg-text{display:block;font-size:14px;line-height:1.45;color:var(--txt2);margin:2px 0}
`
