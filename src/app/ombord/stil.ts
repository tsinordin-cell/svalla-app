/** Samma mått och panel som ruttsidan i Planera (PlaneraRouteSection.tsx), med eget prefix. */
export const OB_CSS = `
/* Mörkare än på resten av sajten: ombord läses allt i solsken. Text och knappar ska klara 7 mot 1. */
.ob{--txt3:var(--txt2);--ob-knapp:color-mix(in srgb,var(--sea-knapp) 76%,black);--ob-thor:var(--thor);--ob-acc:color-mix(in srgb,var(--acc-text,var(--acc)) 84%,black);--ark-topp:max(45svh,calc(100svh - var(--nav-h,64px) - env(safe-area-inset-bottom,0px) - 268px));--ob-linje:color-mix(in srgb,var(--sea) 16%,transparent);background:var(--bg);min-height:100dvh;color:var(--txt);--ob-vatten:#aad3df;--ob-vatten-2:#8cc1d4;--ob-vatten-3:#6fadc6;font-family:var(--font-inter,system-ui),-apple-system,sans-serif}
.ob-karta{position:sticky;top:0;--karta-h:100lvh;--lyft:calc(100lvh - var(--ark-topp))}
.ob-kartyta{position:relative;z-index:0}
[data-theme="dark"] .ob{--ob-acc:color-mix(in srgb,var(--acc-text) 88%,white);--ob-thor:color-mix(in srgb,var(--thor) 66%,black);--ob-vatten:#0c1f2c;--ob-vatten-2:#123447;--ob-vatten-3:#1a4860}
.ob-yta{width:100%;height:var(--karta-h);background:var(--ob-vatten)}
.ob-karta .leaflet-control-zoom{display:none}
.ob-kallor{position:absolute;z-index:450;left:20px;bottom:calc(4px + var(--lyft));font-size:10px;line-height:14px;white-space:nowrap;color:black;text-shadow:0 0 3px white,0 0 3px white,0 0 3px white}
.ob-scen[data-ljus="kvall"] .ob-kallor{color:white;text-shadow:0 0 3px black,0 0 3px black,0 0 3px black}
.ob-kallor a{display:inline-block;margin-top:-32px;padding-top:32px;color:inherit;text-decoration:none}
.ob-folj{all:unset;box-sizing:border-box;cursor:pointer;position:absolute;left:50%;bottom:calc(32px + var(--lyft));transform:translateX(-50%);z-index:500;min-height:44px;padding:0 18px;border-radius:999px;display:inline-flex;align-items:center;background:var(--white);color:var(--sea);font-size:14px;font-weight:700;white-space:nowrap;box-shadow:0 2px 12px rgba(0,30,50,.22)}
.ob-glas{position:absolute;top:0;left:0;right:0;z-index:3;pointer-events:none;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 0}
.ob-rund{all:unset;box-sizing:border-box;cursor:pointer;width:44px;height:44px;border-radius:50%;background:var(--white);box-shadow:0 2px 10px rgba(0,30,50,.18);color:var(--txt);display:inline-flex;align-items:center;justify-content:center;pointer-events:auto;flex:none}
.ob-pill{min-height:44px;box-sizing:border-box;padding:0 16px;border-radius:999px;background:var(--white);box-shadow:0 2px 10px rgba(0,30,50,.18);color:var(--txt);display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:700;text-decoration:none;pointer-events:auto;white-space:nowrap}
.ob-pil{position:absolute;z-index:3;bottom:calc(var(--lyft,0px) + var(--fraga,0px) + 44px);margin:0;display:flex;align-items:center;gap:10px;min-height:52px;box-sizing:border-box;padding:0 20px 0 12px;border-radius:999px;background:var(--ob-knapp);color:white;font-size:18px;line-height:22px;box-shadow:0 8px 28px rgba(0,30,50,.28);animation:ob-in .4s cubic-bezier(.22,1,.36,1);pointer-events:none}
.ob-pil[data-hall="v"]{left:16px}.ob-pil[data-hall="v"] svg{transform:rotate(180deg)}
.ob-pil[data-hall="h"]{right:16px;flex-direction:row-reverse;padding:0 12px 0 20px}
.ob-pil[data-trang]{min-height:36px;gap:6px;font-size:16px;line-height:20px}.ob-pil[data-trang] svg{width:20px;height:20px}
.ob-pil[data-hall="fram"]{left:50%;translate:-50%}.ob-pil[data-hall="fram"] svg{transform:rotate(-90deg)}
.ob-vykort{position:absolute;z-index:2;right:16px;top:calc(66px + env(safe-area-inset-top,0px));width:128px;margin:0;padding:5px;background:var(--white);color:var(--txt);border-radius:8px;box-shadow:0 8px 28px rgba(0,30,50,.28);transform:rotate(2deg);animation:ob-in .5s cubic-bezier(.22,1,.36,1)}
.ob-vykort img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:8px;background:var(--ob-linje) center/cover}
.ob-vykort figcaption{display:none}
.ob-okort{position:absolute;z-index:4;left:16px;right:16px;top:calc(66px + env(safe-area-inset-top,0px));max-width:420px;box-sizing:border-box;padding:12px;display:flex;align-items:flex-start;gap:14px;background:var(--white);color:var(--txt);border-radius:20px;box-shadow:0 8px 28px rgba(0,30,50,.24);animation:ob-text .3s ease both}
.ob-okort>div{flex:1;min-width:0}
.ob .ob-okort h2{margin:2px 0 0;font-size:18px;line-height:1.2}
.ob-okort p{margin:4px 0 0;font-size:14px;line-height:1.4;color:var(--txt2)}
.ob-okort .ob-rund{margin:-4px -4px 0 -6px;box-shadow:none;background:transparent}
@keyframes ob-in{from{opacity:0;transform:translateY(-14px) rotate(-3deg) scale(.94)}}
/* Första besöket: kakrutan låg på startknappen i mobilen. Här ligger den över kartan i stället. */
@media (max-width:899px){body .kakruta{top:calc(env(safe-area-inset-top,0px) + 62px)!important;bottom:auto!important}}
.ob-ark{position:relative;z-index:2;margin-top:calc(var(--ark-topp) - 100lvh);min-height:100svh;transition:transform .32s cubic-bezier(.22,1,.36,1);border-radius:28px 28px 0 0;background:var(--white);padding:29px 20px calc(var(--nav-h,64px) + env(safe-area-inset-bottom,0px) + 32px);box-shadow:0 -6px 24px rgba(0,30,50,.08)}
.ob-handtag{all:unset;box-sizing:border-box;cursor:pointer;position:absolute;top:-10px;left:50%;width:96px;height:44px;margin-left:-48px;-webkit-tap-highlight-color:transparent}
.ob-handtag::before{content:'';position:absolute;top:20px;left:29px;width:38px;height:5px;border-radius:3px;background:color-mix(in srgb,var(--txt) 18%,transparent)}
.ob :is(button,a):focus-visible{outline:2px solid var(--sea);outline-offset:2px}
.ob-topp{display:flex;align-items:center;gap:12px}
.ob-topp>div{flex:1;min-width:0}
.ob h1{font-family:var(--font-playfair,'Playfair Display'),Georgia,serif;font-size:24px;line-height:1.14;font-weight:700;margin:0;letter-spacing:-.02em;color:var(--txt)}
.ob h2{font-family:inherit;font-size:20px;font-weight:700;margin:32px 0 0;letter-spacing:-.01em;color:var(--txt)}
.ob-under{font-size:14px;line-height:1.35;color:var(--txt3);margin:3px 0 0}
.ob-under b{color:var(--ob-acc);font-weight:700}
.ob-innehall{transition:opacity .2s,visibility .2s}
.ob-ark[data-lage="karta"]{cursor:pointer}
.ob-ark[data-lage="karta"] .ob-innehall{opacity:0;visibility:hidden}
.ob-siffror{display:grid;grid-template-columns:repeat(3,1fr);margin:16px 0 0}
.ob-siffror div+div{border-left:1px solid var(--ob-linje);padding-left:14px}
.ob-siffror dt{font-size:14px;color:var(--txt3)}
.ob-siffror dd{margin:1px 0 0;font-size:20px;font-weight:700;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
.ob-start{all:unset;box-sizing:border-box;cursor:pointer;width:100%;min-height:54px;margin-top:16px;border-radius:14px;background:var(--ob-knapp);color:white;font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:10px;transition:transform .12s}
.ob-start-ljus{margin-top:10px;background:transparent;color:var(--sea);border:1.5px solid var(--ob-linje)}
.ob-start:active,.ob-rund:active,.ob-play:active,.ob-sido:active{transform:scale(.97)}
.ob-text{min-height:68px;margin:13px 0 0;font-size:16px;line-height:1.32;color:var(--txt);text-wrap:pretty}
.ob-text-stor{min-height:140px;font-size:22px;line-height:28px;font-weight:600;letter-spacing:-.01em}
.ob-text-lang{font-size:18px;line-height:24px}
.ob-text-tyst{min-height:61px;font-size:18px}
.ob-text-lag{min-height:0}
.ob .ob-klart{justify-content:flex-start;margin-top:4px;color:var(--txt2);font-weight:600}
.ob-text span{animation:ob-text .35s ease both;display:block}
@keyframes ob-text{from{opacity:0;transform:translateY(6px)}}
.ob-strack{display:flex;gap:4px;margin-top:10px}
.ob-strack i{flex:1;height:4px;border-radius:2px;background:var(--ob-linje);transition:background .3s}
.ob-strack i.pa{background:var(--acc)}
.ob-knappar{display:flex;align-items:center;gap:10px;margin-top:14px}
.ob-play{all:unset;box-sizing:border-box;cursor:pointer;flex:1;min-height:52px;border-radius:14px;background:var(--ob-knapp);color:white;font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:9px}
.ob-sido{all:unset;box-sizing:border-box;cursor:pointer;width:52px;height:52px;border-radius:14px;border:1.5px solid var(--ob-linje);color:var(--sea);display:inline-flex;align-items:center;justify-content:center;flex:none}
.ob-val{margin-top:24px;display:grid;gap:14px}
.ob-val-topp{margin-top:16px}
.ob-val p{margin:0 0 6px;font-size:14px;font-weight:700}
.ob-seg{display:flex;padding:4px;border-radius:14px;background:color-mix(in srgb,var(--sea) 9%,transparent)}
.ob-seg button{all:unset;box-sizing:border-box;cursor:pointer;flex:1;min-height:44px;padding:4px 8px;border-radius:14px;text-align:center;font-size:14px;font-weight:600;color:var(--txt);display:flex;align-items:center;justify-content:center}
.ob-seg button[aria-pressed="true"]{background:var(--white);color:var(--txt);box-shadow:0 1px 5px rgba(0,30,50,.14)}
[data-theme="dark"] .ob-seg button[aria-pressed="true"]{background:color-mix(in srgb,var(--sea) 30%,transparent)}
.ob-lista{list-style:none;margin:8px 0 0;padding:0}
.ob-lista li+li{border-top:1px solid var(--ob-linje)}
.ob-rad{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:flex;align-items:center;gap:14px;padding:11px 0;min-height:72px}
.ob-rad-ikon{width:76px;height:56px;border-radius:14px;flex:none;display:grid;place-items:center;background:var(--ob-linje);color:var(--txt2)}
.ob-missad .ob-rad-ikon{width:52px;height:44px;border-radius:8px}
.ob-rad img{width:76px;height:56px;border-radius:14px;object-fit:cover;flex:none;background:var(--ob-linje)}
.ob-rad-namn{flex:1;min-width:0;font-size:16px;font-weight:700;line-height:1.25;color:var(--txt)}
.ob-rad small{display:block;font-size:14px;font-weight:400;color:var(--txt3);margin-top:2px}
.ob-rad>svg{color:var(--txt3)}
.ob-rad small.nu{color:var(--ob-acc);font-weight:700}
.ob-ikon{flex:none;width:56px;height:56px;border-radius:14px;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--sea) 9%,transparent);color:var(--sea)}
.ob-rad small.ob-annons{display:inline-block;margin-top:5px;font-size:12px;font-weight:700;color:var(--txt2);border:1px solid var(--ob-linje);border-radius:8px;padding:1px 7px}
.ob-ruta{margin:0 0 14px;border-radius:14px;padding:12px 14px;background:color-mix(in srgb,var(--sea) 8%,transparent);font-size:14px;line-height:1.45;color:var(--txt2)}
.ob-fin{margin:26px 0 0;font-size:14px;line-height:1.55;color:var(--txt3)}
.ob-fin a{color:inherit}
.ob-skylt{margin:14px 0 0;border-radius:20px;padding:22px;background:var(--ob-thor);color:var(--thor-cream);display:flex;gap:18px;align-items:center}
.ob-skylt svg{width:124px;height:124px;flex:none;background:white;border-radius:14px}
.ob-skylt strong{display:block;font-family:var(--font-playfair,'Playfair Display'),Georgia,serif;font-size:24px;line-height:1.15}
.ob-skylt span{display:block;margin-top:8px;font-size:14px;line-height:1.4}
.ob-siffror-o div{padding-right:8px}
.ob-siffror-o dt{line-height:1.25}
.ob-siffror-o{align-items:end}
.ob-tid{list-style:none;margin:22px 0 0;padding:0}
.ob-tid li{position:relative;padding:0 0 22px 28px}
.ob-tid li:before{content:'';position:absolute;left:5px;top:12px;bottom:-6px;width:2px;background:color-mix(in srgb,var(--acc) 34%,transparent)}
.ob-tid li:last-child:before{display:none}
.ob-tid li:after{content:'';position:absolute;left:0;top:4px;width:12px;height:12px;border-radius:999px;box-sizing:border-box;background:var(--white);border:3px solid var(--acc)}
.ob-tid span{display:block;font-size:14px;font-weight:700;line-height:20px;color:var(--ob-acc)}
.ob-tid h3{margin:1px 0 0;font-size:18px;line-height:1.25;font-weight:700;color:var(--txt)}
.ob-tid p{margin:4px 0 0;font-size:16px;line-height:1.45;color:var(--txt2)}
.ob-kallrad{margin-top:0}
/* Sajtens flytande knappar och Thorkels hälsning låg ovanpå spelaren. */
.fb-flytande,.fb-liten-ruta{display:none!important}
.ob-sparat{display:flex;align-items:center;justify-content:center;gap:7px;margin:14px 0 0;font-size:14px;line-height:1.35;color:var(--txt3)}
.ob-sparat svg{flex:none;color:var(--sea)}
.ob-missad{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:flex;align-items:center;gap:12px;margin-top:12px;padding:8px 16px 8px 8px;border-radius:14px;background:color-mix(in srgb,var(--acc) 13%,transparent);color:var(--txt);font-size:14px;line-height:1.3;animation:ob-text .4s ease both}
.ob-missad img{width:52px;height:44px;border-radius:8px;object-fit:cover}
.ob-missad span{flex:1}
.ob-missad b{display:block;font-size:16px}
.ob-missad svg{color:var(--ob-acc)}
.ob-scen{position:relative}
.ob-scen .ob-yta{position:relative;overflow:hidden}
.ob-yta .ob-lager{position:absolute;inset:0;opacity:0;transition:opacity .35s ease}
.ob-yta .ob-lager-pa{opacity:1}
.ob-still{position:absolute;inset:0;overflow:hidden;opacity:0;transition:opacity .15s}
.ob-still-inne{opacity:1}
.ob-still img{position:absolute;max-width:none}
.ob-still-inne~.ob-scen,.ob-still-inne~.ob-scen .ob-yta{background:none}
.ob-still-inne~.ob-scen .ob-laddar{display:none}
.ob-scen{--ob-vatten:#aad3df;background:var(--ob-vatten)}
.ob-missad.ob-hem{margin:0 0 14px;padding:12px 14px}
.ob-scen[data-eld] .ob-himmel{background:linear-gradient(color-mix(in srgb,orangered 26%,transparent),transparent 46%)}
.ob-sankt{pointer-events:none}
.ob-sankt>div{position:relative;width:180px;height:96px;opacity:0;transition:opacity .8s}
.ob-sankt>.ob-sankt-pa{opacity:1}
.ob-sankt img{position:absolute;filter:grayscale(1);height:auto;max-width:none;opacity:0;animation:ob-sjunk 2.6s ease-in both}
.ob-sankt span{position:absolute;left:8%;top:22%;width:84px;color:color-mix(in srgb,saddlebrown 55%,black);opacity:0}
.ob-sankt span+span{left:50%;top:40%;width:70px}
.ob-sankt span svg{display:block;width:100%;filter:drop-shadow(0 0 2px white)}
.ob-sankt-skepp span{animation:ob-skepp 7s ease-in-out both}
.ob-sankt-skepp span+span{animation-delay:1.8s}
@keyframes ob-sjunk{0%{opacity:0;transform:translateY(-64px)}25%{opacity:1}60%{opacity:1;transform:translateY(0)}100%{opacity:.72;transform:translateY(7px) scale(.86)}}
@keyframes ob-skepp{0%{opacity:0;transform:translateY(-16px)}22%{opacity:1;transform:translateY(-8px)}100%{opacity:.7;transform:translateY(16px) rotate(-11deg)}}
@media (prefers-reduced-motion:reduce){.ob-sankt img{animation:none;opacity:.8}.ob-sankt span{animation:none}.ob-sankt-skepp span{opacity:.8}}
.ob-scen[data-ljus="solnedgang"]{--ob-vatten:#a3b9cc}
.ob-scen[data-ljus="kvall"]{--ob-vatten:#0c1f2c}
.ob-scen[data-ljus="solnedgang"] .ob-himmel{background:linear-gradient(rgba(255,160,90,.2),transparent 55%)}
.ob-laddar{position:absolute;left:50%;top:calc((100% - var(--lyft))/2);width:150px;height:74px;margin:-37px 0 0 -75px}
.ob-himmel{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2;transition:opacity .3s}
.ob-ror .ob-himmel{opacity:0}
.ob-ror *,.ob-ror *::before,.ob-ror *::after{animation-play-state:paused!important}
.ob-ror .ob-gung img,.ob-ror .ob-spegel img{filter:none}
.ob-ror .ob-spegel,.ob-ror .ob-gung b{visibility:hidden}
.ob-moln{position:absolute;left:-60%;top:6%;width:90%;height:34%;border-radius:50%;background:radial-gradient(closest-side,rgba(20,50,70,.13),transparent);animation:ob-moln 70s linear infinite}
.ob-moln-2{top:30%;width:120%;height:26%;animation-duration:105s;animation-delay:-50s}
.ob-masar{position:absolute;left:0;top:24%;display:block;width:90px;height:50px;animation:ob-masar 95s linear infinite;animation-delay:4s;opacity:0}
.ob-masar svg{position:absolute;width:22px;filter:drop-shadow(0 9px 2px rgba(10,50,75,.25));animation:ob-vinge 1.25s ease-in-out infinite alternate}
.ob-masar svg:nth-child(2){left:34px;top:14px;width:18px;animation-delay:-.3s}
.ob-masar svg:nth-child(3){left:58px;top:-4px;width:15px;animation-delay:-.45s}
@keyframes ob-moln{to{transform:translateX(280%)}}
@keyframes ob-masar{0%{opacity:0;transform:translate(-100px,60px)}2%{opacity:.95}34%{opacity:.95;transform:translate(110vw,-90px)}35%,100%{opacity:0;transform:translate(110vw,-90px)}}
@keyframes ob-vinge{from{transform:scaleY(1)}to{transform:scaleY(.25)}}
.ob-flikar{display:flex;gap:2px;border-radius:999px;background:var(--white);box-shadow:0 2px 10px rgba(0,30,50,.18);pointer-events:auto}
.ob-flikar a{min-height:44px;min-width:44px;box-sizing:border-box;justify-content:center;padding:0 12px;border-radius:999px;display:inline-flex;align-items:center;font-size:14px;font-weight:700;color:var(--txt2);text-decoration:none;white-space:nowrap}
.ob-flikar button{all:unset;min-height:44px;box-sizing:border-box;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;font-size:14px;font-weight:700;color:var(--txt2);white-space:nowrap;cursor:pointer}
.ob-flikar button:focus-visible{outline:3px solid var(--ob-acc);outline-offset:2px}
.ob-flikar button[aria-pressed=true],.ob-flikar a[aria-current]{background:var(--ob-knapp);color:white}
.ob-figur{position:relative;flex:none;display:inline-flex}
.ob-figur>span+span{position:absolute;right:-5px;bottom:-3px;height:22px;padding:0 6px;border-radius:999px;background:var(--acc-knapp);display:flex;align-items:center;gap:2px;opacity:0;transform:scale(.4);transition:opacity .25s,transform .35s cubic-bezier(.34,1.56,.64,1);box-shadow:0 0 0 2.5px var(--white)}
.ob-pratar>span+span{opacity:1;transform:none}
.ob-figur>span+span i{width:2.5px;height:11px;border-radius:2px;background:white;animation:ob-stapel .9s ease-in-out infinite;transform-origin:50% 50%}
.ob-figur i:nth-child(2){animation-delay:-.55s!important}.ob-figur i:nth-child(3){animation-delay:-.25s!important}.ob-figur i:nth-child(4){animation-delay:-.7s!important}
.ob-figur::after{content:'z z';position:absolute;right:-8px;top:-9px;font:800 15px/1 inherit;font-family:inherit;color:var(--txt2);opacity:0;pointer-events:none}
.ob-slumrar>span:first-child{animation:ob-slumra 4.8s ease-in-out infinite;transform-origin:50% 90%}
.ob-slumrar::after{animation:ob-zz 4.8s ease-out infinite}
@keyframes ob-slumra{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(5deg) translateY(1.5px)}}
@keyframes ob-zz{0%,15%{opacity:0;transform:translate(-6px,8px) scale(.7)}45%{opacity:.95}85%,100%{opacity:0;transform:translate(6px,-6px) scale(1.1)}}
@keyframes ob-stapel{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}
.ob-resa{position:relative;height:30px;margin:12px 22px 0}
.ob-resa::before,.ob-resa-gjord{content:'';position:absolute;left:0;bottom:4px;height:4px;border-radius:2px;width:100%;background:var(--ob-linje)}
.ob-resa .ob-resa-gjord{width:var(--har);background:var(--acc)}
.ob-resa i{position:absolute;bottom:1px;width:10px;height:10px;margin-left:-5px;border-radius:50%;box-sizing:border-box;background:var(--white);border:2.5px solid color-mix(in srgb,var(--sea) 45%,var(--white));transition:background .4s,border-color .4s,transform .4s}
.ob-resa i.klar{background:var(--acc);border-color:var(--acc)}
.ob-resa img{position:absolute;left:var(--har);bottom:4px;width:44px;margin-left:-22px;animation:ob-gung 3.6s ease-in-out infinite;transform-origin:50% 90%}
.ob-farja{pointer-events:none}
.ob-vand,.ob-gung{position:absolute;inset:0;transform-origin:50% 86%}
.ob-gung{animation:ob-gung 4.2s ease-in-out infinite}
.ob-gung img{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 5px 5px rgba(10,50,75,.28))}
.ob-spegel{position:absolute;left:3%;right:3%;top:90%;height:42%;overflow:hidden;opacity:.26;-webkit-mask:linear-gradient(black,transparent);mask:linear-gradient(black,transparent)}
.ob-spegel img{position:absolute;left:0;top:-10%;width:100%;transform:scaleY(-.6);filter:blur(1.2px)}
.ob-gung b{position:absolute;left:38%;top:5%;width:11px;height:11px;border-radius:50%;background:radial-gradient(circle at 40% 35%,white,rgba(223,231,234,.9));opacity:0;animation:ob-rok 3.6s linear infinite}
.ob-gung b:nth-of-type(2){animation-delay:-1.2s}.ob-gung b:nth-of-type(3){animation-delay:-2.4s}
@keyframes ob-gung{0%,100%{transform:translateY(0) rotate(-1.3deg)}50%{transform:translateY(-2.5px) rotate(1.3deg)}}
@keyframes ob-rok{0%{opacity:0;transform:translate(0,4px) scale(.35)}12%{opacity:.9}100%{opacity:0;transform:translate(-46px,-34px) scale(2.6)}}
.ob-nal{all:unset;position:absolute;top:0;left:0;will-change:transform;display:flex;flex-direction:column;align-items:center;cursor:pointer}
.ob-pin{position:relative;display:block;width:44px;height:44px;border-radius:50%;background:var(--thor-cream);border:3px solid var(--white);box-sizing:border-box;box-shadow:0 4px 12px rgba(10,50,75,.35);transition:width .45s cubic-bezier(.34,1.56,.64,1),height .45s cubic-bezier(.34,1.56,.64,1),border-color .3s,opacity .4s}
.ob-pin::before{content:'';position:absolute;left:50%;top:50%;width:max(100% + 16px,48px);height:max(100% + 16px,48px);transform:translate(-50%,-50%);border-radius:50%}
.ob-pin u{display:block;background:url(/thorkel-avatar.svg) center/cover;width:100%;height:100%;border-radius:50%}
.ob-pin i{position:absolute;left:50%;bottom:calc(100% + 7px);transform:translateX(-50%);padding:4px 10px;border-radius:999px;background:var(--white);color:var(--txt);font:700 14px/1.2 var(--font-inter,system-ui),sans-serif;white-space:nowrap;box-shadow:0 2px 8px rgba(10,50,75,.22);opacity:0;transition:opacity .3s}
.ob-nal-nu .ob-pin i,.ob-nal-nasta .ob-pin i{opacity:1}
.ob-stang{width:3px;height:18px;background:var(--white);transform-origin:50% 100%;transition:height .45s}
.ob-nal-flyttad .ob-pin{z-index:1}
.ob-nal-flyttad .ob-stang{background:var(--ob-knapp)}
.ob-nal-flyttad .ob-fot{background:var(--ob-knapp);width:10px;height:6px}
.ob-fot{width:18px;height:7px;margin-top:-4px;border-radius:50%;background:rgba(10,50,75,.3)}
.ob-nal-nu .ob-pin{width:62px;height:62px;border-color:var(--acc);animation:ob-hopp 2.6s ease-in-out infinite}
.ob-nal-nu .ob-stang{height:30px;background:var(--acc)}
.ob-nal-nu .ob-fot{position:relative}
.ob-nal-nu .ob-fot::before,.ob-nal-nu .ob-fot::after{content:'';position:absolute;left:50%;top:50%;width:90px;height:38px;margin:-19px 0 0 -45px;border-radius:50%;border:2.5px solid var(--acc);box-sizing:border-box;opacity:0;animation:ob-ring 2.8s ease-out infinite}
.ob-nal-nu .ob-fot::after{animation-delay:-1.4s}
.ob-nal-klar .ob-pin{width:32px;height:32px;opacity:.85}
.ob-langt .ob-pin{width:34px;height:34px;border-width:2.5px}
.ob-langt .ob-nal-nasta .ob-pin i{opacity:0}
.ob-langt .ob-stang{height:9px}
.ob-tatt .ob-nal:not(.ob-nal-nu) .ob-pin{width:30px;height:30px;border-width:2px}
.ob-langt.ob-tatt .ob-nal:not(.ob-nal-nu) .ob-pin{width:28px;height:28px}
.ob-langt .ob-nal-nu .ob-pin i,.ob-nal:hover .ob-pin i,.ob-nal:focus-visible .ob-pin i{opacity:1}
@keyframes ob-hopp{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@keyframes ob-ring{0%{transform:scale(.2);opacity:.9}100%{transform:scale(1.5);opacity:0}}
.ob-oruta{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:14px}
.ob-ide{position:relative;margin-top:14px;padding:18px;border-radius:20px;border:1px solid var(--ob-linje)}
.ob-ide header{display:flex;align-items:center;gap:12px}
.ob-ide h2{margin:0;font-size:18px;line-height:1.2}
.ob-ide small{font-size:14px;color:var(--txt3)}
.ob-ide p{margin:10px 0 0;font-size:16px;line-height:1.5;color:var(--txt2)}
.ob-lank{display:inline-flex;align-items:center;gap:6px;min-height:44px;margin-top:4px;font-size:16px;font-weight:700;color:var(--sea);text-decoration:none}
.ob-fakta{margin:14px 0 0;display:grid;gap:14px}
.ob-fakta dt{font-size:14px;font-weight:700;color:var(--txt3)}
.ob-fakta dd{margin:2px 0 0;font-size:16px;line-height:1.5}
.ob-kliv{animation:ob-text .5s ease both}
.ob-iden-topp{position:relative;height:300px;overflow:hidden;background:linear-gradient(var(--sea-xl),var(--ob-vatten))}
.ob-hav{position:absolute;inset:0}
.ob-hav img{position:absolute}
.ob-hav-sol{width:84px;right:12%;top:72px;animation:ob-sol 60s linear infinite}
.ob-hav-o{width:min(62%,420px);left:-4%;bottom:74px}
.ob-hav-bat{position:absolute;width:210px;height:104px;bottom:52px;left:0;animation:ob-over 34s linear infinite}
.ob-hav-vag{position:absolute;left:-10%;right:-10%;bottom:0;height:80px;background:var(--ob-vatten-2);border-radius:50% 50% 0 0/16px 16px 0 0;animation:ob-dyning 7s ease-in-out infinite}
.ob-hav-vag-2{height:58px;background:var(--ob-vatten-3);animation-delay:-3.5s}
@keyframes ob-sol{to{transform:rotate(360deg)}}
@keyframes ob-over{from{transform:translateX(-230px)}to{transform:translateX(100vw)}}
@keyframes ob-dyning{0%,100%{transform:translate(-1.5%,3px)}50%{transform:translate(1.5%,-3px)}}
.ob-iden-text{position:relative;margin:-26px auto 0;max-width:1080px;box-sizing:border-box;border-radius:28px 28px 0 0;background:var(--white);padding:28px 20px calc(var(--nav-h,64px) + env(safe-area-inset-bottom,0px) + 32px)}
.ob-iden-kort{display:grid;gap:14px;margin-top:20px}
.ob-iden-kort .ob-ide{margin:0}
.ob-steg{list-style:none;counter-reset:s;margin:14px 0 0;padding:0;display:grid;gap:12px}
.ob-steg li{counter-increment:s;display:flex;align-items:center;gap:12px;font-size:16px;line-height:1.4}
.ob-steg li::before{content:counter(s);flex:none;width:32px;height:32px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--ob-knapp);color:white;font-weight:700}
.ob-dold{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ob-tva{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ob-bjuden{margin-top:16px;padding:14px;border-radius:14px;background:color-mix(in srgb,var(--acc) 13%,transparent)}
.ob-bjuden p{margin:0;font-size:16px;font-weight:700}
.ob-bjuden .ob-start{margin-top:10px}
.ob-stampel{flex:none;width:44px;height:44px;box-sizing:border-box;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:var(--txt3);border:2px dashed color-mix(in srgb,var(--txt3) 45%,transparent);transition:color .3s,border-color .3s,background .3s}
.ob-stampel[data-har="true"]{color:var(--ob-acc);border:2.5px solid var(--acc);background:color-mix(in srgb,var(--acc) 12%,transparent);box-shadow:inset 0 0 0 3px var(--white),inset 0 0 0 4px color-mix(in srgb,var(--acc) 55%,transparent);animation:ob-stampla .45s cubic-bezier(.3,1.5,.5,1)}
@keyframes ob-stampla{from{transform:scale(2.1) rotate(-14deg);opacity:0}}
.ob-ser{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:flex;align-items:center;gap:12px;margin-top:12px;padding:8px 16px 8px 8px;border-radius:14px;border:1.5px solid var(--ob-linje);color:var(--txt);font-size:16px;font-weight:700;line-height:1.25;animation:ob-text .4s ease both}
.ob-ser>span+span{flex:1}
.ob-ser small{display:block;font-size:14px;font-weight:400;color:var(--txt3)}
.ob-ser>svg{color:var(--sea)}
.ob-ser-klar{border-color:color-mix(in srgb,var(--acc) 45%,transparent)}
.ob-ser-klar>svg{color:var(--ob-acc)}
.ob-antal{font-size:14px;font-weight:600;color:var(--txt3);margin-left:6px}
.ob-stamplar{list-style:none;margin:16px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px 8px}
.ob-stamplar li{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;line-height:1.25;text-align:center;color:var(--txt2);overflow-wrap:anywhere}
.ob-stamplar .ob-stampel{width:62px;height:62px}
.ob-svar{margin-top:24px;padding:18px;border-radius:20px;background:var(--ob-thor);color:var(--thor-cream)}
.ob .ob-svar h2{margin:8px 0 6px;color:inherit;font-family:var(--font-playfair,'Playfair Display'),Georgia,serif;font-size:24px}
.ob-svar p{margin:4px 0 0;font-size:16px;line-height:1.45}
.ob-lankknapp{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:8px;min-height:44px;font-size:16px;font-weight:700;color:var(--sea)}
.ob-klockval{all:unset;box-sizing:border-box;cursor:pointer;width:100%;min-height:52px;display:flex;align-items:center;gap:10px;margin-top:12px;font-size:14px;font-weight:600;color:var(--txt)}
.ob-klockval>span{flex:1}
.ob-klockval svg{flex:none;color:var(--sea)}
.ob-klockval i{position:relative;flex:none;width:46px;height:28px;border-radius:999px;background:color-mix(in srgb,var(--txt2) 80%,transparent);transition:background .2s}
.ob-klockval i::before{content:'';position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:white;transition:transform .2s}
.ob-klockval[aria-checked="true"] i{background:var(--ob-knapp)}
.ob-klockval[aria-checked="true"] i::before{transform:translateX(18px)}
.ob-prov{display:flex;width:fit-content;margin:4px auto 0;padding:0 12px}
.ob[data-fas="start"]{--ark-topp:max(26svh,calc(100svh - var(--nav-h,64px) - env(safe-area-inset-bottom,0px) - 432px))}
.ob-snabb .ob-seg button{white-space:nowrap;padding-left:4px;padding-right:4px}
.ob-snabb{display:grid;gap:8px;margin-top:14px}
.ob-seg button small,.ob-start small{display:block;font-size:12px;font-weight:500;line-height:1.3;color:var(--txt2)}
.ob-start small{color:inherit}
.ob-galler{display:flex;gap:8px;align-items:flex-start;margin-top:8px}
.ob-galler svg{flex:none;margin-top:1px}
.ob .ob-innehall .ob-h2-start{margin:16px 0 10px;font-size:16px;line-height:22px}
.ob-tva-start{grid-template-columns:1fr 1fr}
.ob-tva-start .ob-start{margin:0;min-height:62px;padding:6px 10px;text-align:center;line-height:1.2}
.ob-tva-start small{display:block;margin-top:2px;font-size:13px;font-weight:500;color:var(--txt2)}
.ob-smala{display:flex;flex-wrap:wrap;justify-content:center;gap:0 22px;margin-top:4px}
.ob-smala .ob-lankknapp{font-size:14px}
.ob-tva-start .ob-start:not(.ob-start-ljus) small{color:inherit}
.ob .ob-plats{margin-top:8px}
.ob-betyg{display:flex;justify-content:center;gap:8px;margin-top:12px}
.ob-betyg button{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;padding:0 14px;border-radius:14px;border:1.5px solid var(--ob-linje);display:inline-flex;align-items:center;font-size:14px;font-weight:600;color:var(--txt2)}
.ob .ob-betyg-tack{margin-top:12px;text-align:center}
.ob-sportkort{margin-top:16px;padding:12px 16px 4px;border-radius:20px;background:color-mix(in srgb,var(--sea) 7%,transparent)}
.ob-sportkort p{display:flex;gap:10px;margin:0;font-size:16px;line-height:1.4;color:var(--txt)}
.ob-sportkort p svg{flex:none;margin-top:1px;color:var(--ob-acc)}
.ob-sportkort .ob-lankknapp{font-size:14px;text-decoration:none}
.ob-fler{margin-top:16px;border-top:1px solid var(--ob-linje)}
.ob-fler summary{display:flex;align-items:center;justify-content:space-between;min-height:48px;cursor:pointer;list-style:none;font-size:16px;font-weight:700;color:var(--sea)}
.ob-fler summary::-webkit-details-marker{display:none}
.ob-fler summary svg{transition:transform .2s}
.ob-fler[open] summary svg{transform:rotate(90deg)}
.ob-fler .ob-egenruta:first-of-type{margin-top:0}
.ob-egenruta{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px;padding:10px 10px 10px 16px;border-radius:16px;background:color-mix(in srgb,var(--sea) 7%,transparent);font-size:16px;font-weight:700}
.ob-egenruta .ob-start{width:auto;flex:none;margin:0;min-height:48px;padding:0 18px;background:var(--white)}
.ob-vald{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;font-size:14px;line-height:1.35;color:var(--txt2)}
.ob-vald .ob-lankknapp{flex:none;padding:0 4px}
.ob-fraga{margin:16px 0 0}
.ob-fraga .ob-val{margin-top:12px}
.ob-fraga+.ob-start{scroll-margin-bottom:calc(var(--nav-h,64px) + env(safe-area-inset-bottom,0px) + 16px)}
.ob .ob-h1-tyst{font-size:20px}
.ob[lang="de"] .ob-h1-tyst{font-size:17px}
.ob-gissa{margin-top:10px}
.ob-gissa strong{display:block;font-size:17px;line-height:1.25}
.ob-gissa>div{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.ob-gissa button{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;padding:4px 10px;border-radius:14px;border:1.5px solid var(--ob-linje);display:flex;align-items:center;justify-content:center;text-align:center;font-size:14px;font-weight:600;line-height:1.2;color:var(--txt)}
.ob-gissa button[aria-pressed="true"]{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 13%,transparent)}
.ob-gissa p{margin:6px 0 0;font-size:14px;color:var(--txt2)}
.ob .ob-facit{display:flex;align-items:center;gap:8px;margin:12px 0;font-size:16px;font-weight:700}
.ob-samling{position:fixed;inset:0;z-index:3000;overflow-y:auto;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:safe center;padding:calc(20px + env(safe-area-inset-top,0px)) 24px calc(20px + env(safe-area-inset-bottom,0px));background:var(--white);text-align:center}
.ob-samling>*{max-width:420px}
.ob-samling h2:focus{outline:none}
.ob .ob-samling h2{margin:0;font-size:24px}
.ob-samling p{margin:6px 0 12px;font-size:16px;line-height:1.4}
.ob-samling .ob-kod{width:min(100%,260px);height:auto;aspect-ratio:1;margin:0 auto}
.ob-samling .ob-nu{min-height:88px;font-size:28px}
.ob-samling .ob-start+.ob-start,.ob-samling .ob-lankknapp+.ob-start{margin-top:8px}
.ob-samling-rad{display:flex;justify-content:center;gap:24px;margin-top:8px}
.ob-rakna{display:block;font-size:96px;line-height:120px;color:var(--ob-acc);animation:ob-text .25s ease both}
.ob-hort{margin:20px 0 12px}
.ob-resekort canvas{display:block;width:100%;max-width:420px;height:auto;margin:12px auto;border-radius:20px;box-shadow:0 4px 20px rgba(0,30,50,.16)}
.ob-resekort .ob-under{text-align:center;margin-top:8px}
.ob-stamplar button{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:flex;flex-direction:column;align-items:center;gap:6px}
.ob-stampeltips{margin-top:12px}
.ob-svar .ob-lankknapp{color:inherit;margin-top:4px}
.ob-ihop{display:flex;gap:16px;align-items:center;margin-top:16px;padding:14px;border-radius:14px;background:color-mix(in srgb,var(--sea) 8%,transparent)}
.ob-ihop strong{font-size:16px}
.ob-ihop p{margin:4px 0 0;font-size:14px;line-height:1.4;color:var(--txt2)}
.ob-kod{display:block;width:128px;height:128px;flex:none;background:white;border-radius:8px}
.ob-koder{list-style:none;margin:16px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.ob-koder li{padding:14px;border-radius:20px;border:1px solid var(--ob-linje);font-size:14px;line-height:1.4;color:var(--txt2)}
.ob-koder .ob-kod{width:100%;height:auto;aspect-ratio:1;margin-bottom:10px}
.ob-koder strong{display:block;font-size:16px;color:var(--txt)}
.ob-par{width:100%;border-collapse:collapse;margin-top:14px;font-size:16px;line-height:1.4}
.ob-par th,.ob-par td{text-align:left;vertical-align:top;padding:11px 10px 11px 0;border-top:1px solid var(--ob-linje)}
.ob-par thead th,.ob-par thead td{border-top:0;font-size:14px;color:var(--txt3)}
.ob-par tbody th{font-size:14px;font-weight:700;color:var(--txt2);width:26%}
.ob-krav{list-style:none;margin:18px 0 0;padding:0}
.ob-krav li{display:flex;gap:12px;padding:12px 0;border-top:1px solid var(--ob-linje);font-size:16px;line-height:1.45;color:var(--txt2)}
.ob-krav svg{flex:none;margin-top:2px;color:var(--ob-acc)}
.ob-krav strong{display:block;color:var(--txt)}
.ob-krav a{color:var(--sea)}
.ob-smal{max-width:720px}
.ob-langt .ob-nal.ob-nal-liten:not(.ob-nal-nu) .ob-pin{width:14px;height:14px;border-width:2.5px;background:var(--ob-knapp)}
.ob-langt .ob-nal-liten:not(.ob-nal-nu) .ob-pin u,.ob-langt .ob-nal-liten:not(.ob-nal-nu) .ob-stang,.ob-langt .ob-nal-liten:not(.ob-nal-nu) .ob-fot{display:none}
.ob-langt .ob-nal-liten.ob-nal-klar .ob-pin{background:var(--acc)}
@media (prefers-reduced-motion:reduce){.ob-slumrar::after{opacity:.9}.ob-slumrar>span:first-child,.ob-slumrar::after,.ob-ark,.ob-innehall{transition:none}.ob-vykort,.ob-pil,.ob-text span,.ob-ser,.ob-stampel,.ob-gung,.ob-gung b,.ob-resa img,.ob-nal-nu .ob-pin,.ob-figur i,.ob-moln,.ob-masar,.ob-masar svg,.ob-hav-bat,.ob-hav-sol{animation:none!important}}
@media (max-width:350px){.ob-glas{padding-left:12px;padding-right:12px;gap:6px}.ob-flikar{gap:0}.ob-flikar a{padding:0 6px}.ob-flikar button{padding:0 9px}.ob-kallor{left:12px;right:12px;white-space:normal}}
@media (min-width:900px){
  .ob-grid{display:grid;grid-template-columns:minmax(0,1fr) 460px;height:100vh}
  .ob-karta{height:100vh;--karta-h:100vh;--lyft:0px}
  .ob-karta .leaflet-control-zoom{display:block}
  .ob-ark{margin-top:0;min-height:0;border-radius:0;box-shadow:-12px 0 40px rgba(0,30,50,.08);max-height:100vh;overflow-y:auto;padding:32px 28px 40px}
  .ob-handtag{display:none}
  .ob-iden-topp{height:380px}
  .ob-iden-text{padding:36px 40px 60px}
  .ob-iden-kort{grid-template-columns:repeat(3,1fr)}
  .ob-koder{grid-template-columns:repeat(4,1fr)}
  .ob-glas{padding:20px 24px 0}
  .ob-vykort{width:300px;right:24px;top:84px;padding:8px 8px 0}
  .ob-okort{left:24px;top:84px}
  .ob-vykort figcaption{display:block;font-size:16px;font-weight:700;line-height:1.2;padding:10px 6px 12px}
  .ob h1{font-size:32px}
}
`
