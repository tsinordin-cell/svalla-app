'use client'
import { useEffect } from 'react'
import { useTheme } from '@/components/ThemeProvider'
import InstallningarInnehall from '@/app/profil/installningar/InstallningarInnehall'
import KontoOchDataInnehall from '@/app/profil/installningar/konto/KontoOchDataInnehall'
import Fore from './Fore'

/** Namn och e-post är exempel, inte riktiga uppgifter. */
export default function Visning({ vy, t, mejl }: { vy?: string; t?: string; mejl?: string }) {
  const { setTheme } = useTheme()
  useEffect(() => { setTheme(t === 'mork' ? 'dark' : 'light') }, [t]) // eslint-disable-line react-hooks/exhaustive-deps
  if (vy === 'fore') return <Fore />
  if (vy === 'konto') return <KontoOchDataInnehall />
  return <InstallningarInnehall namn="Anna Seglare" epost="anna@exempel.se" avatar={null}
    forummejl={mejl ? true : null} sparaMejl={async () => {}} />
}
