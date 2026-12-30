'use client'
import ProfilVy from '@/app/profil/ProfilVy'
import type { User } from '@/lib/supabase'
import { PROV_ID, TURER, type Konto } from './konton'

export default function Prov({ konto }: { konto: Konto }) {
  const nytt = konto === 'nytt'
  const user = {
    id: PROV_ID, username: 'provkonto', avatar: null, email: '',
    ...(nytt ? {} : { vessel_type: 'Segelbåt', vessel_name: 'Provbåten', home_port: 'Vaxholm', bio: 'Seglar helst ut på fredag eftermiddag.' }),
  } as unknown as User
  return (
    <ProfilVy
      user={user} trips={TURER[konto]} kartTur={TURER[konto].find(t => t.route_points) ?? null}
      foljare={nytt ? 0 : 6} foljer={nytt ? 0 : 6} besoktaOar={nytt ? 0 : 3} sparadeOar={nytt ? 0 : 2} onRedigera={() => {}}
    />
  )
}
