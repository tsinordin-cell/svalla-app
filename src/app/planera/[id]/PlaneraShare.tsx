'use client'
import { useState, useEffect } from 'react'
import Icon from '@/components/Icon'

type Props = {
 routeId: string
 startName?: string
 endName?: string
}

export default function PlaneraShare({ routeId, startName, endName }: Props) {
 const [copied, setCopied] = useState(false)
 const [hasNativeShare, setHasNativeShare] = useState(false)
 const url = `https://svalla.se/planera/${routeId}`
 const routeLabel = startName && endName ? `${startName} → ${endName}` : 'den här skärgårdsrutten'
 const shareText = `Kolla in ${routeLabel} på Svalla.\n\nSkapa ett gratis konto på Svalla så kan du spara öar och planera dina egna turer.`

 useEffect(() => {
 setHasNativeShare(!!navigator.share)
 }, [])

 async function handleShare() {
 try {
 await navigator.share({ title: 'Rutt på Svalla', text: shareText, url })
 } catch { /* användaren avbröt */ }
 }

 function copy() {
 navigator.clipboard.writeText(url).then(() => {
 setCopied(true)
 setTimeout(() => setCopied(false), 2000)
 })
 }

 const waUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${url}`)}`
 const smsUrl = `sms:?body=${encodeURIComponent(`${shareText} ${url}`)}`

 return (
 <div style={{
 marginTop: 28, background: 'var(--white)', borderRadius: 16, padding: '16px',
 border: '1px solid rgba(10,123,140,0.08)',
 }}>
 {/* Rubriken "Dela rutten" stod ovanför en knapp med samma text och hade brev-ikon
     (2026-12-10, Tom valde punkt 4). Nu visas rubriken bara där knappen saknas,
     alltså på datorn där man kopierar länken, och med länk-ikon. */}
 {!hasNativeShare && (
 <div style={{
 fontSize: 13, fontWeight: 700, color: 'var(--txt)', marginBottom: 10,
 display: 'flex', alignItems: 'center', gap: 7,
 }}>
 <Icon name="link" size={14} stroke={2} />
 Dela rutten
 </div>
 )}
 {hasNativeShare ? (
 <button
 onClick={handleShare}
 style={{
 width: '100%', padding: '11px', borderRadius: 10, border: 'none',
 background: 'rgba(10,123,140,0.08)', color: 'var(--sea)',
 fontSize: 13, fontWeight: 700, cursor: 'pointer',
 display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
 }}
 >
 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 16, height: 16 }}>
 <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
 </svg>
 Dela rutten
 </button>
 ) : (
 <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
 <div style={{
 flex: 1, fontSize: 12, color: 'var(--txt3)', background: 'var(--bg)',
 padding: '10px 12px', borderRadius: 10,
 whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0,
 }}>
 svalla.se/planera/{routeId}
 </div>
 <button
 onClick={copy}
 style={{
 flexShrink: 0, padding: '10px 14px', borderRadius: 10, border: 'none',
 background: copied ? 'rgba(42,157,92,0.12)' : 'rgba(10,123,140,0.08)',
 color: copied ? '#2a9d5c' : 'var(--sea)',
 fontSize: 12, fontWeight: 700, cursor: 'pointer',
 transition: 'all 0.2s',
 }}
 >
 {copied ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="check" size={12} stroke={2.6} />Kopierad</span> : 'Kopiera'}
 </button>
 </div>
 )}

 <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
 <a
 href={waUrl}
 target="_blank"
 rel="noopener noreferrer"
 style={{
 display: 'flex', alignItems: 'center', gap: 6,
 padding: '9px 14px', borderRadius: 10,
 background: 'rgba(37,211,102,0.1)', border: '1px solid rgba(37,211,102,0.2)',
 color: '#128c3e', fontSize: 12, fontWeight: 700, textDecoration: 'none',
 }}
 >
 <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 14, height: 14 }}>
 <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
 </svg>
 WhatsApp
 </a>
 <a
 href={smsUrl}
 style={{
 display: 'flex', alignItems: 'center', gap: 6,
 padding: '9px 14px', borderRadius: 10,
 background: 'rgba(10,123,140,0.08)', border: '1px solid rgba(10,123,140,0.15)',
 color: 'var(--sea)', fontSize: 12, fontWeight: 700, textDecoration: 'none',
 }}
 >
 <Icon name="mail" size={14} stroke={2} />
 SMS
 </a>
 </div>
 </div>
 )
}
