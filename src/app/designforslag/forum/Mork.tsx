'use client'
import { useEffect } from 'react'

/** Mörkt läge på provsidan utan att röra besökarens sparade val. Väntar in ThemeProvider. */
export default function Mork() {
  useEffect(() => {
    const t = setTimeout(() => document.documentElement.setAttribute('data-theme', 'dark'), 300)
    return () => clearTimeout(t)
  }, [])
  return null
}
