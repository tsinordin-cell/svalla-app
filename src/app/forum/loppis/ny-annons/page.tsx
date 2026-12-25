'use client'
/** /forum/loppis/ny-annons. Bara för inloggade: andra skickas till inloggningen och tillbaka hit. */
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient, getViewer } from '@/lib/supabase'
import NyAnnonsForm from './NyAnnonsForm'
import '../../forum.css'

export default function NyAnnonsPage() {
  const router = useRouter()
  const [inloggad, setInloggad] = useState(false)

  useEffect(() => {
    void getViewer(createClient()).then(({ data }) => {
      if (!data.user) { router.push('/logga-in?returnTo=/forum/loppis/ny-annons'); return }
      setInloggad(true)
    })
  }, [router])

  return inloggad ? <NyAnnonsForm /> : <div className="fo-sida" />
}
