'use client' // v2
import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import SvallaLogo from '@/components/SvallaLogo'
import { validateUsername, deriveUsername } from '@/lib/username'
import { bekraftelseMal } from '@/lib/epostbekraftelse'
import KollaInkorgen, { SkickaBekraftelseIgen } from '@/components/BekraftaEpost'
import { startaGoogleInloggning, startaOAuthInloggning, appleInloggningPa } from '@/lib/appInloggning'
import AppleInloggningKnapp from '@/components/AppleInloggningKnapp'
import { VILLKOR_VERSION, VILLKOR_SOKVAG } from '@/lib/villkor'
import { track } from '@/lib/analytics-events'
import { arLacktLosenord, LACKT_LOSENORD_TEXT } from '@/lib/lacktLosenord'
import { startlage, harHaftKonto, kaknamnIWebblasaren, skapaKontoRad, franSokvag, sattHarKontoKaka } from '@/lib/kontoLage'
import { inloggningsMal } from '@/lib/sakerRetur'
import { vantandeTillKonto } from '@/lib/pendingAction'

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '14px 16px', borderRadius: 14, boxSizing: 'border-box',
  background: 'rgba(10,123,140,0.06)', border: '1.5px solid rgba(10,123,140,0.15)',
  fontSize: 15, color: 'var(--txt)', outline: 'none', fontFamily: 'inherit',
  transition: 'border-color 0.15s',
}

// Subtle wave SVG divider
function WaveDivider() {
  return (
    <svg viewBox="0 0 375 40" preserveAspectRatio="none"
      style={{ display: 'block', width: '100%', height: 40, marginBottom: -1 }}>
      <path
        d="M0,20 C60,35 120,5 180,20 C240,35 300,5 375,20 L375,40 L0,40 Z"
        style={{ fill: 'var(--bg)' }}
      />
    </svg>
  )
}

// useSearchParams kräver Suspense — se LoggaInPage wrapper längst ned
function LoginContent() {
  const router   = useRouter()
  const sp       = useSearchParams()
  const rawReturnTo = sp.get('returnTo') ?? ''
  // Admin och /team skickar ?next=, övriga sidor ?returnTo=. Bara en intern
  // sökväg släpps igenom: //evil.com och /\evil.com blir flödet.
  const returnTo = inloggningsMal(sp.get('returnTo'), sp.get('next'))
  const [supabase] = useState(() => createClient())

  const [email,        setEmail]        = useState('')
  const [password,     setPassword]     = useState('')
  const [username,     setUsername]     = useState('')
  // Skapa konto eller Logga in först? Se lib/kontoLage.ts (2026-11-23): en
  // webbläsare som aldrig haft ett konto och kommer från en knapp (returnTo,
  // t.ex. Spara eller Thorkel) får "Skapa konto". Sidan renderas bara i
  // webbläsaren (useSearchParams + Suspense), så kakorna går att läsa här.
  const [isNew,        setIsNew]        = useState(() => startlage(
    { mode: sp.get('mode'), existing: sp.get('existing'), returnTo: rawReturnTo },
    harHaftKonto(kaknamnIWebblasaren()),
  ) === 'ny')
  const [loading,      setLoading]      = useState(false)
  const [oauthLoading, setOauthLoading] = useState<'google' | 'apple' | null>(null)
  const [err,          setErr]          = useState('')
  const [msg,          setMsg]          = useState('')
  const [showPwd,      setShowPwd]      = useState(false)
  // Månadsbrevet: frivilligt och INTE förkryssat (marknadsföringslagen 19 §,
  // samtycke i förväg). Bara kontot räcker inte för att få nyhetsbrev.
  const [nyhetsbrev,   setNyhetsbrev]   = useState(false)
  // Användarvillkoren (2026-11-22): måste godkännas för att skapa konto.
  // App Store-riktlinje 1.2 kräver villkor för appar med användarinnehåll.
  const [villkorOk,    setVillkorOk]    = useState(false)
  // E-postbekräftelse (2026-11-21): adressen som väntar på att bekräftas,
  // och om inloggningen nekades för att adressen inte är bekräftad.
  const [vantarPa,     setVantarPa]     = useState('')
  const [ejBekraftad,  setEjBekraftad]  = useState(false)
  const mal = bekraftelseMal(returnTo)

  /* ── Mappa Supabase-felmeddelanden till svenska ── */
  function mapAuthError(msg: string): string {
    const m = msg.toLowerCase()
    if (m.includes('rate limit') || m.includes('too many requests')) return 'För många försök. Vänta en stund och försök igen.'
    if (m.includes('network') || m.includes('fetch')) return 'Nätverksfel. Kontrollera din anslutning och försök igen.'
    if (m.includes('provider') || m.includes('disabled')) return 'Inloggningsmetoden är inte tillgänglig just nu.'
    if (m.includes('user already registered') || m.includes('already registered')) return 'Den e-postadressen är redan registrerad. Logga in istället.'
    if (m.includes('email not confirmed')) return 'Mejlet är inte bekräftat. Kolla din inkorg.'
    if (m.includes('invalid login') || m.includes('invalid credentials')) return 'Fel e-post eller lösenord. Försök igen.'
    if (m.includes('weak password')) return 'Lösenordet är för enkelt. Använd minst 8 tecken.'
    if (m.includes('email')) return 'Ogiltig e-postadress.'
    return 'Något gick fel. Försök igen.'
  }

  /* ── OAuth ── */
  async function signInWithGoogle() {
    setOauthLoading('google'); setErr('')
    // redirectTo pekar på /auth/callback, som växlar koden mot en session och
    // redirectar vidare till "next". I appen går vägen via Safari, se
    // lib/appInloggning.ts.
    const { error, iApp } = await startaGoogleInloggning(supabase, {
      next: returnTo,
      villkor: VILLKOR_VERSION,
      queryParams: { access_type: 'offline', prompt: 'consent' },
    })
    if (iApp && !error) setTimeout(() => setOauthLoading(null), 4000)
    if (error) { setErr(mapAuthError(error.message)); setOauthLoading(null) }
  }

  async function signInWithApple() {
    setOauthLoading('apple'); setErr('')
    const { error, iApp } = await startaOAuthInloggning(supabase, 'apple', {
      next: returnTo,
      villkor: VILLKOR_VERSION,
    })
    if (iApp && !error) setTimeout(() => setOauthLoading(null), 4000)
    if (error) { setErr(mapAuthError(error.message)); setOauthLoading(null) }
  }

  /* ── Email/password ── */
  async function handle(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setErr(''); setMsg(''); setEjBekraftad(false)

    try {
      if (isNew) {
        if (!villkorOk) { setErr('Du behöver godkänna användarvillkoren för att skapa ett konto.'); return }
        // Username validerades ALDRIG här tidigare — en hel e-postadress kunde
        // bli username och hamna publikt indexerad. Se src/lib/username.ts.
        if (username.trim()) {
          const usernameErr = validateUsername(username)
          if (usernameErr) { setErr(usernameErr); return }
        }
        const newUsername = username.trim() ? username.trim().toLowerCase() : deriveUsername(email)

        const { data, error } = await supabase.auth.signUp({
          email, password,
          // Länken i bekräftelsemejlet leder hit efteråt, se lib/epostbekraftelse.ts
          options: {
            data: { username: newUsername, villkor_version: VILLKOR_VERSION, villkor_godkanda: new Date().toISOString(), ...vantandeTillKonto() },
            emailRedirectTo: mal,
          },
        })
        if (error) { setErr(arLacktLosenord(error) ? LACKT_LOSENORD_TEXT : mapAuthError(error.message)); return }
        if (data.user) {
          // Webbläsaren har nu ett konto: nästa besök på /logga-in visar inloggning.
          sattHarKontoKaka()
          // identities tom = adressen fanns redan (Supabase svarar då utan fel
          // för att inte avslöja konton). Räkna bara riktigt nya konton.
          if ((data.user.identities?.length ?? 1) > 0) {
            const fran = franSokvag(rawReturnTo)
            track('user_signup', { method: 'email', ...(fran ? { fran } : {}) })
          }
          // Icke-blockerande — databasen har trigger för detta
          supabase.from('users').upsert({
            id:       data.user.id,
            username: newUsername,
            email,
          }, { onConflict: 'id', ignoreDuplicates: true }).then(() => {})

          // Kryssade användaren i månadsbrevet läggs adressen till som
          // prenumerant, samma väg som prenumerationsformulären på sajten.
          if (nyhetsbrev) {
            fetch('/api/subscribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email, source: 'registrering' }),
            }).catch(() => {})
          }

          // Skicka välkomstmail (icke-blockerande, fail-silent)
          // Kräver session — om "Confirm email" är på sker detta efter användaren bekräftat
          if (data.session) {
            fetch('/api/auth/post-signup', { method: 'POST' }).catch(() => {})
          }

          if (data.session) {
            if (typeof window !== 'undefined') {
              localStorage.removeItem('svalla_onboarded')
            }
            router.push(returnTo)
            return
          }
        }
        // Ingen session: adressen måste bekräftas först (Confirm email är på).
        setVantarPa(email.trim())
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) {
          if (error.message.toLowerCase().includes('email not confirmed')) {
            setErr('Du behöver bekräfta din e-postadress först. Tryck på länken i mejlet vi skickade.')
            setEjBekraftad(true)
          } else if (error.message.toLowerCase().includes('invalid login')) {
            setErr('Fel e-post eller lösenord. Försök igen.')
          } else {
            setErr(mapAuthError(error.message))
          }
          return
        }
        sattHarKontoKaka()
        // Icke-blockerande — trigger hanterar users-raden. Säkerställer bara att
        // raden finns: ignoreDuplicates, annars skrev varje inloggning över ett
        // användarnamn som ändrats i profilen (revision 2026-10-02).
        if (data.user) {
          supabase.from('users').upsert({
            id:       data.user.id,
            username: deriveUsername(data.user.user_metadata?.username || data.user.email),
            email:    data.user.email ?? '',
          }, { onConflict: 'id', ignoreDuplicates: true }).then(() => {})
        }
        router.push(returnTo)
      }
    } catch (ex) {
      console.error('Login error:', ex)
      setErr('Något gick fel. Försök igen.')
    } finally {
      setLoading(false)
    }
  }

  return (
    // Havsytan går upp bakom telefonens klocka i hemskärmsappen (2026-12-17); i en vanlig
    // webbläsare är env(safe-area-inset-top) 0 och inget ändras.
    <div className="under-klockan under-klockan--mork" style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column',
      paddingTop: 'env(safe-area-inset-top, 0px)',
      background: 'linear-gradient(175deg, #09253a 0%, #0e3d5c 35%, #1a5c7a 65%, #e8f4f8 100%)',
    }}>
      {/* ── Tillbaka-knapp ── */}
      <button
        onClick={() => router.push('/')}
        style={{
          position: 'absolute', top: 'calc(16px + env(safe-area-inset-top, 0px))', left: 16, zIndex: 10,
          background: 'rgba(255,255,255,0.12)',
          border: '1px solid rgba(255,255,255,0.18)',
          backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
          borderRadius: 12, padding: '8px 14px',
          display: 'flex', alignItems: 'center', gap: 6,
          color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: 600,
          cursor: 'pointer', fontFamily: 'inherit',
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 16, height: 16 }}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Tillbaka
      </button>

      {/* ── Hero ── */}
      <div style={{
        padding: '64px 24px 32px',
        textAlign: 'center',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
        position: 'relative',
      }}>
        {/* Stjärnor / reflektioner — subtil bakgrundseffekt */}
        <div aria-hidden style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', opacity: 0.18 }}>
          {[
            { top: '18%', left: '12%', r: 1.5 }, { top: '35%', left: '82%', r: 1 },
            { top: '12%', left: '65%', r: 2 },   { top: '55%', left: '25%', r: 1.2 },
            { top: '28%', left: '48%', r: 1 },   { top: '42%', left: '70%', r: 1.5 },
            { top: '20%', left: '90%', r: 1 },   { top: '60%', left: '88%', r: 1.2 },
            { top: '8%',  left: '38%', r: 1 },   { top: '48%', left: '6%',  r: 1.5 },
          ].map((s, i) => (
            <div key={i} style={{
              position: 'absolute', top: s.top, left: s.left,
              width: s.r * 2, height: s.r * 2, borderRadius: '50%',
              background: '#fff',
            }} />
          ))}
        </div>

        {/* Logo */}
        <div style={{
          background: 'rgba(255,255,255,0.08)',
          borderRadius: 20,
          padding: '16px 24px',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,0.12)',
        }}>
          <SvallaLogo height={34} color="#ffffff" />
        </div>

        <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', margin: 0, fontWeight: 500, letterSpacing: '0.3px' }}>
          {isNew ? skapaKontoRad(rawReturnTo) : 'Din skärgårdslogg i fickan'}
        </p>

        {/* Horisont-linje */}
        <div style={{
          width: 48, height: 2,
          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
          borderRadius: 2,
        }} />
      </div>

      {/* ── Vågövergång ── */}
      <WaveDivider />

      {/* ── Kort ── */}
      <div style={{
        flex: 1,
        background: 'var(--bg)',
        padding: '24px 20px 52px',
      }}>
        <div style={{ maxWidth: 400, margin: '0 auto' }}>
          {vantarPa ? <KollaInkorgen epost={vantarPa} mal={mal} /> : <>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--txt)', margin: '0 0 20px', letterSpacing: '-0.3px' }}>
            {isNew ? 'Skapa konto' : 'Logga in'}
          </h2>

          {/* ── Google ── */}
          <button
            onClick={() => signInWithGoogle()}
            disabled={!!oauthLoading}
            className="oauth-btn"
            style={{
              width: '100%', padding: '13px 16px', borderRadius: 14, marginBottom: 12,
              background: 'var(--white)', border: '1.5px solid rgba(10,123,140,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
              fontSize: 15, fontWeight: 600, color: 'var(--txt)', cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,30,50,0.08)', transition: 'opacity 0.15s',
              opacity: oauthLoading === 'google' ? 0.6 : 1, fontFamily: 'inherit',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            {oauthLoading === 'google' ? 'Ansluter…' : 'Fortsätt med Google'}
          </button>
          <AppleInloggningKnapp onClick={() => signInWithApple()} laddar={oauthLoading === 'apple'} disabled={!!oauthLoading} />
          <p style={{ fontSize: 12, color: 'var(--txt3)', textAlign: 'center', margin: '-8px 0 16px', lineHeight: 1.5 }}>
            Skapas ett nytt konto med {appleInloggningPa() ? 'Google eller Apple' : 'Google'} godkänner du{' '}
            <a href={VILLKOR_SOKVAG} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sea)', fontWeight: 600, textDecoration: 'none' }}>användarvillkoren</a>.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
            <div style={{ flex: 1, height: 1, background: 'rgba(10,123,140,0.12)' }} />
            <span style={{ fontSize: 12, color: 'var(--txt3)', fontWeight: 600 }}>eller med e-post</span>
            <div style={{ flex: 1, height: 1, background: 'rgba(10,123,140,0.12)' }} />
          </div>

          {/* ── Formulär ── */}
          <form onSubmit={handle} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {isNew && (
              <input
                type="text" placeholder="Välj ett alias / smeknamn"
                value={username} onChange={e => setUsername(e.target.value)}
                // eslint-disable-next-line jsx-a11y/no-autofocus
                style={inputStyle} autoComplete="username" autoFocus
              />
            )}
            <input
              type="email" placeholder="E-postadress"
              value={email} onChange={e => setEmail(e.target.value)}
              // eslint-disable-next-line jsx-a11y/no-autofocus
              required style={inputStyle} autoComplete="email" autoFocus={!isNew}
            />
            <div style={{ position: 'relative' }}>
              <input
                type={showPwd ? 'text' : 'password'}
                placeholder={isNew ? 'Välj lösenord (min 8 tecken)' : 'Lösenord'}
                value={password} onChange={e => setPassword(e.target.value)}
                required minLength={isNew ? 8 : 6}
                style={{ ...inputStyle, paddingRight: 44 }}
                autoComplete={isNew ? 'new-password' : 'current-password'}
              />
              <button
                type="button"
                onClick={() => setShowPwd(v => !v)}
                tabIndex={-1}
                style={{
                  position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                  color: 'var(--txt3)', display: 'flex', alignItems: 'center',
                }}
                aria-label={showPwd ? 'Dölj lösenord' : 'Visa lösenord'}
              >
                {showPwd
                  ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 18, height: 18 }}><path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                  : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 18, height: 18 }}><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                }
              </button>
            </div>
            {isNew && (
              <label htmlFor="villkor" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, lineHeight: 1.5, color: 'var(--txt2)', cursor: 'pointer', padding: '2px 2px 0' }}>
                <input
                  id="villkor"
                  type="checkbox"
                  required
                  checked={villkorOk}
                  onChange={e => setVillkorOk(e.target.checked)}
                  style={{ marginTop: 3, width: 16, height: 16, flexShrink: 0 }}
                />
                <span>
                  Jag godkänner Svallas{' '}
                  <a href={VILLKOR_SOKVAG} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sea)', fontWeight: 600 }}>användarvillkor</a>
                  {' '}och har läst{' '}
                  <a href="/integritetspolicy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sea)', fontWeight: 600 }}>integritetspolicyn</a>.
                </span>
              </label>
            )}
            {isNew && (
              <label htmlFor="nyhetsbrev" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, lineHeight: 1.5, color: 'var(--txt2)', cursor: 'pointer', padding: '2px 2px 0' }}>
                <input
                  id="nyhetsbrev"
                  type="checkbox"
                  checked={nyhetsbrev}
                  onChange={e => setNyhetsbrev(e.target.checked)}
                  style={{ marginTop: 3, width: 16, height: 16, flexShrink: 0 }}
                />
                <span>
                  Skicka mig Svallas månadsbrev med båttider, öar och tips. Du kan avregistrera dig i varje brev.{' '}
                  <a href="/integritetspolicy" style={{ color: 'var(--sea)' }}>Så hanterar vi din adress</a>
                </span>
              </label>
            )}
            {isNew && password.length > 0 && (() => {
              const hasNum = /\d/.test(password)
              const hasSpec = /[^a-zA-Z0-9]/.test(password)
              const strength = password.length < 8 ? 0
                : password.length >= 12 && (hasNum || hasSpec) ? 3
                : password.length >= 8 || hasNum ? 2
                : 1
              const labels = ['', 'Svagt', 'Okej', 'Starkt']
              const colors = ['', '#dc2626', '#c96e2a', '#16a34a']
              return (
                <div style={{ padding: '0 4px' }}>
                  <div style={{ display: 'flex', gap: 3, marginBottom: 3 }}>
                    {[1,2,3].map(i => (
                      <div key={i} style={{
                        flex: 1, height: 3, borderRadius: 2,
                        background: strength >= i ? colors[strength] : 'rgba(10,123,140,0.12)',
                        transition: 'background 0.2s',
                      }} />
                    ))}
                  </div>
                  <p style={{ fontSize: 11, color: strength === 0 ? 'var(--acc)' : colors[strength], margin: 0 }}>
                    {strength === 0 ? `${6 - password.length} tecken till` : labels[strength]}
                  </p>
                </div>
              )
            })()}
            {err && (
              <div style={{ fontSize: 13, color: 'var(--red)', background: 'rgba(239,68,68,0.10)', borderRadius: 12, padding: '10px 14px', textAlign: 'center' }}>
                {err}
              </div>
            )}
            {ejBekraftad && email.trim() && <SkickaBekraftelseIgen epost={email} mal={mal} />}
            {msg && (
              <div style={{ fontSize: 13, color: 'var(--green, #0a7040)', background: 'rgba(34,197,94,0.08)', borderRadius: 12, padding: '10px 14px', textAlign: 'center' }}>
                {msg}
              </div>
            )}
            <button
              type="submit" disabled={loading}
              className="press-feedback"
              style={{
                padding: '15px 0', borderRadius: 14, border: 'none', cursor: 'pointer',
                background: 'var(--grad-sea)',
                color: '#fff', fontSize: 15, fontWeight: 600, marginTop: 4,
                boxShadow: '0 4px 18px rgba(30,92,130,0.30)',
                opacity: loading ? 0.7 : 1, transition: 'opacity 0.2s', fontFamily: 'inherit',
                letterSpacing: '0.2px', touchAction: 'manipulation',
              }}
            >
              {loading ? '…' : isNew ? 'Kasta loss →' : 'Logga in'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => { setIsNew(!isNew); setErr(''); setMsg('') }}
            style={{
              display: 'block', width: '100%', marginTop: 18,
              background: 'none', border: 'none', cursor: 'pointer',
              fontSize: 14, color: 'var(--txt2)', textAlign: 'center', fontWeight: 500, fontFamily: 'inherit',
            }}
          >
            {isNew ? 'Har redan konto? Logga in →' : 'Ny på Svalla? Skapa konto gratis →'}
          </button>

          {!isNew && (
            <a href="/glomt-losenord" style={{
              display: 'block', textAlign: 'center', marginTop: 10,
              fontSize: 13, color: 'var(--txt3)', textDecoration: 'none',
            }}>
              Glömt lösenordet?
            </a>
          )}
          </>}
        </div>
      </div>
    </div>
  )
}

// Next.js kräver Suspense kring useSearchParams() vid statisk generering
export default function LoggaInPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  )
}
