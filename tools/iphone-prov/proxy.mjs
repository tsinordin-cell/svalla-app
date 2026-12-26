// Visar svalla.se för simulatorn: 4001 som den är, 4002 med ändringen, 4003 gammal ikon (black-translucent) med remsan.
// /prov-profil: Profil kräver inloggning, så här står samma topprad och yta med påhittade rader och sajtens riktiga stilar.
// Manifestet är sidans riktiga, men startadressen är sidan själv. Annars öppnar ikonen alltid startsidan.
import http from 'node:http'
import fs from 'node:fs'
const css = fs.readFileSync(new URL('./klockfarg.css', import.meta.url), 'utf8')
const LUFT = n => fs.readFileSync(new URL('./luft.css', import.meta.url), 'utf8').replace('LUFT', n)
const SKROLL = fs.readFileSync(new URL('./skroll.css', import.meta.url), 'utf8')
// Samma villkor som ToppradGom.tsx i ändringen.
const FORBI = `addEventListener('scroll',()=>{const r=document.querySelector('header.app-topbar'),y=document.querySelector('[data-topprad-mork-yta], .app-topbar-vag');if(r&&y)r.classList.toggle('app-topbar--forbi',y.getBoundingClientRect().bottom-(Number(y.dataset.toppradMorkYta)||0)<=24)},{passive:true});`
// Samma villkor som Statusrad.tsx. SAND är ett försök: bandet undan även när den sandfärgade menyn skrollat förbi.
const BAND = v => `addEventListener('scroll',()=>{const b=document.querySelector('.statusrad'),t=document.querySelector('${v}');if(b)b.classList.toggle('statusrad--undan',!!t&&scrollY>=24&&t.getBoundingClientRect().bottom<=24)},{passive:true});`
const NYTT = fs.readFileSync(new URL('./nytt.css', import.meta.url), 'utf8'), NYTT_JS = fs.readFileSync(new URL('./nytt.js', import.meta.url), 'utf8')
const SAND = SKROLL + '/* sand */'
const PROFIL = fs.readFileSync(new URL('./profil.html', import.meta.url), 'utf8')
const BORT = new Set(['content-encoding', 'content-length', 'transfer-encoding', 'connection', 'strict-transport-security', 'content-security-policy'])
const MATT = `const m=document.createElement('div');m.style.cssText='position:absolute;height:env(safe-area-inset-top,0px);width:1px;visibility:hidden';document.body.append(m);
addEventListener('error',e=>navigator.sendBeacon('/matt','FEL '+e.message));
let n=0;setInterval(()=>{const nej=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Endast nödvändiga');if(nej)nej.click();
const k=document.querySelector('.klockfarg'),s=k&&getComputedStyle(k);if(n++%10===1)navigator.sendBeacon('/matt',location.pathname+' app='+navigator.standalone+' '+innerWidth+'x'+innerHeight+' inset='+m.offsetHeight+' remsa='+(s?s.display+' '+s.backgroundColor:'nej')+' y='+Math.round(scrollY)+' bredd='+document.documentElement.scrollWidth+' tema='+document.documentElement.dataset.theme)},1000)`
const vantar = new Map(); let raknare = 0
// Fem sätt att rita ovanför sidans överkant, en spalt var. Rutorna är 10 px höga, så höjden går att räkna.
const RAND = f => `background:repeating-linear-gradient(180deg,${f} 0 10px,#fff 10px 20px)`
const TOPP = `<div class="upptack-shell-x"></div><style>:root .klockfarg{display:none!important}body{margin:0;min-height:2400px;background:#bcdde8;font:600 16px system-ui}.k{width:72px;height:360px}p{margin:420px 12px 0}</style>
<div class="k" style="position:fixed;left:0;top:-70px;${RAND('#d33')}"></div>
<div class="k" style="position:absolute;left:80px;top:-70px;${RAND('#282')}"></div>
<div style="position:fixed;left:160px;top:0;width:72px;bottom:0"><div class="k" style="position:absolute;top:-70px;${RAND('#22c')}"></div></div>
<div class="k" style="position:fixed;left:240px;top:-70px;will-change:transform;${RAND('#a2a')}"></div>
<div class="k" style="position:fixed;left:320px;top:0;${RAND('#000')}"></div><p>Rad ett</p><p>Rad tva</p>`
// Filer från svalla.se sparas i minnet, så att provet inte blir trögt och sajten slipper samma fråga flera gånger.
const lager = new Map(); const FAST = /^\/(planera|upptack|farjor|forum|topplista|o\/moja|upptack\/huvudskar-gasthamn|rutter|sok|u\/tsinordin|upptack\/molle-hamn-krog|forum\/hamnar-bryggor\/2802e502-02c4-4586-a54a-765923c7675b|forum\/o\/sandhamn)$|^\/(_next\/static|kartstil|ikoner|fonts|api\/(discovery|vader))|\.(png|webp|jpg|svg|ico|woff2)(\?|$)/
const T0 = Date.now(); const kl = () => 't=' + String(Math.round((Date.now() - T0) / 1000)).padStart(4, '0')
async function hamta(url, val) {
  const spar = (val.method || 'GET') === 'GET' && FAST.test(url)
  if (spar && lager.has(url)) return lager.get(url)
  const jobb = (async () => { const s = await fetch('https://svalla.se' + url, val); const kropp = Buffer.from(await s.arrayBuffer()); return { status: s.status, headers: s.headers, kropp } })()
  if (spar) { lager.set(url, jobb); jobb.then(s => { if (s.status !== 200) lager.delete(url) }, () => lager.delete(url)) }
  return jobb
}
async function varm() {
  for (const sida of (process.env.SIDOR || '/forum').split(',')) {
    const html = (await hamta(sida, {})).kropp.toString(); const filer = [...new Set(html.match(/\/_next\/static\/[^"'\\ )]+/g) || [])]
    let ok = 0; for (const f of filer) { try { if ((await hamta(f.replaceAll('&amp;', '&'), {})).status === 200) ok++ } catch {} }
    console.log('VARM', kl(), sida, ok + ' av ' + filer.length)
  }
}
setInterval(() => { for (const [p, s, v] of vantar.values()) if (Date.now() - s > 10000) console.log('HANGER', p, v) }, 15000)
function starta(port, remsa, lage, mork, stil = css) {
  http.createServer(async (req, res) => {
    const t0 = Date.now(), nr = ++raknare; vantar.set(nr, [port, t0, req.url.slice(0, 90)])
    res.on('close', () => { vantar.delete(nr); const ms = Date.now() - t0; if (ms > 4000 || !res.writableFinished) console.log('TROG', port, res.statusCode, ms + 'ms', res.writableFinished ? 'klar' : 'avbruten', req.url.slice(0, 90)) })
    try {
      const u = new URL(req.url, 'http://x')
      if (u.pathname === '/m.json') {
        const m = await (await fetch('https://svalla.se/manifest.json')).json()
        const start = u.searchParams.get('start') || '/'
        res.writeHead(200, { 'content-type': 'application/manifest+json' }); return res.end(JSON.stringify({ ...m, start_url: start, id: start, ...(u.searchParams.get('namn') ? { name: u.searchParams.get('namn'), short_name: u.searchParams.get('namn') } : {}) }))
      }
      // Lätt sida att lägga till från: Safari är för trög på de riktiga. Samma taggar, ikonen öppnar den riktiga sidan.
      if (u.pathname === '/lagg') {
        const q = u.search.replace(/[<>"]/g, '')
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
        return res.end(`<!doctype html><html lang="sv"><head><meta charset="utf-8"><title>${(u.searchParams.get('namn') || '').replace(/[^A-Za-z]/g, '')}</title><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="${lage}"><link rel="manifest" href="/m.json${q}"></head><body><p>Ett</p><p>Två</p><p>Tre</p><p>Fyra</p></body></html>`)
      }
      if (u.pathname.startsWith('/sw')) { res.writeHead(404); return res.end() }
      const kropp = []; for await (const d of req) kropp.push(d)
      if (u.pathname === '/matt') { console.log('MATT', kl(), port, Buffer.concat(kropp).toString().slice(0, 200)); res.writeHead(204); return res.end() }
      const h = { ...req.headers }; for (const n of ['host', 'connection', 'accept-encoding', 'origin', 'referer', 'content-length']) delete h[n]
      if (/text\/html/.test(req.headers.accept || '') && u.pathname !== '/lagg') console.log('BEGAR', kl(), port, u.pathname)
      const s = await hamta(/^\/prov-/.test(u.pathname) ? '/rutter' : req.url, { method: req.method, headers: h, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(kropp), redirect: 'manual' })
      const ut = {}; s.headers.forEach((v, n) => { if (!BORT.has(n)) ut[n] = n === 'location' ? v.replace('https://svalla.se', '') : v })
      if ((s.headers.get('content-type') || '').includes('text/html')) {
        let t = s.kropp.toString().replaceAll('/manifest.json', '/m.json?start=' + encodeURIComponent(u.pathname))
        t = t.replaceAll('black-translucent', lage)
        if (/^\/prov-/.test(u.pathname)) {
          const i = t.indexOf('<body'), j = t.indexOf('>', i) + 1
          t = t.slice(0, i).replace(/<script\b[\s\S]*?<\/script>/g, '').replace(/<link[^>]*as="script"[^>]*>/g, '') + t.slice(i, j) + (u.pathname === '/prov-topp' ? TOPP : PROFIL) + '</body></html>'
        }
        if (mork) t = t.replace('<html', '<html data-theme="dark"').replace('<head>', `<head><script>try{localStorage.setItem('svalla-theme','dark')}catch{}</script>`)
        if (remsa) t = t.replace('</head>', () => '<style>' + stil + '</style></head>')
        const ny = stil === NYTT ? NYTT_JS : stil === SKROLL ? FORBI + BAND('.under-klockan--mork') : stil === SAND ? BAND('.mm:not(.mm-start), .planera-flikar') : remsa ? `const f=()=>{if(document.querySelector('.klockfarg'))return;const d=document.createElement('div');d.className='klockfarg';document.body.append(d)};f();setInterval(f,1000);` : ''
        t = t.replace('</body>', () => `<script>(()=>{${ny}${MATT}})()</script></body>`)
        console.log('SIDA', kl(), port, s.status, req.url.slice(0, 60)); res.writeHead(s.status, ut); return res.end(t)
      }
      // 4008: publicerade svalla.se utan blocket TOPPLUFT (villkoret i @supports blir falskt).
      if ([4008, 4012, 4013].includes(port) && /css/.test(s.headers.get('content-type') || '')) { const f = s.kropp.toString(), n = f.replace(/anchor-name: ?--a/g, 'finns-inte:1'); console.log('UTAN', kl(), u.pathname.slice(-24), n !== f); res.writeHead(s.status, ut); return res.end(n) }
      res.writeHead(s.status, ut); res.end(s.kropp)
    } catch (e) { console.log(port, 'FEL', req.url.slice(0, 60), String(e).slice(0, 120)); res.writeHead(502); res.end(String(e)) }
  }).listen(port, () => console.log('proxy', port))
}
starta(4001, false, 'black-translucent'); starta(4002, true, 'default'); starta(4003, true, 'black-translucent'); starta(4004, true, 'default', true)
starta(4005, true, 'black-translucent', false, LUFT(20)); starta(4006, true, 'black-translucent', false, LUFT(32)); starta(4007, true, 'black-translucent', true, LUFT(32))

starta(4008, false, 'black-translucent')
starta(4012, true, 'black-translucent', false, NYTT); starta(4013, true, 'black-translucent', true, NYTT)
starta(4011, true, 'black-translucent', false, SAND); starta(4009, true, 'black-translucent', false, SKROLL); starta(4010, true, 'black-translucent', true, SKROLL)
varm().catch(e => console.log('FEL varm', String(e).slice(0, 120)))
