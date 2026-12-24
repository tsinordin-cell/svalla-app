/**
 * Källkartor till Sentry vid produktionsbygget (kort 8c8b1227).
 *
 * Utan källkartor visar Sentry den ihoppressade koden ("has no debug ID, and
 * the project has no debug ID uploads"), och då går felen inte att läsa. Med
 * källkartor märker bygget varje kodfil med ett id och laddar upp filens karta
 * till Sentry. Kartorna för webbläsardelen tas bort igen efter uppladdningen,
 * så att de inte följer med ut på sajten.
 *
 * AVSLAGET tills allt nedan stämmer. Då rör bygget inte webpack alls och är
 * exakt som förut (se next.config.ts):
 *   SENTRY_AUTH_TOKEN   nyckeln. Läggs in i Vercel, aldrig i koden.
 *   SENTRY_PROJECT      projektets namn i Sentry.
 *   VERCEL_ENV          ska vara production.
 * SENTRY_ORG är frivillig: en organisationsnyckel (börjar på sntrys_) bär
 * redan organisationen och regionen.
 *
 * Bara produktion. Förhandsbyggen laddar inte upp, även om variablerna skulle
 * vara ikryssade för alla miljöer i Vercel: de ska gå lika fort som förut. Vill
 * man ha läsbara fel även från förhandsvisningar: ta bort raden om VERCEL_ENV i
 * kallkartLage.
 *
 * VARFÖR INTE withSentryConfig, som Sentrys guide föreslår?
 * LÄST I KODEN 2026-12-24 (@sentry/nextjs 9.47.2, next 15.5.29):
 *   1. config/webpack.js lägger sentry.client.config.ts först i startfilen för
 *      varje sida (addSentryToClientEntryProperty). Det är just de ca 120 kB
 *      som src/instrumentation-client.ts med flit laddar i efterhand.
 *   2. Den lägger alltid till en webpack-funktion. Då kompilerar Next i
 *      huvudprocessen i stället för i arbetsprocesser (next/dist/build/index.js:
 *      useBuildWorker kräver att config.webpack saknas eller att
 *      experimental.webpackBuildWorker är satt).
 *   3. Den lindar in varje serversida, rutt och middleware, sätter
 *      experimental.clientTraceMetadata och utökar serverExternalPackages.
 * Inget av det behövs för källkartor. Här används bara insticksprogrammet som
 * withSentryConfig själv anropar (@sentry/webpack-plugin), med samma
 * inställningar för uppladdningen som i config/webpackPluginOptions.js.
 *
 * Releaser i Sentry skapas inte härifrån (allt under release är avslaget).
 * Kartorna hittas via filernas id, inte via release. Slår man på releaser ska
 * Sentry.init i webbläsaren också få samma release, annars saknar
 * webbläsarfelen den.
 */
import path from 'node:path'
import type { SentryWebpackPluginOptions } from '@sentry/webpack-plugin'

export type KallkartLage =
  | { pa: true; projekt: string; org: string | undefined; server: boolean }
  | { pa: false; saknas: string[] }

type Miljo = Readonly<Record<string, string | undefined>>

/**
 * Avgör om bygget ska ta fram och ladda upp källkartor. Läser bara om värdena finns.
 *
 * Webbläsardelen är standard. Serverdelen och middleware kräver SENTRY_KALLKARTOR_SERVER=1,
 * för det är serverdelens kartor som kostar minne. MÄTT 2026-12-24, bara kompileringssteget,
 * 4 kärnor, högsta sammanlagda minne för alla node-processer:
 *   utan kartor                4,9 GB  110 s   (med tak 2 GB per process: 4,0 GB, går igenom)
 *   bara webbläsardelen        (med tak 2 GB per process: 3,9 GB, går igenom, 109 s)
 *   webbläsare och server      6,9 GB  137 s   (tak 2 GB: minnet tar slut; tak 4 GB: 6,5 GB, går igenom)
 * Vercels byggmaskin har 8 GB. Slå inte på serverdelen utan att läsa bygget efteråt.
 */
export function kallkartLage(env: Miljo): KallkartLage {
  const saknas: string[] = []
  if (!env.SENTRY_AUTH_TOKEN?.trim()) saknas.push('SENTRY_AUTH_TOKEN')
  const projekt = env.SENTRY_PROJECT?.trim()
  if (!projekt) saknas.push('SENTRY_PROJECT')
  if (env.VERCEL_ENV !== 'production') saknas.push('VERCEL_ENV=production')
  if (!projekt || saknas.length > 0) return { pa: false, saknas }
  return { pa: true, projekt, org: env.SENTRY_ORG?.trim() || undefined, server: env.SENTRY_KALLKARTOR_SERVER?.trim() === '1' }
}

/** Raden som skrivs en gång i byggloggen. Bara namn på variabler, aldrig värden. */
export function kallkartRad(lage: KallkartLage): string {
  if (lage.pa) {
    const delar = lage.server ? 'webbläsardelen, serverdelen och middleware' : 'bara webbläsardelen'
    return `[källkartor] PÅ (${delar}): kartorna laddas upp till Sentry-projektet ${lage.projekt}.`
  }
  return `[källkartor] av, bygget är som vanligt. Saknas: ${lage.saknas.join(', ')}.`
}

export interface KallkartDel {
  /** Sant för serverdelen och för middleware. */
  isServer: boolean
  /** 'nodejs' eller 'edge' för serverdelarna, annars tomt. */
  nextRuntime?: string
  /** Projektets rotmapp, som Next anger den. */
  dir: string
  /** Byggmappen, om den inte heter .next. */
  distDir?: string
}

/**
 * Samma val som withSentryConfig gör. Serverdelen får en vanlig karta.
 * Webbläsardelen får en karta utan hänvisning i kodfilen, så att webbläsaren
 * inte letar efter kartor som har tagits bort.
 */
/** Ska den här delen av bygget få kartor? Webbläsardelen alltid, serverdelarna bara på begäran. */
export function kartorForDel(lage: Extract<KallkartLage, { pa: true }>, isServer: boolean): boolean {
  return !isServer || lage.server
}

export function kallkartDevtool(isServer: boolean): 'source-map' | 'hidden-source-map' {
  return isServer ? 'source-map' : 'hidden-source-map'
}

/**
 * Serverns kartor ska inte följa med in i serverfunktionerna. Next spårar annars in dem
 * (MÄTT i provbygge 2026-12-24: 4 357 hänvisningar i 371 spårfiler, kartorna 85 MB mot
 * kodens 74 MB). Sentry läser kartorna från uppladdningen, servern behöver dem aldrig.
 * Värdet läggs under nyckeln '*' i outputFileTracingExcludes.
 */
export function kartorUtanforFunktionerna(distDir?: string): string[] {
  return [path.posix.join((distDir ?? '.next').replace(/\\/g, '/'), 'server', '**', '*.map')]
}

/** Tar bort nyckeln ur en text innan den skrivs i byggloggen. */
export function utanNyckel(text: string, nyckel: string): string {
  const utan = nyckel.length > 0 ? text.split(nyckel).join('[nyckeln dold]') : text
  return utan.replace(/sntry[a-z]_[A-Za-z0-9_+/=.-]+/g, '[nyckeln dold]')
}

function delNamn(del: KallkartDel): string {
  if (!del.isServer) return 'webbläsardelen'
  return del.nextRuntime === 'edge' ? 'middleware' : 'serverdelen'
}

/** Sökvägar i kartorna utan webpacks förled, så att Sentry visar src/... */
export function rensaKallvag(kalla: string): string {
  if (kalla.startsWith('webpack://_N_E/')) return kalla.slice('webpack://_N_E/'.length)
  if (kalla.startsWith('webpack://')) return kalla.slice('webpack://'.length)
  return kalla
}

/**
 * Inställningarna till @sentry/webpack-plugin för en av byggets tre delar
 * (serverdelen, middleware, webbläsardelen).
 */
export function sentryPluginInstallningar(
  lage: Extract<KallkartLage, { pa: true }>,
  del: KallkartDel,
  nyckel: string,
): SentryWebpackPluginOptions {
  // glob läser \ som skyddstecken, därför alltid /.
  const rot = del.dir.replace(/\\/g, '/')
  const bygg = path.posix.join(rot, (del.distDir ?? '.next').replace(/\\/g, '/'))
  const namn = delNamn(del)

  const filer = del.isServer
    ? [path.posix.join(bygg, 'server', '**')]
    : [path.posix.join(bygg, 'static', 'chunks', '**')]

  // Reacts, webpacks och polyfillernas egna filer är inte vår kod.
  const hoppaOver = del.isServer
    ? []
    : ['framework-*', 'framework.*', 'polyfills-*', 'webpack-*'].map(f =>
        path.posix.join(bygg, 'static', 'chunks', f),
      )

  return {
    authToken: nyckel,
    org: lage.org,
    project: lage.projekt,
    // Inget utöver själva kartorna skickas till Sentry.
    telemetry: false,
    // Sentry får aldrig stoppa en publicering. Går uppladdningen inte fram
    // (Sentry nere, nyckeln utgången) fortsätter bygget, och felen i Sentry
    // är oläsbara tills nästa bygge lyckas. Raden nedan syns i byggloggen.
    errorHandler(fel: Error) {
      console.warn(
        `[källkartor] VARNING: ${namn} kunde inte laddas upp till Sentry. Bygget fortsätter. ` +
          utanNyckel(fel.message, nyckel).replace(/--header \S+ /g, ''),
      )
    },
    sourcemaps: {
      assets: filer,
      ignore: hoppaOver,
      rewriteSources: rensaKallvag,
      // Bara webbläsardelens kartor tas bort: det är de som annars skulle gå
      // att hämta från sajten. Stilmallarnas kartor också (sex stycken låg kvar
      // i provbygget 2026-12-24). Serverns kartor ligger kvar, för enligt
      // @sentry/nextjs faller Vercels bygge om de tas bort
      // (getsentry/sentry-javascript#13099).
      filesToDeleteAfterUpload: del.isServer
        ? undefined
        : ['*.js.map', '*.mjs.map', '*.cjs.map', '*.css.map'].map(f => path.posix.join(bygg, 'static', '**', f)),
    },
    release: {
      inject: false,
      create: false,
      finalize: false,
      setCommits: false,
      // Utan den här raden registrerar insticksprogrammet en "deploy" på
      // Vercel även när create är false (bundler-plugin-core 3.6.1,
      // normalizeUserOptions). Typen känner bara till ett objekt.
      deploy: false as unknown as undefined,
    },
  }
}
