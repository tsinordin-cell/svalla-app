/** Samma mått och panel som ruttsidan i Planera (PlaneraRouteSection.tsx), med eget prefix. */
export const OB_CSS = `
.ob{--ark-topp:max(45svh,calc(100svh - var(--nav-h,64px) - env(safe-area-inset-bottom,0px) - 268px));--ob-linje:color-mix(in srgb,var(--sea) 16%,transparent);background:var(--bg);min-height:100dvh;color:var(--txt);font-family:var(--font-inter,system-ui),-apple-system,sans-serif}
.ob-karta{position:sticky;top:0;--karta-h:100lvh;--lyft:calc(100lvh - var(--ark-topp))}
.ob-kartyta{position:relative;z-index:0}
.ob-yta{width:100%;height:var(--karta-h);background:var(--sea-xl,#e8f2fa)}
.ob-karta .leaflet-control-zoom{display:none}
.ob-kallor{position:absolute;z-index:450;left:20px;bottom:calc(4px + var(--lyft));font-size:12px;line-height:18px;color:var(--txt2);text-shadow:0 0 3px var(--white),0 0 3px var(--white)}
.ob-kallor a{color:inherit;text-decoration:none}
.ob-folj{all:unset;box-sizing:border-box;cursor:pointer;position:absolute;left:50%;bottom:calc(32px + var(--lyft));transform:translateX(-50%);z-index:500;min-height:44px;padding:0 18px;border-radius:999px;display:inline-flex;align-items:center;background:var(--white);color:var(--sea);font-size:14px;font-weight:700;white-space:nowrap;box-shadow:0 2px 12px rgba(0,30,50,.22)}
.ob-glas{position:absolute;top:0;left:0;right:0;z-index:3;pointer-events:none;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 0}
.ob-rund{all:unset;box-sizing:border-box;cursor:pointer;width:44px;height:44px;border-radius:50%;background:var(--white);box-shadow:0 2px 10px rgba(0,30,50,.18);color:var(--txt);display:inline-flex;align-items:center;justify-content:center;pointer-events:auto;flex:none}
.ob-pill{min-height:44px;box-sizing:border-box;padding:0 16px;border-radius:999px;background:var(--white);box-shadow:0 2px 10px rgba(0,30,50,.18);color:var(--txt);display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:700;text-decoration:none;pointer-events:auto;white-space:nowrap}
.ob-vykort{position:absolute;z-index:2;right:16px;top:calc(66px + env(safe-area-inset-top,0px));width:min(46vw,190px);margin:0;padding:5px 5px 0;background:var(--white);color:var(--txt);border-radius:8px;box-shadow:0 8px 28px rgba(0,30,50,.28);transform:rotate(2deg);animation:ob-in .5s cubic-bezier(.22,1,.36,1)}
.ob-vykort img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:8px}
.ob-vykort figcaption{font-size:14px;font-weight:700;line-height:1.2;padding:7px 4px 8px}
@keyframes ob-in{from{opacity:0;transform:translateY(-14px) rotate(-3deg) scale(.94)}}
.ob-ark{position:relative;z-index:2;margin-top:calc(var(--ark-topp) - 100lvh);min-height:100svh;transition:transform .32s cubic-bezier(.22,1,.36,1);border-radius:28px 28px 0 0;background:var(--white);padding:29px 20px calc(var(--nav-h,64px) + env(safe-area-inset-bottom,0px) + 32px);box-shadow:0 -6px 24px rgba(0,30,50,.08)}
.ob-handtag{all:unset;box-sizing:border-box;cursor:pointer;position:absolute;top:-10px;left:50%;width:96px;height:44px;margin-left:-48px;-webkit-tap-highlight-color:transparent}
.ob-handtag::before{content:'';position:absolute;top:20px;left:29px;width:38px;height:5px;border-radius:3px;background:color-mix(in srgb,var(--txt) 18%,transparent)}
.ob :is(button,a):focus-visible{outline:2px solid var(--sea);outline-offset:2px}
.ob-topp{display:flex;align-items:center;gap:12px}
.ob-topp>div{flex:1;min-width:0}
.ob h1{font-family:var(--font-playfair,'Playfair Display'),Georgia,serif;font-size:24px;line-height:1.14;font-weight:700;margin:0;letter-spacing:-.02em;color:var(--txt)}
.ob h2{font-family:inherit;font-size:20px;font-weight:700;margin:32px 0 0;letter-spacing:-.01em;color:var(--txt)}
.ob-under{font-size:14px;line-height:1.35;color:var(--txt3);margin:3px 0 0}
.ob-under b{color:var(--acc-text,var(--acc));font-weight:700}
.ob-innehall{transition:opacity .2s,visibility .2s}
.ob-ark[data-lage="karta"]{cursor:pointer}
.ob-ark[data-lage="karta"] .ob-innehall{opacity:0;visibility:hidden}
.ob-siffror{display:grid;grid-template-columns:repeat(3,1fr);margin:16px 0 0}
.ob-siffror div+div{border-left:1px solid var(--ob-linje);padding-left:14px}
.ob-siffror dt{font-size:14px;color:var(--txt3)}
.ob-siffror dd{margin:1px 0 0;font-size:20px;font-weight:700;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
.ob-start{all:unset;box-sizing:border-box;cursor:pointer;width:100%;min-height:54px;margin-top:16px;border-radius:14px;background:var(--sea-knapp);color:white;font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:10px;transition:transform .12s}
.ob-start-ljus{margin-top:10px;background:transparent;color:var(--sea);border:1.5px solid var(--ob-linje)}
.ob-start:active,.ob-rund:active,.ob-play:active,.ob-sido:active{transform:scale(.97)}
.ob-text{min-height:68px;margin:13px 0 0;font-size:16px;line-height:1.32;color:var(--txt);text-wrap:pretty}
.ob-text span{animation:ob-text .35s ease both;display:block}
@keyframes ob-text{from{opacity:0;transform:translateY(6px)}}
.ob-strack{display:flex;gap:4px;margin-top:10px}
.ob-strack i{flex:1;height:4px;border-radius:2px;background:var(--ob-linje);transition:background .3s}
.ob-strack i.pa{background:var(--acc)}
.ob-knappar{display:flex;align-items:center;gap:10px;margin-top:14px}
.ob-play{all:unset;box-sizing:border-box;cursor:pointer;flex:1;min-height:52px;border-radius:14px;background:var(--sea-knapp);color:white;font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:9px}
.ob-sido{all:unset;box-sizing:border-box;cursor:pointer;width:52px;height:52px;border-radius:14px;border:1.5px solid var(--ob-linje);color:var(--sea);display:inline-flex;align-items:center;justify-content:center;flex:none}
.ob-val{margin-top:24px;display:grid;gap:14px}
.ob-val p{margin:0 0 6px;font-size:14px;font-weight:700}
.ob-seg{display:flex;padding:4px;border-radius:14px;background:color-mix(in srgb,var(--sea) 9%,transparent)}
.ob-seg button{all:unset;box-sizing:border-box;cursor:pointer;flex:1;min-height:44px;padding:4px 8px;border-radius:14px;text-align:center;font-size:14px;font-weight:600;color:var(--txt2);display:flex;align-items:center;justify-content:center}
.ob-seg button[aria-pressed="true"]{background:var(--white);color:var(--txt);box-shadow:0 1px 5px rgba(0,30,50,.14)}
[data-theme="dark"] .ob-seg button[aria-pressed="true"]{background:color-mix(in srgb,var(--sea) 30%,transparent)}
.ob-lista{list-style:none;margin:8px 0 0;padding:0}
.ob-lista li+li{border-top:1px solid var(--ob-linje)}
.ob-rad{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:flex;align-items:center;gap:14px;padding:11px 0;min-height:72px}
.ob-rad img{width:76px;height:56px;border-radius:14px;object-fit:cover;flex:none;background:var(--ob-linje)}
.ob-rad-namn{flex:1;min-width:0;font-size:16px;font-weight:700;line-height:1.25;color:var(--txt)}
.ob-rad small{display:block;font-size:14px;font-weight:400;color:var(--txt3);margin-top:2px}
.ob-rad>svg{color:var(--txt3)}
.ob-rad small.nu{color:var(--acc-text,var(--acc));font-weight:700}
.ob-ikon{flex:none;width:56px;height:56px;border-radius:14px;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--sea) 9%,transparent);color:var(--sea)}
.ob-rad small.ob-annons{display:inline-block;margin-top:5px;font-size:12px;font-weight:700;color:var(--txt2);border:1px solid var(--ob-linje);border-radius:8px;padding:1px 7px}
.ob-ruta{margin:0 0 14px;border-radius:14px;padding:12px 14px;background:color-mix(in srgb,var(--sea) 8%,transparent);font-size:14px;line-height:1.45;color:var(--txt2)}
.ob-fin{margin:26px 0 0;font-size:14px;line-height:1.55;color:var(--txt3)}
.ob-fin a{color:inherit}
.ob-skylt{margin:14px 0 0;border-radius:20px;padding:22px;background:var(--thor);color:var(--thor-cream);display:flex;gap:18px;align-items:center}
.ob-skylt svg{width:124px;height:124px;flex:none;background:white;border-radius:14px}
.ob-skylt strong{display:block;font-family:var(--font-playfair,'Playfair Display'),Georgia,serif;font-size:24px;line-height:1.15}
.ob-skylt span{display:block;margin-top:8px;font-size:14px;line-height:1.4}
.ob-nal{position:relative;display:flex;align-items:center;justify-content:center;border-radius:50%;background:var(--white);border:2.5px solid var(--white);box-sizing:border-box;box-shadow:0 0 0 1px rgba(0,45,60,.14),0 3px 10px rgba(0,45,60,.28);color:var(--sea)}
.ob .ob-nal img{width:100%!important;height:100%!important;border-radius:50%;display:block;background:var(--thor)}
.ob-nal b{font:700 14px/1 var(--font-inter,system-ui),sans-serif}
.ob-nal i,.ob-brygga i{position:absolute;top:calc(100% + 4px);left:50%;transform:translateX(-50%);font:700 14px/1.15 var(--font-inter,system-ui),sans-serif;white-space:nowrap;color:var(--txt);text-shadow:0 0 3px var(--white),0 0 3px var(--white),0 0 4px var(--white),0 0 4px var(--white);pointer-events:none}
.ob-nal-klar{opacity:.62}
.ob-nal-nu{border-color:var(--acc)}
.ob-nal-nu::before{content:'';position:absolute;inset:-4px;border-radius:50%;border:3px solid var(--acc);animation:ob-puls 1.8s ease-out infinite}
@keyframes ob-puls{from{transform:scale(1);opacity:.8}to{transform:scale(1.7);opacity:0}}
.ob-brygga{position:relative;display:block;width:14px;height:14px;box-sizing:border-box;border-radius:50%;background:var(--white);border:3.5px solid var(--sea)}
.ob-brygga i{font-weight:600;font-size:12px;top:auto;bottom:calc(100% + 3px)}
.ob-brygga-v i{left:auto;right:calc(100% + 5px);bottom:auto;top:-1px;transform:none}
.ob-langt .ob-brygga i{display:none}
.ob-langt .ob-bat svg{width:24px;height:38px;margin:8px 5px}
/* Sajtens flytande knappar och Thorkels hälsning låg ovanpå spelaren. */
.fb-flytande,.fb-ruta{display:none!important}
.ob-bat{display:block;width:34px;height:54px;filter:drop-shadow(0 3px 5px rgba(0,30,50,.4))}
@media (prefers-reduced-motion:reduce){.ob-ark,.ob-innehall{transition:none}.ob-vykort,.ob-text span,.ob-nal-nu::before{animation:none}}
@media (min-width:900px){
  .ob-grid{display:grid;grid-template-columns:minmax(0,1fr) 460px;height:100vh}
  .ob-karta{height:100vh;--karta-h:100vh;--lyft:0px}
  .ob-karta .leaflet-control-zoom{display:block}
  .ob-ark{margin-top:0;min-height:0;border-radius:0;box-shadow:-12px 0 40px rgba(0,30,50,.08);max-height:100vh;overflow-y:auto;padding:32px 28px 40px}
  .ob-handtag{display:none}
  .ob-glas{padding:20px 24px 0}
  .ob-vykort{width:300px;right:24px;top:84px;padding:8px 8px 0}
  .ob-vykort figcaption{font-size:16px;padding:10px 6px 12px}
  .ob h1{font-size:32px}
}
`
