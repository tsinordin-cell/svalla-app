/**
 * Små fristående sidor som länkar i mejl leder till: avregistrering och avstängning.
 * Låg tidigare i /api/email/unsubscribe. Flyttad hit när forumets mejl fick en egen sida (2026-12-25).
 */
import { NextResponse } from 'next/server'

/** HTML-respons — minimal, mobil-vänlig bekräftelse-sida */
function htmlPage(opts: { title: string; heading: string; body: string; lugnLank?: boolean }): string {
  return `<!doctype html>
<html lang="sv">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta name="referrer" content="no-referrer">
<title>${opts.title} · Svalla</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;
       background:#eef3f6;color:#162d3a;min-height:100vh;
       display:flex;align-items:center;justify-content:center;padding:32px 16px}
  .card{background:#fff;border-radius:18px;padding:40px 36px;max-width:480px;width:100%;
        box-shadow:0 4px 24px rgba(0,45,60,0.08);text-align:center}
  .hero{background:linear-gradient(135deg,#1e5c82,#0a7b8c);margin:-40px -36px 32px;
        padding:24px 36px;border-radius:18px 18px 0 0;color:#fff;
        font-family:Georgia,'Times New Roman',serif;font-size:18px;font-weight:700;
        letter-spacing:3px;text-align:left}
  h1{font-family:Georgia,'Times New Roman',serif;font-size:24px;color:#0d2a3e;margin-bottom:14px}
  p{font-size:15px;line-height:1.6;color:#3d5865;margin-bottom:14px}
  a{display:inline-block;margin-top:18px;padding:12px 24px;border-radius:12px;
    background:#1e5c82;color:#fff;font-weight:700;text-decoration:none;font-size:14px}
  a.text{background:none;color:#1e5c82;font-weight:600;font-size:15px;margin-top:10px}
  .meta{font-size:12px;color:#8aa4b0;margin-top:24px}
  form{margin-top:8px}
  button.lugn{background:#1e5c82;width:100%;margin-top:4px}
  button.ljus{background:#e6eff4;color:#0d2a3e;width:100%;margin-top:4px}
  button{padding:12px 24px;border-radius:12px;border:0;background:#c0392b;color:#fff;
         font-weight:700;font-size:15px;cursor:pointer;font-family:inherit}
  button:focus-visible,a:focus-visible{outline:2px solid #0d2a3e;outline-offset:3px}
</style>
</head>
<body>
  <div class="card">
    <div class="hero">SVALLA</div>
    <h1>${opts.heading}</h1>
    ${opts.body}
    <a href="https://svalla.se"${opts.lugnLank ? ' class="text"' : ''}>Tillbaka till Svalla</a>
  </div>
</body>
</html>`
}

const HTML_HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex',
}

export function sida(status: number, opts: { title: string; heading: string; body: string; lugnLank?: boolean }): NextResponse {
  return new NextResponse(htmlPage(opts), { status, headers: HTML_HEADERS })
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
