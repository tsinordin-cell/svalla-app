// Provsida för kartrutor: samma tre rutor stoppas i den gamla och den nya kartan. En kopplas ner, en svarar 404, en svarar först andra gången.
import http from 'node:http'
import fs from 'node:fs'
const js = fs.readFileSync(new URL('./sida.js', import.meta.url))
const lager = new Map(), antal = {}
http.createServer(async (req, res) => {
  const u = req.url.split('?')[0]
  if (u === '/karta') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><html lang="sv"><meta charset="utf-8"><title>Karta</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>:root{--map-preview-bg:#e8efe3}body{margin:6px;font:600 13px system-ui}p{margin:4px 0}.route-map-attr{display:none}</style><div id="k"></div><script src="/sida.js"></script></html>') }
  if (u === '/sida.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(js) }
  const m = u.match(/^\/([a-z-]+)\/https:\/+(tile\.openstreetmap\.org|tiles\.openseamap\.org)(\/.+\.png)$/)
  if (!m) { res.writeHead(404); return res.end() }
  const nr = antal[u] = (antal[u] || 0) + 1, ruta = m[3]
  console.log('RUTA', m[1], ruta, 'försök', nr)
  if (m[1] !== 'sjo') {
    if (ruta.includes('36057/19276')) return req.socket.destroy()
    if (ruta.includes('36057/19275')) { res.writeHead(404); return res.end() }
    if (ruta.includes('36056/19276') && (nr === 1 || /gammal/.test(m[1]))) { res.writeHead(503); return res.end() }
  }
  const a = 'https://' + m[2] + ruta
  if (!lager.has(a)) lager.set(a, fetch(a, { headers: { 'user-agent': 'svalla-kartkontroll/1.0', referer: 'https://svalla.se/' } }).then(async s => Buffer.from(await s.arrayBuffer())))
  try { const b = await lager.get(a); res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'no-store' }); res.end(b) } catch { res.writeHead(502); res.end() }
}).listen(4020, () => console.log('karta 4020'))
