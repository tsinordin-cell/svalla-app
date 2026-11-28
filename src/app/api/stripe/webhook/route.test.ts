// Stripe-webhooken går sönder tyst om den slutar fungera: Pro-status och
// partnerstatus slutar uppdateras utan att någon märker det (granskningen 2026-11-27).
import { describe, it, expect, vi, beforeEach } from 'vitest'

const s = vi.hoisted(() => ({
  anrop: [] as { tabell: string; metod: string; rad?: unknown; opts?: unknown; eq?: [string, unknown] }[],
  event: null as unknown,
  felSignatur: false,
}))

vi.mock('stripe', () => ({
  default: class {
    webhooks = {
      constructEvent: () => {
        if (s.felSignatur) throw new Error('fel signatur')
        return s.event
      },
    }
    subscriptions = { retrieve: async () => { throw new Error('ingen nätåtkomst i test') } }
  },
}))

vi.mock('@/lib/supabase-admin', () => ({
  getAdminClient: () => ({
    from: (tabell: string) => ({
      upsert: async (rad: unknown, opts: unknown) => { s.anrop.push({ tabell, metod: 'upsert', rad, opts }); return { error: null } },
      update: (rad: unknown) => ({
        eq: async (k: string, v: unknown) => { s.anrop.push({ tabell, metod: 'update', rad, eq: [k, v] }); return { error: null } },
      }),
      select: () => ({ eq: () => ({ single: async () => ({ data: null }) }) }),
    }),
  }),
}))

import { POST } from './route'

const ANV = '11111111-1111-4111-8111-111111111111'
const post = (sig: string | null = 't=1,v1=x') =>
  POST(new Request('https://svalla.se/api/stripe/webhook', {
    method: 'POST',
    body: '{}',
    headers: sig ? { 'stripe-signature': sig } : {},
  }))

const prenumeration = (metadata: Record<string, string>, interval = 'year') => ({
  id: 'sub_1', customer: 'cus_1', status: 'active', metadata,
  current_period_end: 1_800_000_000,
  items: { data: [{ price: { recurring: { interval } } }] },
})

beforeEach(() => { s.anrop.length = 0; s.event = null; s.felSignatur = false })

describe('/api/stripe/webhook', () => {
  it('nekar anrop utan signatur och rör inte databasen', async () => {
    expect((await post(null)).status).toBe(400)
    expect(s.anrop).toHaveLength(0)
  })

  it('nekar ogiltig signatur och rör inte databasen', async () => {
    s.felSignatur = true
    expect((await post()).status).toBe(400)
    expect(s.anrop).toHaveLength(0)
  })

  it('sparar Pro på rätt användare när prenumerationen uppdateras', async () => {
    s.event = { type: 'customer.subscription.updated', data: { object: prenumeration({ supabase_user_id: ANV }) } }
    expect((await post()).status).toBe(200)
    expect(s.anrop).toHaveLength(1)
    const a = s.anrop[0]!
    expect(a.tabell).toBe('subscriptions')
    expect(a.metod).toBe('upsert')
    expect(a.opts).toEqual({ onConflict: 'user_id' })
    expect(a.rad).toMatchObject({ user_id: ANV, stripe_subscription_id: 'sub_1', status: 'active', plan: 'year' })
  })

  it('sätter canceled på rätt användare när prenumerationen avslutas', async () => {
    s.event = { type: 'customer.subscription.deleted', data: { object: prenumeration({ supabase_user_id: ANV }) } }
    await post()
    expect(s.anrop).toEqual([expect.objectContaining({ tabell: 'subscriptions', metod: 'update', eq: ['user_id', ANV] })])
    expect(s.anrop[0]!.rad).toMatchObject({ status: 'canceled' })
  })

  it('sätter past_due på rätt prenumeration när en betalning misslyckas', async () => {
    s.event = { type: 'invoice.payment_failed', data: { object: { subscription: 'sub_9' } } }
    await post()
    expect(s.anrop).toEqual([expect.objectContaining({ tabell: 'subscriptions', metod: 'update', eq: ['stripe_subscription_id', 'sub_9'] })])
    expect(s.anrop[0]!.rad).toMatchObject({ status: 'past_due' })
  })

  it('uppdaterar partnerförfrågan, inte Pro, när metadata är en partner', async () => {
    s.event = { type: 'customer.subscription.created', data: { object: prenumeration({ partner_inquiry_id: 'p1', tier: 'bas' }) } }
    await post()
    expect(s.anrop).toHaveLength(1)
    expect(s.anrop[0]).toMatchObject({ tabell: 'partner_inquiries', metod: 'update', eq: ['id', 'p1'] })
    expect(s.anrop[0]!.rad).toMatchObject({ status: 'closed', stripe_subscription_id: 'sub_1', tier: 'bas' })
  })

  it('gör inget för en prenumeration utan användare eller partner', async () => {
    s.event = { type: 'customer.subscription.updated', data: { object: prenumeration({}) } }
    expect((await post()).status).toBe(200)
    expect(s.anrop).toHaveLength(0)
  })
})
