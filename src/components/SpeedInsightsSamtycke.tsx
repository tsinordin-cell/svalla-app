'use client'

/**
 * Vercel Speed Insights, men först när besökaren godkänt analys i kakbannern.
 *
 * 2026-11-29 (granskningskort b03754f5): <SpeedInsights /> låg direkt i layouten
 * och skickade sidans adress och laddtider till Vercel innan besökaren valt något.
 * Nu gäller samma villkor som för PostHog (PostHogProvider): samtycke i
 * localStorage via hasAnalyticsConsent, och eventet 'svalla-consent-changed'
 * när valet görs eller ändras.
 *
 * Drar besökaren tillbaka sitt ja tas komponenten bort. Skriptet som redan
 * laddats ligger kvar tills sidan laddas om; PostHogProvider laddar då om sidan.
 */

import { useEffect, useState } from 'react'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { hasAnalyticsConsent } from '@/components/CookieConsent'

export default function SpeedInsightsSamtycke() {
  const [samtycke, setSamtycke] = useState(false)

  useEffect(() => {
    setSamtycke(hasAnalyticsConsent())
    const vidNyttVal = (e: Event) => {
      const val = (e as CustomEvent<{ value?: string }>).detail?.value
      setSamtycke(val === 'accepted')
    }
    window.addEventListener('svalla-consent-changed', vidNyttVal)
    return () => window.removeEventListener('svalla-consent-changed', vidNyttVal)
  }, [])

  return samtycke ? <SpeedInsights /> : null
}
