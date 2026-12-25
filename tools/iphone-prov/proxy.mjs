// Visar svalla.se för simulatorn: 4001 som den är, 4002 med ändringen, 4003 gammal ikon (black-translucent) med remsan.
// /prov-profil: Profil kräver inloggning, så här står samma topprad och yta med påhittade rader och sajtens riktiga stilar.
// Manifestet är sidans riktiga, men startadressen är sidan själv. Annars öppnar ikonen alltid startsidan.
import http from 'node:http'
import fs from 'node:fs'
const css = fs.readFileSync(new URL('./klockfarg.css', import.meta.url), 'utf8')
const PROFIL = fs.readFileSync(new URL('./profil.html', import.meta.url), 'utf8')
const BORT = new Set(['content-encoding', 'content-length', 'transfer-encoding', 'connection', 'strict-transport-security', 'content-security-policy'])
const MATT = `const m=document.createElement('div');m.style.cssText='position:absolute;height:env(safe-area-inset-top,0px);width:1px;visibility:hidden';document.body.append(m);
const v=document.createElement('div');v.style.cssText='position:fixed;left:16px;right:16px;top:52%;z-index:99999;background:#ff0;color:#000;font:12px/1.4 monospace;padding:6px;pointer-events:none';document.body.append(v);
setInterval(()=>{const k=document.querySelector('.klockfarg'),s=k&&getComputedStyle(k),h=document.elementsFromPoint(innerWidth/2,4).slice(0,3).map(e=>e.tagName+'.'+String(e.className).slice(0,18));
v.textContent='ENTRE '+(navigator.userAgent.match(/OS [\\d_]+|Version.[\\d.]+/g)||[]).join(' ')+' standalone='+matchMedia('(display-mode: standalone)').matches+' nav='+navigator.standalone+' yta='+innerWidth+'x'+innerHeight+' inset='+m.offsetHeight+' remsa='+(s?s.display+' '+s.backgroundColor+' '+k.offsetHeight+' '+s.webkitBackgroundClip:'nej')+' body='+getComputedStyle(document.body).backgroundColor+' tema='+(document.documentElement.dataset.theme||'-')+' topp='+h.join(',')},1000)`
function starta(port, remsa, lage) {
  http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, 'http://x')
      if (u.pathname === '/m.json') {
        const m = await (await fetch('https://svalla.se/manifest.json')).json()
        const start = u.searchParams.get('start') || '/'
        res.writeHead(200, { 'content-type': 'application/manifest+json' }); return res.end(JSON.stringify({ ...m, start_url: start, id: start }))
      }
      if (u.pathname.startsWith('/sw')) { res.writeHead(404); return res.end() }
      const kropp = []; for await (const d of req) kropp.push(d)
      const h = { ...req.headers }; for (const n of ['host', 'connection', 'accept-encoding', 'origin', 'referer', 'content-length']) delete h[n]
      const s = await fetch('https://svalla.se' + (u.pathname === '/prov-profil' ? '/rutter' : req.url), { method: req.method, headers: h, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(kropp), redirect: 'manual' })
      const ut = {}; s.headers.forEach((v, n) => { if (!BORT.has(n)) ut[n] = n === 'location' ? v.replace('https://svalla.se', '') : v })
      if ((s.headers.get('content-type') || '').includes('text/html')) {
        let t = (await s.text()).replaceAll('/manifest.json', '/m.json?start=' + encodeURIComponent(u.pathname))
        t = t.replaceAll('black-translucent', lage)
        if (u.pathname === '/prov-profil') {
          const i = t.indexOf('<body'), j = t.indexOf('>', i) + 1
          t = t.slice(0, i).replace(/<script\b[\s\S]*?<\/script>/g, '').replace(/<link[^>]*as="script"[^>]*>/g, '') + t.slice(i, j) + PROFIL + '</body></html>'
        }
        const ny = remsa ? `const f=()=>{if(document.querySelector('.klockfarg'))return;const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.append(s);const d=document.createElement('div');d.className='klockfarg';document.body.append(d)};f();setInterval(f,1000);` : ''
        t = t.replace('</body>', () => `<script>(()=>{${ny}${MATT.replace('ENTRE', String(port))}})()</script></body>`)
        console.log(port, s.status, req.url.slice(0, 60)); res.writeHead(s.status, ut); return res.end(t)
      }
      res.writeHead(s.status, ut); res.end(Buffer.from(await s.arrayBuffer()))
    } catch (e) { console.log(port, 'FEL', req.url.slice(0, 60), String(e).slice(0, 120)); res.writeHead(502); res.end(String(e)) }
  }).listen(port, () => console.log('proxy', port))
}
starta(4001, false, 'black-translucent'); starta(4002, true, 'default'); starta(4003, true, 'black-translucent')
