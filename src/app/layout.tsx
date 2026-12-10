import { serializeForScript } from '@/lib/serializeForScript'
import type { Metadata, Viewport } from 'next'
import { Playfair_Display } from 'next/font/google'
import { Suspense } from 'react'
import './globals.css'

// Display-typsnitt för rubriker. Hostas lokalt av Vercel via next/font —
// ingen extern Google Fonts-fetch (CSP-säkert) och inget FOUT.
const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '700', '900'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-display',
})
import Nav from '@/components/Nav'
import Sidtopp from '@/components/Sidtopp'
import InstallPrompt from '@/components/InstallPrompt'
import PushPrompt from '@/components/PushPrompt'
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister'
import ToastContainer from '@/components/Toast'
import ThemeProvider from '@/components/ThemeProvider'
import OfflineToast from '@/components/OfflineToast'
import PostHogProvider from '@/components/PostHogProvider'
import PostHogPageView from '@/components/PostHogPageView'
import CookieConsent from '@/components/CookieConsent'
import FeedbackWidget from '@/components/FeedbackWidget'
import ForstaBesok from '@/components/ForstaBesok'
import GuideKontroll from '@/components/GuideKontroll'
import AppLankLyssnare from '@/components/AppLankLyssnare'
// Speed Insights laddas först efter samtycke till analys (kort b03754f5, 2026-11-29).
import SpeedInsightsSamtycke from '@/components/SpeedInsightsSamtycke'
// Note: Leaflet CSS is imported dynamically in client components that need it, not here

export const metadata: Metadata = {
  title: {
    default: 'Svalla | Skärgården börjar här',
    template: '%s | Svalla',
  },
  // Meta description = "underrubriken" under titeln i Googles resultat. PR #173
  // (2026-08-21) bytte taglinen till "Sveriges samlade skärgårdssida" och
  // skrev i commit-meddelandet att även meta description byttes — men bara
  // OG/Twitter ändrades; den här raden låg kvar med den gamla sociala texten
  // ("Logga dina båtturer … följ andra seglare"). Rättad 2026-09-29 (kort
  // 52376ae5) till samma text som OG, utökad så att inga sökord försvinner
  // (båt, restauranger, kusten finns kvar).
  description: 'Allt om svenska öar: öprofiler, restauranger, aktiviteter, båttider och ruttplanering för skärgårdsresan längs hela kusten, från Bohuslän till Höga kusten.',
  keywords: ['skärgård', 'båtliv', 'segla', 'logga tur', 'skärgårdsrestaurang', 'Sverige', 'Stockholm'],
  authors: [{ name: 'Svalla' }],
  creator: 'Svalla',
  metadataBase: new URL('https://svalla.se'),
  openGraph: {
    type: 'website',
    locale: 'sv_SE',
    url: 'https://svalla.se',
    siteName: 'Svalla',
    title: 'Svalla | Skärgården börjar här',
    description: 'Allt om svenska öar: öprofiler, restauranger, aktiviteter och ruttplanering för skärgårdsresan.',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Svalla | Skärgården börjar här',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Svalla | Skärgården börjar här',
    description: 'Allt om svenska öar: öprofiler, restauranger, aktiviteter och ruttplanering för skärgårdsresan.',
    images: ['/opengraph-image'],
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Svalla',
  },
  icons: {
    icon: [
      { url: '/favicon.svg',  type: 'image/svg+xml' },   // primär — skalas perfekt i alla storlekar
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.svg',
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  verification: {
    google: 'EtRPKzzEk_uNIH6VTi31ltZ0JjzGbmQ8KPm47pWdvL8',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // revision 2026-10-02 (P2-3): nypzoom var avstängd (maximumScale 1, userScalable false).
  // Det bryter mot WCAG 1.4.4 och gör texten oläslig för den som ser dåligt. iPhone-zoomen
  // vid fokus på fält hanteras i globals.css (16 px i fält på iOS) i stället.
  themeColor: '#1e5c82',
  viewportFit: 'cover',  // Täcker notch på iPhone
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv" suppressHydrationWarning className={playfair.variable}>
      <head>
        {/* Sätt data-theme FÖRE första målningen. ThemeProvider gör samma sak
            i en useEffect, men den kör först efter hydrering — på tunga sidor
            (t.ex. /team) hann sidan visas LJUS i flera sekunder innan mörkt
            läge slog till. Rapporterat av Tom 2026-08-11 med skärmdump.
            Logiken MÅSTE spegla resolvedTheme() i ThemeProvider.tsx: läs
            'svalla-theme' ur localStorage; 'auto' = ljust hela dygnet (förhandsvisning 2026-11-19, Max: varmt och ljust alltid).
            Blockerande med flit — ett async-script hade inte hindrat blixten. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('svalla-theme')||'auto';var d=t==='dark';document.documentElement.setAttribute('data-theme',d?'dark':'light')}catch(e){}",
          }}
        />
        {/* TILLFÄLLIG DIAGNOS (tas bort innan något går live): med ?konsol=1 i
            adressen samlas webbläsarens varningar och fel och visas i en ruta
            längst ner på sidan, eftersom granskningens webbläsare inte visar konsolen. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(location.search.indexOf('konsol=1')>-1){var L=window.__konsol=[];var f=function(k,a){try{L.push(k+': '+Array.prototype.map.call(a,function(x){try{return x instanceof Error?(x.name+': '+x.message):typeof x==='object'?JSON.stringify(x).slice(0,300):String(x)}catch(e){return String(x)}}).join(' ').slice(0,500))}catch(e){}};['warn','error'].forEach(function(k){var o=console[k];console[k]=function(){f(k,arguments);return o.apply(console,arguments)}});window.addEventListener('error',function(e){var t=e.target;if(t&&t!==window&&(t.src||t.href)){L.push('resurs: '+(t.src||t.href))}else{L.push('fel: '+(e.message||'')+' @ '+(e.filename||'')+':'+(e.lineno||''))}},true);window.addEventListener('unhandledrejection',function(e){var r=e.reason;L.push('rejection: '+(r&&r.message?r.message:String(r)).slice(0,500))});document.addEventListener('securitypolicyviolation',function(e){L.push('csp: '+e.violatedDirective+' '+e.blockedURI)});setTimeout(function(){setInterval(function(){if(!document.body)return;var d=document.getElementById('konsol-diag');if(!d){d=document.createElement('pre');d.id='konsol-diag';d.style.cssText='position:fixed;left:0;right:0;bottom:0;max-height:45vh;overflow:auto;z-index:99999;background:#111;color:#0f0;font:11px monospace;white-space:pre-wrap;margin:0;padding:6px';document.body.appendChild(d)}var T='KONSOL ('+L.length+') '+L.join(' || ');d.textContent=T;document.title=T.slice(0,2000);var S=window.__konsolS||0;if(L.length>S){var n=L.slice(S);window.__konsolS=L.length;try{fetch('/api/konsol-diag',{method:'POST',keepalive:true,headers:{'content-type':'text/plain'},body:location.pathname+' | '+n.join(' || ')})}catch(e){}}},1500)},6000)}}catch(e){}",
          }}
        />
        {/* Preconnect to Supabase — reduces connection latency for API + image CDN */}
        <link rel="preconnect" href="https://oiklttwylndesewauytj.supabase.co" />
        <link rel="dns-prefetch" href="https://oiklttwylndesewauytj.supabase.co" />
        {/* Kartornas rutservrar: OpenFreeMap (baskartan sedan 2026-11-29) och OpenSeaMap */}
        <link rel="dns-prefetch" href="https://tiles.openfreemap.org" />
        <link rel="dns-prefetch" href="https://tiles.openseamap.org" />
        {/* (Preconnect till PostHog borttagen 2026-10-02: den kontaktade PostHog
            innan besökaren gett samtycke, och pekade dessutom på EU-regionen
            medan vi använder US.) */}
        {/* Schema.org Organization — binder svalla.se till varumärket "Svalla"
            i Googles Knowledge Graph. sameAs fylls på när sociala konton
            är skapade (Instagram, LinkedIn, Facebook). */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeForScript({
              '@context': 'https://schema.org',
              '@type': 'Organization',
              '@id': 'https://svalla.se/#organization',
              name: 'Svalla',
              alternateName: 'Svalla.se',
              url: 'https://svalla.se',
              logo: 'https://svalla.se/icon-512.png',
              description: 'Skärgården börjar här. Öar, restauranger, hamnar, båttider och ruttplanering längs hela kusten, från Bohuslän till Höga kusten.',
              foundingDate: '2025',
              areaServed: { '@type': 'Country', name: 'Sweden' },
              inLanguage: 'sv-SE',
              sameAs: [
                'https://www.instagram.com/svalla.app/',
                // Fyll på när fler konton skapas:
                // 'https://www.linkedin.com/company/svalla/',
                // 'https://www.facebook.com/svalla.se/',
                // 'https://www.tiktok.com/@svalla.app',
              ],
            }),
          }}
        />
        {/* WebSite-schema med SearchAction → Sitelinks Search Box i Google */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeForScript({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              '@id': 'https://svalla.se/#website',
              url: 'https://svalla.se',
              name: 'Svalla',
              description: 'Skärgården börjar här',
              publisher: { '@id': 'https://svalla.se/#organization' },
              potentialAction: {
                '@type': 'SearchAction',
                target: {
                  '@type': 'EntryPoint',
                  urlTemplate: 'https://svalla.se/sok?q={search_term_string}',
                },
                'query-input': 'required name=search_term_string',
              },
              inLanguage: 'sv-SE',
            }),
          }}
        />
      </head>
      <body>
        <PostHogProvider>
          <ThemeProvider>
            <PostHogPageView />
            <main id="innehall" style={{ minHeight: '100dvh' }}>
              <Sidtopp />
              {children}
            </main>
            <Suspense fallback={null}><Nav /></Suspense>
            <Suspense fallback={null}><InstallPrompt /></Suspense>
            <Suspense fallback={null}><PushPrompt /></Suspense>
            <ServiceWorkerRegister />
            <ToastContainer />
            <OfflineToast />
            <CookieConsent />
            <FeedbackWidget />
            <ForstaBesok />
            <GuideKontroll />
            <AppLankLyssnare />
            <SpeedInsightsSamtycke />
          </ThemeProvider>
        </PostHogProvider>
      </body>
    </html>
  )
}
