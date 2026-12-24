/**
 * Källkartor till Sentry vid produktionsbygget (kort 8c8b1227).
 *
 * Utan källkartor visar Sentry den ihoppressade koden ("has no debug ID, and
 * the project has no debug ID uploads"), och då går felen inte att läsa. Med
 * källkartor märker bygget varje kodfil med ett id och laddar upp filens karta
 * till Sentry. Kartorna för webbläsardelen tas bort igen efter uppladdningen,
 * så att de inte följer med ut på sajten. Det görs två gånger: av
 * insticksprogrammet, och en gång till i huvudprocessen (taBortKartor), som
 * också räknar och skriver antalet i byggloggen.
 *
 * AVSLAGET tills allt nedan stämmer. Då rör bygget inte webpack alls och är
 * exakt som förut (se next.config.ts):
 *   SENTRY_AUTH_TOKEN   nyckeln. Läggs in i Vercel, aldrig i koden.
 *   SENTRY_PROJECT      projektets namn i Sentry.
 *   VERCEL_ENV          ska vara production.
 * SENTRY_ORG behövs bara när nyckeln inte är en organisationsnyckel. En
 * organisationsnyckel (börjar på sntrys_) bär organisationen och adressen, och
 * sentry-cli 2.58.5 använder dem framför det som ställts in för hand (läst som
 * text i binären: "Using ... (embedded in token) rather than manually-configured
 * URL"; inte prövat mot Sentry). Saknas organisationen laddar insticksprogrammet inte upp
 * något, därför räknas det som att läget är av.
 *
 * Bara produktion. Förhandsbyggen laddar inte upp, även om variablerna skulle
 * vara ikryssade för alla miljöer i Vercel. Vill man ha läsbara fel även från
 * förhandsvisningar: ta bort raden om VERCEL_ENV i kallkartLage.
 *
 * BYGGCACHEN. MÄTT 2026-12-24: en ny gren ärver produktionens byggcache
 * (Vercels logg: "Restored build cache from previous deployment", och den
 * utpekade publiceringen var produktionens senaste). Next lägger dessutom in i
 * cachens version om next.config har en webpack-funktion. Utan åtgärd kastas
 * därför hela cachen varje gång ett bygge med kartor följs av ett utan, och
 * tvärtom: kompileringen tog 76 till 88 s i stället för 29 s i fyra provbyggen.
 * anpassaCache nedan gör att de delar av bygget som inte får kartor delar cache
 * med byggen där läget är av.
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
 * withSentryConfig själv anropar (@sentry/webpack-plugin). Urvalet av filer
 * är bredare än dess standard: allt under static/chunks, som dess
 * widenClientFileUpload, och även stilmallarnas kartor tas bort.
 *
 * Insticksprogrammets steg för releaser är avslagna (allt under release).
 * Uppladdningen skickar ändå med ett namn på releasen, på Vercel commit-id:t.
 * Om Sentry då registrerar en release är inte kontrollerat.
 * Kartorna hittas via filernas id, inte via release. Slår man på releaser ska
 * Sentry.init i webbläsaren också få samma release, annars saknar
 * webbläsarfelen den.
 */
import fs from 'node:fs'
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
 * Vercels byggmaskin har 4 kärnor och 8 GB (läst i Vercels bygglogg samma dag). Slå inte
 * på serverdelen utan att läsa bygget efteråt.
 */
export function kallkartLage(env: Miljo): KallkartLage {
  const saknas: string[] = []
  const nyckel = env.SENTRY_AUTH_TOKEN?.trim() ?? ''
  if (!nyckel) saknas.push('SENTRY_AUTH_TOKEN')
  const projekt = env.SENTRY_PROJECT?.trim()
  if (!projekt) saknas.push('SENTRY_PROJECT')
  const org = env.SENTRY_ORG?.trim() || undefined
  // Utan organisation skriver insticksprogrammet en varning på engelska och laddar inte upp
  // något. Då ska raden i byggloggen inte säga PÅ.
  if (nyckel && !nyckel.startsWith('sntrys_') && !org) saknas.push('SENTRY_ORG (nyckeln är ingen organisationsnyckel)')
  // Insticksprogrammet läser själv SENTRY_ORG när vi inte anger någon, även om den bara är blanksteg.
  else if (env.SENTRY_ORG && !org) saknas.push('SENTRY_ORG (satt men tom)')
  if (env.VERCEL_ENV !== 'production') saknas.push('VERCEL_ENV=production')
  if (!projekt || saknas.length > 0) return { pa: false, saknas }
  return { pa: true, projekt, org, server: env.SENTRY_KALLKARTOR_SERVER?.trim() === '1' }
}

/**
 * Raden som skrivs en gång i byggloggen. Nyckeln skrivs aldrig. Projektets namn skrivs,
 * det är ingen hemlighet och behövs för att se att rätt projekt är valt.
 */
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

/** Ska den här delen av bygget få kartor? Webbläsardelen alltid, serverdelarna bara på begäran. */
export function kartorForDel(lage: Extract<KallkartLage, { pa: true }>, isServer: boolean): boolean {
  return !isServer || lage.server
}

/**
 * Samma val som withSentryConfig gör. Serverdelen får en vanlig karta.
 * Webbläsardelen får en karta utan hänvisning i kodfilen, så att webbläsaren
 * inte letar efter kartor som har tagits bort.
 */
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

/**
 * Rättar cachens inställningar för en del av bygget. Ändrar objektet på plats.
 *
 * LÄST i next 15.5.29, build/webpack-config.js: versionen innehåller `webpack: !!config.webpack`
 * (rad 1870), och när en webpack-funktion finns läggs next.config till som byggberoende
 * (rad 1901). Båda gäller alla tre delar, även dem vi inte rör.
 *
 * En del utan kartor byggs exakt som när läget är av. Den får därför samma version och
 * samma byggberoenden som då (rad 1909 till 1914), och delar cache med förhandsbyggena.
 * Prövat i den andra granskningen 2026-12-24: åtta byggen växelvis av och på gav samma
 * servermapp varje gång. En del med kartor får ett eget tillägg i versionen, så att cachen
 * byggs om när kartorna slås på eller av för den delen. Utan tillägget återanvänder webpack
 * det gamla resultatet och skapar inga kartor (prövat med Nexts webpack 5.98.0).
 *
 * VIKTIGT: medKartor ska vara sant bara när delen verkligen byggs med kartor. Sparas ett
 * bygge utan kartor under versionen med tillägget saknas kartorna i senare byggen, utan
 * varning. Och delarna utan kartor har inte längre next.config som byggberoende: den som
 * låter webpack-funktionen ändra dem, eller ger nextConfig en egen webpack-funktion, måste
 * ändra här också. Annars återanvänds gammal cache tyst.
 *
 * Känner funktionen inte igen cachen gör den ingenting. Då delas ingen cache (långsammare
 * bygge), och en växling av serverläget kan ge en serverdel utan kartor tills cachen rensas.
 */
export function anpassaCache(cache: unknown, medKartor: boolean): void {
  if (!cache || typeof cache !== 'object') return
  const c = cache as { version?: unknown; buildDependencies?: unknown }
  if (typeof c.version !== 'string') return
  if (medKartor) {
    c.version = `${c.version}|kallkartor`
    return
  }
  c.version = c.version.replace('"webpack":true', '"webpack":false')
  c.buildDependencies = { defaultWebpack: [] }
}

/**
 * Finns sentry-cli och går den att köra? Insticksprogrammet lyssnar inte på startfel
 * (@sentry/cli 2.58.5, js/helper.js: bara 'exit'), så en binär som saknas eller inte får
 * köras avslutar arbetsprocessen och fäller hela bygget. Kontrolleras därför innan
 * insticksprogrammet läggs till. Slut på minne i startögonblicket fångas inte av detta.
 * Är SENTRY_BINARY_PATH ett bart kommandonamn i stället för en sökväg blir svaret nej,
 * och delen byggs då utan kartor.
 */
export function cliGarAttKora(sokvag: string): boolean {
  try {
    if (!fs.statSync(sokvag).isFile()) return false
    fs.accessSync(sokvag, fs.constants.X_OK)
    return true
  } catch {
    return false
  }
}

/**
 * Tar bort alla källkartor under en mapp och räknar dem. Körs i huvudprocessen efter
 * kompileringen (compiler.runAfterProductionCompile i next.config.ts).
 *
 * Insticksprogrammet tar också bort kartorna, men ingen väntar på det: unplugin 1.0.1
 * anropar writeBundle utan await, och Next avslutar arbetsprocessen direkt efter
 * kompileringen. I granskningen 2026-12-24 låg 300 av 300 kartor kvar när processen
 * avslutades i det läget. Den här funktionen är därför den som gäller.
 */
export function taBortKartor(mapp: string): { borttagna: number; kvar: number } {
  let borttagna = 0
  let kvar = 0
  const ga = (m: string) => {
    let poster: fs.Dirent[]
    try {
      poster = fs.readdirSync(m, { withFileTypes: true })
    } catch {
      return
    }
    for (const p of poster) {
      const hel = path.join(m, p.name)
      if (p.isDirectory()) ga(hel)
      else if (p.name.endsWith('.map')) {
        try {
          fs.unlinkSync(hel)
          borttagna += 1
        } catch {
          kvar += 1
        }
      }
    }
  }
  ga(mapp)
  return { borttagna, kvar }
}

/** Raden om städningen i byggloggen. */
export function stadRad(r: { borttagna: number; kvar: number }): string {
  if (r.kvar > 0) {
    return `[källkartor] VARNING: ${r.kvar} källkartor under static gick inte att ta bort och följer med ut på sajten. ${r.borttagna} togs bort.`
  }
  return `[källkartor] Städat efter kompileringen: ${r.borttagna} källkartor låg kvar under static och togs bort. 0 ligger kvar.`
}

/** Tar bort nyckeln ur en text innan den skrivs i byggloggen. */
export function utanNyckel(text: string, nyckel: string): string {
  const utan = nyckel.length > 0 ? text.split(nyckel).join('[nyckeln dold]') : text
  return utan.replace(/sntry[a-z]_[A-Za-z0-9_+/=.-]+/g, '[nyckeln dold]')
}

export function delNamn(del: Pick<KallkartDel, 'isServer' | 'nextRuntime'>): string {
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
    // Insticksprogrammet skickar ingen egen statistik till Sentry. Det som laddas upp är
    // kartorna och de ihoppressade kodfilerna de hör till.
    telemetry: false,
    // Ett fel i uppladdningen eller i insticksprogrammets städning ska inte stoppa en
    // publicering. Går uppladdningen inte fram (Sentry nere, nyckeln utgången) fortsätter
    // bygget, och felen i Sentry är oläsbara tills nästa bygge lyckas. Raden nedan syns i
    // byggloggen. Två saker fångas inte här: en sentry-cli som inte går att starta
    // (cliGarAttKora kontrollerar det i förväg) och en uppladdning som hänger sig, för
    // insticksprogrammet har ingen egen tidsgräns.
    errorHandler(fel: Error) {
      console.warn(
        `[källkartor] VARNING: ${namn}: uppladdningen till Sentry eller städningen efteråt misslyckades. Bygget fortsätter. ` +
          utanNyckel(fel.message, nyckel).replace(/--header \S+ /g, ''),
      )
    },
    sourcemaps: {
      assets: filer,
      ignore: hoppaOver,
      rewriteSources: rensaKallvag,
      // Bara webbläsardelens kartor tas bort: det är de som annars skulle gå
      // att hämta från sajten. Stilmallarnas kartor också (sex stycken låg kvar
      // i provbygget 2026-12-24). Ingen väntar på den här borttagningen, se
      // taBortKartor. Serverns kartor ligger kvar, för enligt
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
