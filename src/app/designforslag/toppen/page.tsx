import type { Metadata } from 'next'
import Prov from './Prov'

/**
 * TILLFÄLLIG PROVSIDA (2026-12-25): toppen i hemskärmsappen på iPhone.
 *
 * Tom ser loggan och ikonerna på Profil suddiga. LÄST i WebKit (WKWebView.mm,
 * _updateFixedColorExtensionViews, och WKWebViewIOS.mm, _shouldHideTopScrollPocket):
 * oskärpan göms bara när en enfärgad fyllning ritas bakom klockan, och den ritas bara när
 * telefonen håller en remsa fri där. Med appens 'black-translucent' går sidan ända upp, och
 * enligt andras prov finns då ingen remsa. Provet visar 'default' plus en osynlig färgremsa,
 * i tre lägen.
 *
 * Taggen läses när ikonen läggs till på hemskärmen, därför en egen sida med egen ikon.
 * Ingen länk hit och noindex. Tas bort när Tom har skickat bilderna.
 */
export const metadata: Metadata = {
  title: 'Prov toppen',
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Prov toppen' },
}

export default function Page() {
  return <Prov />
}
