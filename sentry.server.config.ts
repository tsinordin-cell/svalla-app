import * as Sentry from '@sentry/nextjs'

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Kartbildernas adress innehåller ungefär var någon varit, så de spåras inte.
  tracesSampler: ({ name, attributes }) => (`${name} ${attributes?.['http.target'] ?? ''}`.includes('/api/kartbild') ? 0 : 0.2),

  debug: false,

  // Ignorera vanliga 4xx som inte är bugs
  ignoreErrors: [
    'NEXT_NOT_FOUND',
  ],
})
