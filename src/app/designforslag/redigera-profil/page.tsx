import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Prov from './Prov'

/**
 * Kontrollsida för arket "Redigera profil", 2026-12-15.
 * Samma komponent som på /profil, med ett påhittat testkonto och utan att spara.
 * Finns bara i förhandsversioner, aldrig på svalla.se.
 *
 * ?kb=336&lage=over   simulerar iPhone-tangentbordet som lägger sig över sidan (Safari)
 * ?fokus=bio          sätter markören i Kort om mig
 * ?skroll=botten      skrollar arket till sista raden
 * ?prov=bild          visar provfiler för Byt profilbild
 * ?bild=1             kontot har en profilbild, så att Ta bort går att prova
 * ?bort=ok|fil|nej    vad servern låtsas svara när bilden tas bort
 * Ramen /designforslag/redigera-profil/ram visar sidan i telefonstorlek.
 */
export const metadata: Metadata = {
  title: 'Förhandsvisning: Redigera profil',
  robots: { index: false, follow: false },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ kb?: string; lage?: string; fokus?: string; skroll?: string; prov?: string; bild?: string; bort?: string }> }) {
  if (process.env.VERCEL_ENV === 'production') notFound()
  const sp = await searchParams
  return <Prov kb={Number(sp.kb) || 0} lage={sp.lage === 'over' ? 'over' : 'krymper'} fokus={sp.fokus === 'bio'} skrollaTillBotten={sp.skroll === 'botten'} provbilder={sp.prov === 'bild'} medBild={sp.bild === '1'} bort={sp.bort} />
}
