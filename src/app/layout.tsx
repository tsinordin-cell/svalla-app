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
import Statusrad from '@/components/Statusrad'
import InstallPrompt from '@/components/InstallPrompt'
import PushPrompt from '@/components/PushPrompt'
import SidSparare from '@/components/SidSparare'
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
import { LAGRINGSSKYDD } from '@/lib/lagring'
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
  // Next 15 skriver bara mobile-web-app-capable för appleWebApp.capable. Äldre iOS läser den
  // gamla apple-taggen för att öppna hemskärmsikonen som app, så den skrivs ut här också.
  other: {
    'apple-mobile-web-app-capable': 'yes',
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
        {/* Lagringsskyddet ska stå först bland våra skript. Blockerar webbläsaren
            webbplatsdata kastar localStorage och sessionStorage när man rör
            dem, och då visade varje sida "Något gick fel" (mätt 2026-12-30).
            Skriptet byter i så fall lagringen mot en som bara lever i minnet,
            innan någon annan kod hinner röra den. Se lib/lagring.ts. */}
        <script dangerouslySetInnerHTML={{ __html: LAGRINGSSKYDD }} />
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
                'https://www.instagram.com/svalla.se/',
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
            <Statusrad />
            <Suspense fallback={null}><Nav /></Suspense>
            <Suspense fallback={null}><InstallPrompt /></Suspense>
            <Suspense fallback={null}><PushPrompt /></Suspense>
            <Suspense fallback={null}><SidSparare /></Suspense>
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
