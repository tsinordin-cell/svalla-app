import path from 'node:path'
import type { NextConfig } from 'next'
import { PHASE_PRODUCTION_BUILD } from 'next/constants'
import {
  anpassaCache,
  cliGarAttKora,
  delNamn,
  kallkartDevtool,
  kallkartLage,
  kallkartRad,
  kartorForDel,
  kartorUtanforFunktionerna,
  sentryPluginInstallningar,
  stadRad,
  taBortKartor,
  utanNyckel,
} from './src/lib/sentryKallkartor'

const isDev = process.env.NODE_ENV === 'development'

// Källkartor till Sentry. Avslaget tills nyckeln finns, se src/lib/sentryKallkartor.ts.
const kallkartor = kallkartLage(process.env)

// I dev behövs unsafe-eval för Next.js HMR/fast refresh.
// I produktion tas det bort för att stärka XSS-skyddet.
const scriptSrc = isDev
  ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://us-assets.i.posthog.com"
  : "script-src 'self' 'unsafe-inline' https://us-assets.i.posthog.com"

const securityHeaders = [
  {
    // Tillåter Google att visa stora bilder i Discover och Image Search
    // Kritiskt för en naturbaserad sajt med rika Google Photos
    key: 'X-Robots-Tag',
    value: 'max-image-preview:large',
  },
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'on',
  },
  {
    key: 'X-Frame-Options',
    value: 'SAMEORIGIN',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'origin-when-cross-origin',
  },
  {
    // Geo behövs för spara-tur (eget GPS-tracking). Övrigt blockerat.
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(self), geolocation=(self), payment=(self), usb=(), magnetometer=(), gyroscope=(), accelerometer=(), interest-cohort=()',
  },
  {
    // HSTS: tvinga HTTPS i 2 år, inkludera subdomäner
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    // Cross-origin policies: lägre attack-yta för Spectre-liknande sidokanaler
    // och för spam-iframes. SAMEORIGIN på X-Frame-Options redan ovan, men
    // CORP/COOP är strängare i moderna browsers.
    key: 'Cross-Origin-Opener-Policy',
    value: 'same-origin-allow-popups', // tillåt Stripe redirect-popup
  },
  {
    key: 'Cross-Origin-Resource-Policy',
    value: 'same-origin',
  },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      scriptSrc,
      // unsafe-inline på style krävs av Tailwind/Next runtime — kan ej tas bort utan stor refactor.
      "style-src 'self' 'unsafe-inline'",
      // img-src: tillåt egna bilder, data:URI (avatars, ikoner), Supabase Storage (publika buckets) och Unsplash.
      // Tidigare 'https:' tillät vilken HTTPS-bild som helst — exfiltrationskanal för session-cookies via <img onerror>.
      //
      // thumb.wikimedia.org tillagd 2026-09-02: commons.wikimedia.org/wiki/Special:FilePath
      // är en OMDIRIGERING, och CSP prövas mot den slutliga adressen — inte den vi skrev.
      // Special:FilePath med ?width= landar på thumb.wikimedia.org, vilket blockerades.
      // Följden var att "Redaktionens val"-kortet på /guider (GuiderClient.tsx:230) saknade
      // bild för varje besökare. Lägger man till en ny wikimedia-URL: kontrollera var den
      // faktiskt hamnar, inte var den pekar.
      // live.staticflickr.com tillagd 2026-11-28: ösidornas foton med fri licens från Flickr (CC BY, CC BY-SA, CC0, PDM).
      "img-src 'self' data: blob: https://*.supabase.co https://images.unsplash.com https://upload.wikimedia.org https://commons.wikimedia.org https://thumb.wikimedia.org https://live.staticflickr.com https://tile.openstreetmap.org https://*.tile.openstreetmap.org https://*.basemaps.cartocdn.com https://tiles.openseamap.org",
      "font-src 'self' data:",
      "media-src 'self' blob: https://*.supabase.co",
      "worker-src 'self' blob:", // service worker + Capacitor
      "manifest-src 'self'",
      "object-src 'none'", // blockera <object>/<embed>/<applet>
      "base-uri 'self'",   // hindra base-tag-injektion som omdirigerar relativa URL:er
      "form-action 'self' https://checkout.stripe.com https://billing.stripe.com",
      // Stripe-domäner tillagda för checkout/portal.
      // Sentry: o4511271467483136.ingest.de.sentry.io är projektets riktiga
      // mottagare (EU-regionen, läst ur Sentrys DSN-lista 2026-11-22). Tidigare
      // stod en platshållare här (o4508000000000000.ingest.sentry.io).
      // Sentry i webbläsaren skickar via vår egen /api/sentry-tunnel ('self') sedan
      // PR 674, så Sentry-värden här är bara en reserv om tunneln skulle tas bort.
      // wss://*.supabase.co KRÄVS separat — Safari/WebKit mappar INTE https:// → wss://
      // (Chrome gör det, därav att desktop fungerar men iOS kraschar med SecurityError).
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.anthropic.com https://o4511271467483136.ingest.de.sentry.io https://api.stripe.com https://nominatim.openstreetmap.org https://tiles.openfreemap.org https://tile.openstreetmap.org https://tiles.openseamap.org https://us.i.posthog.com https://us-assets.i.posthog.com https://api.elevenlabs.io wss://api.elevenlabs.io https://livekit.rtc.elevenlabs.io wss://livekit.rtc.elevenlabs.io",
      "frame-src 'self' https://js.stripe.com https://hooks.stripe.com",
      "frame-ancestors 'self'",
      "upgrade-insecure-requests",
      // Inbäddade händelsekoder (onclick=, onerror=, onload= …) får aldrig köras
      // (2026-11-22). Det är den vanligaste vägen för XSS via inskjuten HTML,
      // t.ex. <img src=x onerror=…>. Sajten använder inga sådana: uppmätt 0 på
      // live-/oar, och de enda i källkoden (7 FAQ-knappar i LandingPageClient)
      // är omskrivna till addEventListener. 'unsafe-inline' i script-src kan
      // inte tas bort utan nonce, och nonce kräver att varje sida renderas
      // dynamiskt (Next.js-dokumentationen) — det skulle stänga av cachen på
      // ca 158 av 202 sidor. Därför den här mellanvägen.
      "script-src-attr 'none'",
      // CSP-brott loggas i Vercel-loggarna via /api/csp-rapport, så att de
      // syns i stället för att gissas. report-to läses av Chrome/Safari,
      // report-uri av Firefox.
      'report-uri /api/csp-rapport',
      'report-to csp',
    ].join('; '),
  },
  {
    // Rapportmottagare för 'report-to csp' ovan (Reporting API).
    key: 'Reporting-Endpoints',
    value: 'csp="/api/csp-rapport"',
  },
]

const nextConfig: NextConfig = {
  // ESLint körs separat (npm run lint) — blockera inte CI-builds på warnings.
  // TypeScript-kontroll körs fortfarande (tsc --noEmit passerar rent).
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Krävs av PostHog reverse proxy — annars omdirigerar Next /ingest/ → /ingest
  // och tappar query-strängar.
  skipTrailingSlashRedirect: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    /**
     * 31 dagar. Utan denna gäller källans Cache-Control — och våra 576
     * platsbilder i Supabase storage serveras med `no-cache` (fel metadata
     * vid uppladdningen, går inte att rätta via SQL — verifierat 2026-08-10).
     * Effekten var att Vercel slängde varje optimerad variant efter en timme
     * och omhämtade 368 kB-original från Supabase, om och om igen: 8,25 GB
     * cached egress/mån och kvotvarning med strypning 8 sep 2026.
     *
     * Optimerad variant: 15 kB för samma bild — 24× mindre. Bilderna är
     * statiska kopior av Google Places-foton och ändras aldrig, så 31 dagar
     * är konservativt. Byts en bild får den ny URL och ny cachepost.
     */
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      // Fritt licensierade platsbilder från Wikimedia Commons (2026-11-28),
      // med fotograf och licens i place_photos.credit.
      {
        protocol: 'https',
        hostname: 'upload.wikimedia.org',
        pathname: '/wikipedia/commons/**',
      },
      // Commons-miniatyrer på startsidan och i menyn går via bildoptimeringen sedan 2026-11-29,
      // så att Wikimedia inte ser besökaren före kakvalet (kort f53e5aa0). De flesta
      // miniatyrerna i obilder.generated.ts och MegaMeny ligger på thumb.wikimedia.org.
      {
        protocol: 'https',
        hostname: 'thumb.wikimedia.org',
        pathname: '/wikipedia/commons/thumb/**',
      },
      // Ösidornas museibilder med fri licens (Kringla, RAÄ, DigitaltMuseum, Sörmlands och Norrbottens museum), 2026-11-28.
      // Originalen är stora, så de visas via Next bildoptimering i stället för direkt.
      { protocol: 'https', hostname: 'pub.raa.se' },
      { protocol: 'https', hostname: 'ems.dimu.org' },
      { protocol: 'https', hostname: 'sokisamlingar.sormlandsmuseum.se' },
      { protocol: 'https', hostname: 'samlingar.norrbottensmuseum.se' },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        // OG-bildrutterna hamnade i Googles index ("Indexed, though blocked
        // by robots.txt"). De är bilder för delning, inte sidor någon ska
        // hitta via sök. robots.txt räcker inte — den stoppar crawl, inte
        // indexering — så de svarar med noindex och är samtidigt crawlbara
        // (Allow: /api/og/ i robots.ts) så headern faktiskt läses.
        source: '/api/og/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      },
      {
        // Loggan och ikonerna i teamets mejlsignaturer. Skickade mejl
        // pekar på adresserna för alltid: byt aldrig namn på filerna, ta aldrig
        // bort dem. securityHeaders sätter Cross-Origin-Resource-Policy
        // 'same-origin', och då vägrar en webbläsare visa bilden inne i ett
        // webbmejl (mail.google.com, outlook.com). Senare regel vinner.
        source: '/mejl/:path*',
        headers: [{ key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' }],
      },
    ]
  },
  // Reverse proxy för PostHog — kringgår AdBlock (30-40% av trafiken
  // blockerar `posthog.com`-domänen). Browsers ser bara svalla.se/ingest,
  // Next.js förmedlar till PostHog server-side. Identiska events, mer data.
  // Se: https://posthog.com/docs/advanced/proxy/nextjs
  async rewrites() {
    return [
      // Statiska JS-tillgångar (posthog-js bundle, recordings, etc.)
      { source: '/ingest/static/:path*', destination: 'https://us-assets.i.posthog.com/static/:path*' },
      // Feature flag-decisioner — egen rewrite för att de skickas separat
      { source: '/ingest/decide',         destination: 'https://us.i.posthog.com/decide' },
      // Allt annat (events, identifies, recordings) → main PostHog ingest
      { source: '/ingest/:path*',         destination: 'https://us.i.posthog.com/:path*' },
    ]
  },
  async redirects() {
    // ASCII-safe slugs — gamla ö-slugs gav 404 på Vercel edge pga URL-encoding.
    // 301 bevarar SEO-juice för inbound links till originalslugsen.
    return [
      {
        source: '/blogg/kajak-stockholms-skargard-nyb%C3%B6rjare',
        destination: '/blogg/kajak-stockholms-skargard-nyborjare',
        permanent: true,
      },
      {
        source: '/blogg/kajak-stockholms-skargard-nybörjare',
        destination: '/blogg/kajak-stockholms-skargard-nyborjare',
        permanent: true,
      },
      {
        source: '/blogg/segling-nyb%C3%B6rjare-guide',
        destination: '/blogg/segling-nyborjare-guide',
        permanent: true,
      },
      {
        source: '/blogg/segling-nybörjare-guide',
        destination: '/blogg/segling-nyborjare-guide',
        permanent: true,
      },
      // /o (index, utan slug) → /oar är canonical. /o/[slug]-detaljsidor påverkas EJ
      // eftersom Next-redirects matchar exakt utan path-fortsättning.
      {
        source: '/o',
        destination: '/oar',
        permanent: true,
      },
      // Platser som är dolda (stängda eller finns inte, se supabase/datafix) men som Google fortfarande
      // visar i sökresultaten. Besökaren hamnar på närmaste relevanta sida i stället för en 404 (Max 2026-12-03).
      { source: '/upptack/pizzeria-ljustero', destination: '/o/ljustero/restauranger', permanent: true },
      { source: '/upptack/getfoten-sjokrog', destination: '/krogar-och-mat', permanent: true },
      { source: '/upptack/marstrands-kallbadhus', destination: '/o/marstrand/bad', permanent: true },
      // /evenemang → /skargardsdatum (revision 2026-10-02). Gick tidigare till
      // /event, som är gömd och svarar 404 (PR #409) — gamla länkar och
      // sökträffar hamnade då på en 404. Skärgårdens datum är samma ersättning
      // som menylänkarna. Tillfällig (307) så att /evenemang kan återanvändas
      // om evenemangssidan kommer tillbaka.
      {
        source: '/evenemang',
        destination: '/skargardsdatum',
        permanent: false,
      },
      // /o/bjorko → /o/birka (2026-10-21). Björkö (Birka) och Birka var två
      // ösidor om samma ö i Mälaren; posterna är ihopslagna under /o/birka.
      // Permanent (308) så att sökmotorer flyttar över sidan.
      {
        source: '/o/bjorko',
        destination: '/o/birka',
        permanent: true,
      },
      {
        source: '/o/bjorko/:path*',
        destination: '/o/birka/:path*',
        permanent: true,
      },
      // /flode → /feed (2026-10-21). Fliken heter "Flöde" i menyn men sidan
      // ligger på /feed; den som skriver in det svenska namnet fick 404.
      // Tillfällig (307) tills det är bestämt om /feed ska byta namn.
      {
        source: '/flode',
        destination: '/feed',
        permanent: false,
      },
      {
        source: '/evenemang/:path*',
        destination: '/skargardsdatum',
        permanent: false,
      },
      { source: '/blogg/midsommar-skargarden-2026', destination: '/guider/midsommar-skargarden', permanent: true },
      // Klubbar (2026-09-29): funktionen bygger på tabeller som aldrig skapats. Sökintentionen
      // "segelsällskap/segelklubb" landar redan på guiden — dit skickas besökaren tills vidare.
      { source: '/klubbar', destination: '/guider/seglingsklubbar-guide', permanent: false },
      { source: '/klubb/:slug', destination: '/guider/seglingsklubbar-guide', permanent: false },
      // Check-in (2026-09-29): tabellen check_ins finns inte; middleware skulle annars skicka utloggade till inloggning för en 404.
      { source: '/check-in', destination: '/profil', permanent: false },
      // Gamla /boende?typ=…-adresser, flyttade hit från src/app/boende/page.tsx
      // (revision 2026-10-02). searchParams i sidan gjorde hela /boende dynamisk
      // (MISS båda varven, uppmätt 2026-10-02: 0,60/0,58 s). Här matchas
      // query-strängen före cachen och sidan kan vara statisk. Samma status som
      // förut (307). Skillnad: Vercel skickar med query-strängen till målet
      // (/boende/bb?typ=bnb), se /vaxholm?typ=test → /o/vaxholm?typ=test
      // (uppmätt 2026-10-02). Målsidorna läser inte typ och har canonical utan query.
      { source: '/boende', has: [{ type: 'query', key: 'typ', value: 'stugor' }], destination: '/boende/stugor-stugbyar', permanent: false },
      { source: '/boende', has: [{ type: 'query', key: 'typ', value: 'hotell' }], destination: '/boende/hotell-vandrarhem', permanent: false },
      { source: '/boende', has: [{ type: 'query', key: 'typ', value: 'camping' }], destination: '/boende/camping-talt', permanent: false },
      { source: '/boende', has: [{ type: 'query', key: 'typ', value: 'bnb' }], destination: '/boende/bb', permanent: false },
      { source: '/boende', has: [{ type: 'query', key: 'typ', value: 'bb' }], destination: '/boende/bb', permanent: false },
      // Årslösa adresser för säsongsguider (Search Console 2026-09-23: 38 848 + 27 091 visningar/3 mån).
      // Med årtal i adressen börjar sidan om från noll varje år. Innehåll och datum uppdateras årligen,
      // adressen ligger fast.
      { source: '/guider/kraftskiva-skargarden-2026', destination: '/guider/kraftskiva-skargarden', permanent: true },
      { source: '/guider/hummerpremiar-bohuslan-2026', destination: '/guider/hummerpremiar-bohuslan', permanent: true },
      // Resterande 29 säsongsguider flyttade till årslösa adresser 2026-09-28 (Toms beslut).
      // Search Console 90 dagar till 2026-09-26: de 29 hade tillsammans ca 95 klick, varav
      // host-stockholms-skargard-2026 46. Årtalet står kvar i titel och rubrik och uppdateras årligen.
      { source: '/guider/grebbestad-kraftskiva-2026', destination: '/guider/grebbestad-kraftskiva', permanent: true },
      { source: '/guider/host-bohuslan-2026', destination: '/guider/host-bohuslan', permanent: true },
      { source: '/guider/host-gotland-2026', destination: '/guider/host-gotland', permanent: true },
      { source: '/guider/host-hoga-kusten-2026', destination: '/guider/host-hoga-kusten', permanent: true },
      { source: '/guider/host-oland-2026', destination: '/guider/host-oland', permanent: true },
      { source: '/guider/host-stockholms-skargard-2026', destination: '/guider/host-stockholms-skargard', permanent: true },
      { source: '/guider/hostlov-vid-havet-2026', destination: '/guider/hostlov-vid-havet', permanent: true },
      // 2026-09-29: /guider/havsbastu-guide var en tom platshållare medan samma ämne
      // har en skriven artikel på /blogg/havsbastu-guide. Tillfällig (307) så att
      // guiden kan skrivas senare utan att Google cachat en permanent flytt.
      { source: '/guider/havsbastu-guide', destination: '/blogg/havsbastu-guide', permanent: false },
      { source: '/guider/jul-skargarden-2026', destination: '/guider/jul-skargarden', permanent: true },
      { source: '/guider/juli-bohuslan-2026', destination: '/guider/juli-bohuslan', permanent: true },
      { source: '/guider/juli-gotland-2026', destination: '/guider/juli-gotland', permanent: true },
      { source: '/guider/juli-skargarden-2026-aktiviteter', destination: '/guider/juli-skargarden-aktiviteter', permanent: true },
      { source: '/guider/juli-skargarden-2026-mat', destination: '/guider/juli-skargarden-mat', permanent: true },
      { source: '/guider/juli-skargarden-2026-oar', destination: '/guider/juli-skargarden-oar', permanent: true },
      { source: '/guider/juni-skargarden-2026', destination: '/guider/juni-skargarden', permanent: true },
      { source: '/guider/kraftskiva-bohuslan-2026', destination: '/guider/kraftskiva-bohuslan', permanent: true },
      { source: '/guider/kraftskiva-gotland-2026', destination: '/guider/kraftskiva-gotland', permanent: true },
      { source: '/guider/kraftskiva-oland-2026', destination: '/guider/kraftskiva-oland', permanent: true },
      { source: '/guider/midsommar-skargarden-2026', destination: '/guider/midsommar-skargarden', permanent: true },
      { source: '/guider/nyar-skargarden-2026', destination: '/guider/nyar-skargarden', permanent: true },
      { source: '/guider/pask-skargarden-2027', destination: '/guider/pask-skargarden', permanent: true },
      { source: '/guider/sensommar-bohuslan-2026', destination: '/guider/sensommar-bohuslan', permanent: true },
      { source: '/guider/sensommar-skargarden-2026', destination: '/guider/sensommar-skargarden', permanent: true },
      { source: '/guider/september-skargarden-2026', destination: '/guider/september-skargarden', permanent: true },
      { source: '/guider/surstrommingspremiar-2026', destination: '/guider/surstrommingspremiar', permanent: true },
      { source: '/guider/valborg-skargarden-2027', destination: '/guider/valborg-skargarden', permanent: true },
      { source: '/guider/var-stockholms-skargard-2027', destination: '/guider/var-stockholms-skargard', permanent: true },
      { source: '/guider/vinter-bohuslan-2026', destination: '/guider/vinter-bohuslan', permanent: true },
      { source: '/guider/vinter-gotland-2026', destination: '/guider/vinter-gotland', permanent: true },
      { source: '/guider/vinter-oland-2026', destination: '/guider/vinter-oland', permanent: true },
      // Dubbletter: /ta-dig-till/[ö] och /o/[ö]/komma-dit svarade på samma fråga ("hur tar man sig till …")
      // för alla 103 öar och konkurrerade i Google (Search Console 3 mån till 2026-09-23: 42 000 resp.
      // 60 000 visningar, båda runt plats 10). Allt samlas på komma-dit, som har mer och rättare innehåll.
      { source: '/ta-dig-till/:slug', destination: '/o/:slug/komma-dit', permanent: true },
      // Dubbletter: /goteborg (fyra kategorikort) och /goteborg-skargard (regionsidan i menyn) var båda
      // indexerade med titeln "Göteborgs skärgård" (UX-genomgången 2026-12-01). Regionsidan behålls och
      // länkar nu till kategorisidorna. Bara exakt /goteborg: /goteborg/krogar med flera ligger kvar.
      { source: '/goteborg', destination: '/goteborg-skargard', permanent: true },
      // Kanholmen borttagen 2026-09-28 (Toms beslut): ingen tillåten källa beskriver ön. Närmaste belagda ösida är Djurö.
      { source: '/o/kanholmen', destination: '/o/djuro', permanent: true },
      // Fem öar hade en slug som inte följde namnet (adelsjo, smaadalaro, ormsko,
      // graskar, visingo). 2026-10-09 lades omdirigeringar från rätt stavning till
      // den felstavade. 2026-11-22 (beslut 4, Toms ja) byttes sluggarna till rätt
      // stavning, och omdirigeringarna vänds: de gamla adresserna, som är indexerade
      // och kan finnas i sparade länkar och notiser, går permanent till de nya.
      // Sparade och besökta öar i databasen med gammal slug läses via GAMLA_SLUGS.
      { source: '/o/adelsjo', destination: '/o/adelso', permanent: true },       // Adelsö
      { source: '/o/adelsjo/:path*', destination: '/o/adelso/:path*', permanent: true },
      { source: '/o/smaadalaro', destination: '/o/smadalaro', permanent: true }, // Smådalarö
      { source: '/o/smaadalaro/:path*', destination: '/o/smadalaro/:path*', permanent: true },
      { source: '/o/ormsko', destination: '/o/ormskar', permanent: true },       // Ormskär
      { source: '/o/ormsko/:path*', destination: '/o/ormskar/:path*', permanent: true },
      { source: '/o/graskar', destination: '/o/grasko', permanent: true },       // Gräskö
      { source: '/o/graskar/:path*', destination: '/o/grasko/:path*', permanent: true },
      { source: '/o/visingo', destination: '/o/visingso', permanent: true },     // Visingsö
      { source: '/o/visingo/:path*', destination: '/o/visingso/:path*', permanent: true },
      { source: '/o/kanholmen/:path*', destination: '/o/djuro', permanent: true },
      { source: '/blogg/packlista-skargarden', destination: '/guider/packlista-skargarden', permanent: true },
      { source: '/blogg/allemansratten-pa-sjon', destination: '/guider/allemansratten-pa-sjon', permanent: true },
      { source: '/blogg/waxholmsbolaget-guide', destination: '/guider/waxholmsbolaget-guide', permanent: true },
      { source: '/blogg/skargard-utan-bat', destination: '/guider/skargard-utan-bat', permanent: true },

      // ── 404:or funna i GSC 2026-07-28 ────────────────────────────────────
      // Sidor som aldrig funnits på de adresser Google känner till, men vars
      // innehåll finns någon annanstans. 301 i stället för 404 så att
      // inbound links och gammal indexering landar rätt.

      // Kontaktuppgifterna ligger under /om. Sidfoten länkade till /kontakt
      // på varje sida i sajten och gav 404 för riktiga besökare.
      { source: '/kontakt', destination: '/om#kontakt', permanent: true },
      // "Kom igång gratis →" på 25 sidor (hyra-bat, segelkurs, teambuilding,
      // guider) pekade på /registrera som aldrig funnits (länkkontroll 3/9).
      // 301 här täcker de 7 filerna med länken, inbound och index.
      { source: '/registrera', destination: '/kom-igang', permanent: true },
      // Vandringsleder med ö i slugen gav 404 på Vercel edge (samma orsak som
      // nybörjare-redirectsen ovan). Slugsen är ASCII-tvättade sedan 2026-09-13.
      { source: '/aktivitet/vandring/moll%C3%B6sund', destination: '/aktivitet/vandring/mollosund', permanent: true },
      { source: '/aktivitet/vandring/mollösund', destination: '/aktivitet/vandring/mollosund', permanent: true },
      { source: '/aktivitet/vandring/asper%C3%B6', destination: '/aktivitet/vandring/aspero', permanent: true },
      { source: '/aktivitet/vandring/asperö', destination: '/aktivitet/vandring/aspero', permanent: true },
      { source: '/aktivitet/vandring/orust-moll%C3%B6sund-goteborg', destination: '/aktivitet/vandring/orust-mollosund-goteborg', permanent: true },
      { source: '/aktivitet/vandring/orust-mollösund-goteborg', destination: '/aktivitet/vandring/orust-mollosund-goteborg', permanent: true },
      { source: '/aktivitet/vandring/tjol%C3%B6holm', destination: '/aktivitet/vandring/tjoloholm', permanent: true },
      { source: '/aktivitet/vandring/tjolöholm', destination: '/aktivitet/vandring/tjoloholm', permanent: true },
      { source: '/aktivitet/vandring/hano-blekinge', destination: '/aktivitet/vandring/hano', permanent: true },
      // 2026-09-14: "Hålludden naturreservat" fanns inte — vandringen ersatt av Bråvikenbranten (Länsstyrelsen Östergötland). Gamla URL:en låg i sitemapen.
      { source: '/aktivitet/vandring/halluden-sormland', destination: '/aktivitet/vandring/bravikenbranten', permanent: true },

      // Cookie-bannern och /kom-igang länkade till /integritet. Sidan heter
      // /integritetspolicy — dvs en 404 mitt i samtyckesflödet.
      { source: '/integritet', destination: '/integritetspolicy', permanent: true },

      // Möja: ö-sidor ligger under /o/<slug>.
      { source: '/moja', destination: '/o/moja', permanent: true },
      // LÄNKKONTROLL 2026-09-03: /stockholms-skargard länkar fem öar med korta
      // slugs, men bara Möja hade en redirect — de andra fyra gav 404.
      { source: '/vaxholm',  destination: '/o/vaxholm',  permanent: true },
      { source: '/grinda',   destination: '/o/grinda',   permanent: true },
      { source: '/sandhamn', destination: '/o/sandhamn', permanent: true },
      { source: '/uto',      destination: '/o/uto',      permanent: true },
      // LÄNKKONTROLL 2026-09-03: /thorkel fanns aldrig som route men länkades
      // från 116 sidor (10 filer). AI-guiden bor på /guide.
      { source: '/thorkel', destination: '/guide', permanent: true },

      // Regionen heter /hoga-kusten med bindestreck.
      { source: '/hogakusten', destination: '/hoga-kusten', permanent: true },
      { source: '/hogakusten/:path*', destination: '/hoga-kusten/:path*', permanent: true },

      // Forumkategorin döptes om nybörjare → nyborjare (f54ae24) av samma
      // ASCII-skäl som krogö → krogar. Trådlänkar med ö finns kvar utifrån.
      { source: '/forum/nybörjare/:path*', destination: '/forum/nyborjare/:path*', permanent: true },
      { source: '/forum/nyb%C3%B6rjare/:path*', destination: '/forum/nyborjare/:path*', permanent: true },
      { source: '/forum/nybörjare', destination: '/forum/nyborjare', permanent: true },
    ]
  },
}

/**
 * Skapar insticksprogrammet för en del av bygget, eller ger null om det inte går. Då byggs
 * den delen utan källkartor och bygget fortsätter.
 */
function skapaInsticksprogram(
  lage: Extract<typeof kallkartor, { pa: true }>,
  del: { isServer: boolean; nextRuntime?: string; dir: string; distDir?: string },
  nyckel: string,
) {
  try {
    // Läses in först här, så att varken next dev eller ett bygge utan nyckel laddar det.
    // sentry-cli slås upp från insticksprogrammets egen plats, som det själv gör.
    const karnan = require.resolve('@sentry/bundler-plugin-core')
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const cli = require(require.resolve('@sentry/cli', { paths: [karnan] })) as { getPath(): string }
    if (!cliGarAttKora(cli.getPath())) throw new Error('sentry-cli finns inte eller går inte att köra.')
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { sentryWebpackPlugin } = require('@sentry/webpack-plugin') as typeof import('@sentry/webpack-plugin')
    return sentryWebpackPlugin(sentryPluginInstallningar(lage, del, nyckel))
  } catch (fel) {
    const text = fel instanceof Error ? fel.message : String(fel)
    console.warn(
      `[källkartor] VARNING: ${delNamn(del)} byggs utan källkartor, insticksprogrammet gick inte att starta. ` +
        utanNyckel(text, nyckel),
    )
    return null
  }
}

/**
 * Bygget med källkartor till Sentry. Används bara när kallkartLage säger PÅ.
 * Skälen till att det inte är withSentryConfig står i src/lib/sentryKallkartor.ts.
 * nextConfig ovan har ingen egen webpack-funktion och ingen egen krok efter
 * kompileringen. Får den det ska de anropas härifrån, och anpassaCache i
 * src/lib/sentryKallkartor.ts ska läsas om: den räknar med att server och
 * middleware byggs som om ingen webpack-funktion fanns. Testet
 * src/lib/nextConfigKallkartor.test.ts blir rött om nextConfig får en.
 */
function medKallkartor(
  grund: NextConfig,
  lage: Extract<typeof kallkartor, { pa: true }>,
  nyckel: string,
): NextConfig {
  return {
    ...grund,
    // En egen webpack-funktion stänger annars av Nexts arbetsprocesser för
    // kompileringen (next/dist/build/index.js, useBuildWorker). De behövs för
    // minnet: byggmaskinen har 8 GB.
    experimental: { ...grund.experimental, webpackBuildWorker: true },
    // Serverns kartor laddas upp men ska inte in i serverfunktionerna.
    outputFileTracingExcludes: {
      ...grund.outputFileTracingExcludes,
      '*': [...(grund.outputFileTracingExcludes?.['*'] ?? []), ...kartorUtanforFunktionerna(grund.distDir)],
    },
    compiler: {
      ...grund.compiler,
      // Körs i huvudprocessen när alla tre delarna är kompilerade. Här tas de kartor bort
      // som insticksprogrammet inte hann med, och antalet skrivs i byggloggen.
      async runAfterProductionCompile({ projectDir, distDir }) {
        console.log(stadRad(taBortKartor(path.join(path.resolve(projectDir, distDir), 'static'))))
      },
    },
    webpack(config, { dev, isServer, nextRuntime, dir }) {
      if (dev) return config
      // Kartor skapas bara om det också finns något som tar hand om dem.
      const insticksprogram = kartorForDel(lage, isServer)
        ? skapaInsticksprogram(lage, { isServer, nextRuntime, dir, distDir: grund.distDir }, nyckel)
        : null
      // Först nu är det känt om delen byggs med kartor. Cachen ska märkas efter det som
      // verkligen byggs, annars sparas ett bygge utan kartor som om det hade dem.
      anpassaCache(config.cache, !!insticksprogram)
      if (!insticksprogram) return config
      if (!config.devtool) config.devtool = kallkartDevtool(isServer)
      config.plugins = [...(config.plugins ?? []), insticksprogram]
      return config
    },
  }
}

export default function svallaConfig(phase: string): NextConfig {
  // En rad per bygge om läget, så att det går att läsa i Vercels bygglogg om
  // variablerna har kommit på plats. Next läser den här filen i flera
  // processer under ett bygge, därför flaggan: raden skrivs en gång.
  if (phase === PHASE_PRODUCTION_BUILD && !process.env.SVALLA_KALLKARTRAD_SKRIVEN) {
    process.env.SVALLA_KALLKARTRAD_SKRIVEN = '1'
    console.log(kallkartRad(kallkartor))
  }
  if (!kallkartor.pa) return nextConfig
  return medKallkartor(nextConfig, kallkartor, (process.env.SENTRY_AUTH_TOKEN ?? '').trim())
}
