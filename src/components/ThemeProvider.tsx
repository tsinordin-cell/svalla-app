'use client'
import { createContext, useContext, useEffect, useState } from 'react'
import SkipLink from '@/components/SkipLink'
import { lasLagrat, sparaLagrat } from '@/lib/lagring'

export type Theme = 'auto' | 'light' | 'dark'
export type Lang  = 'sv' | 'en'

interface ThemeCtx {
  theme:    Theme
  setTheme: (t: Theme) => void
  lang:     Lang
  setLang:  (l: Lang) => void
}

const Ctx = createContext<ThemeCtx>({
  theme: 'auto', setTheme: () => {},
  lang:  'sv',   setLang:  () => {},
})

export const useTheme = () => useContext(Ctx)

function resolvedTheme(t: Theme): 'light' | 'dark' {
  if (t === 'light') return 'light'
  if (t === 'dark')  return 'dark'
  // auto: ljust hela dygnet (förhandsvisning 2026-11-19, Max: varmt och ljust alltid).
  // Tidigare blev det mörkt automatiskt 20:00–05:59.
  return 'light'
}

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeRaw] = useState<Theme>('auto')
  const [lang,  setLangRaw]  = useState<Lang>('sv')
  const [last,  setLast]     = useState(false) // valet är läst ur localStorage

  // Ladda inställningar från localStorage på klienten
  useEffect(() => {
    const t = (lasLagrat('local', 'svalla-theme') || 'auto') as Theme
    const l = (lasLagrat('local', 'svalla-lang')  || 'sv')   as Lang
    setThemeRaw(t)
    setLangRaw(l)
    setLast(true)
  }, [])

  // Applicera data-theme på <html> + uppdatera automatiskt om auto-läge
  // Inte förrän valet är läst: 'auto' skrev annars över det mörka läge som layout.tsx redan satt, så
  // att sidan växlade mörkt, ljust, mörkt vid varje start och kartbilderna hämtades två gånger.
  useEffect(() => {
    if (!last) return
    const apply = () =>
      document.documentElement.setAttribute('data-theme', resolvedTheme(theme))
    apply()
    if (theme === 'auto') {
      const id = setInterval(apply, 60_000)
      return () => clearInterval(id)
    }
  }, [theme, last])

  const setTheme = (t: Theme) => {
    setThemeRaw(t)
    sparaLagrat('local', 'svalla-theme', t)
  }
  const setLang = (l: Lang) => {
    setLangRaw(l)
    sparaLagrat('local', 'svalla-lang', l)
  }

  return (
    <Ctx.Provider value={{ theme, setTheme, lang, setLang }}>
      {/* revision 2026-10-02: skip-länken måste ligga före <main> i DOM:en, och
          ThemeProvider är det enda som renderas där utan att röra layout.tsx.
          Flytta den till layout.tsx när den filen är fri. Se SkipLink.tsx. */}
      <SkipLink />
      {children}
    </Ctx.Provider>
  )
}
