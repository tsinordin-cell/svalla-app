'use client'

/** Öppnar Tipsa oss. Den flytande knappen är borta i forumet, för där låg den över texten (FeedbackWidget). */
export default function BerattaKnapp() {
  return (
    <button type="button" className="fo-textlank" onClick={() => window.dispatchEvent(new CustomEvent('svalla:openFeedback', { detail: { type: 'tips' } }))}>
      Berätta för oss
    </button>
  )
}
