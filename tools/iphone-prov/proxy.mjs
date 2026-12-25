// Visar svalla.se som den är (4001) och med den nya ändringen (4002), för simulatorn.
// Manifestet tas bort i båda, annars öppnar ikonen alltid startsidan.
import http from 'node:http'
import fs from 'node:fs'
const css = fs.readFileSync(new URL('./klockfarg.css', import.meta.url), 'utf8')
const BORT = new Set(['content-encoding', 'content-length', 'transfer-encoding', 'connection', 'strict-transport-security', 'content-security-policy'])
function starta(port, efter) {
  http.createServer(async (req, res) => {
    try {
      if (req.url.startsWith('/borta.json') || req.url.startsWith('/sw')) { res.writeHead(404); return res.end() }
      const kropp = []; for await (const d of req) kropp.push(d)
      const h = { ...req.headers }; for (const n of ['host', 'connection', 'accept-encoding', 'origin', 'referer', 'content-length']) delete h[n]
      const s = await fetch('https://svalla.se' + req.url, { method: req.method, headers: h, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(kropp), redirect: 'manual' })
      const ut = {}; s.headers.forEach((v, n) => { if (!BORT.has(n)) ut[n] = n === 'location' ? v.replace('https://svalla.se', '') : v })
      if ((s.headers.get('content-type') || '').includes('text/html')) {
        let t = (await s.text()).replaceAll('/manifest.json', '/borta.json')
        t = efter ? t.replaceAll('black-translucent', 'default') : t
        if (efter) t = t.replace('</body>', `<script>(()=>{const f=()=>{if(document.querySelector('.klockfarg'))return;const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.append(s);const d=document.createElement('div');d.className='klockfarg';document.body.append(d)};f();setInterval(f,1000)})()</script></body>`)
        console.log(port, s.status, req.url.slice(0, 60)); res.writeHead(s.status, ut); return res.end(t)
      }
      res.writeHead(s.status, ut); res.end(Buffer.from(await s.arrayBuffer()))
      if (!/_next|\.(png|svg|jpg|webp|woff2)/.test(req.url)) console.log(port, s.status, req.url.slice(0, 60))
    } catch (e) { console.log(port, 'FEL', req.url.slice(0, 60), String(e).slice(0, 120)); res.writeHead(502); res.end(String(e)) }
  }).listen(port, () => console.log('proxy', port, efter ? 'efter' : 'före'))
}
starta(4001, false); starta(4002, true)
