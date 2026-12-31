/**
 * Hämtar Vaxholms väder på servern till väderraden på Planera (PlaneraVader).
 *
 * Skriptet körs medan sidan läses in, före React. Delar man inte sin position är
 * Vaxholm rätt ort, och raden visas direkt, som när den var helt serverritad.
 */
import { fetchCurrentWeather } from '@/lib/weatherServer'
import { STANDARDORT } from '@/lib/vaderort'
import PlaneraVader from './PlaneraVader'

const VISA_DIREKT = `(function(){var e=document.currentScript.previousElementSibling;if(!e)return;function v(){if(e.getAttribute('data-vader')==='vantar')e.setAttribute('data-vader','klar')}try{if(!navigator.geolocation||!navigator.permissions||!navigator.permissions.query)return v();navigator.permissions.query({name:'geolocation'}).then(function(s){if(s.state!=='granted')v()},v)}catch(_){v()}})()`

export default async function PlaneraVaderServer() {
  const vader = await fetchCurrentWeather(STANDARDORT.lat, STANDARDORT.lng)
  return (
    <>
      <PlaneraVader standard={STANDARDORT} standardVader={vader} />
      {vader && <script dangerouslySetInnerHTML={{ __html: VISA_DIREKT }} />}
    </>
  )
}
