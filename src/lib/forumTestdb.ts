/**
 * Påhittad databas för forumets tester, med samma regler som produktionens (pg_policies avläst
 * 2026-12-24): en användare ser publika rader och sina egna, ändrar bara sina egna och får aldrig
 * radera. Nekade rader ger inget fel, bara färre rader. Det var så felet kunde ligga dolt.
 * Med baraServernSkriver ger varje skrivning med användarens klient ett fel, så att testerna visar att
 * rutterna skriver med serverns.
 * Används bara av tester.
 */
type Rad = Record<string, unknown>
type Svar = { data: unknown; error: { message: string; code?: string } | null; count: number | null }

export function skapaForumdb(start: Record<string, Rad[]>, admins: string[] = [], o: { baraServernSkriver?: boolean; rpc?: (namn: string, arg: Record<string, unknown>) => unknown } = {}) {
  const tabeller: Record<string, Rad[]> = structuredClone(start)
  /** 'tabell.metod' som ska svara med fel, hur många gånger. */
  const fel: Record<string, number> = {}
  const lagring = { filer: new Set<string>(), fel: 0, anrop: [] as string[][] }
  const forum = new Set(['forum_threads', 'forum_posts'])
  const blockerade = new Set<string>()
  let lopnr = 0

  function klient(vem: string | null | 'tjanst') {
    const tjanst = vem === 'tjanst'
    const far = (tabell: string, metod: string, r: Rad) => {
      if (tjanst || !forum.has(tabell)) return true
      if (metod === 'select') return r.in_spam_queue === false || (!!vem && r.user_id === vem)
      if (metod === 'update') return !!vem && r.user_id === vem
      return false // ingen delete-policy
    }
    const from = (tabell: string) => {
      let metod = 'select'
      let varden: Rad = {}
      let nytt: Rad[] = []
      let raknat = false, bara = false, en = false, grans = Infinity
      let ordning: [string, boolean] | null = null
      const villkor: ((r: Rad) => boolean)[] = []
      const varde = (r: Rad, k: string) => k === 'listing_data->>images'
        ? JSON.stringify((r.listing_data as Rad | null)?.images ?? null) : r[k]
      const kor = (): Svar => {
        const nyckel = `${tabell}.${metod}`
        if (fel[nyckel]) { fel[nyckel]--; return { data: null, error: { message: `${nyckel} nere`, code: '57014' }, count: null } }
        if (o.baraServernSkriver && !tjanst && forum.has(tabell) && metod !== 'select') {
          return { data: null, error: { message: `permission denied for table ${tabell}`, code: '42501' }, count: null }
        }
        if (metod === 'insert') {
          if (tabell === 'reports' && (tabeller.reports ?? []).some(r => ['reporter_id', 'target_type', 'target_id'].every(k => r[k] === nytt[0]?.[k]))) {
            return { data: null, error: { message: 'duplicate key', code: '23505' }, count: null }
          }
          const nya = nytt.map(n => ({
            id: `eeeeeeee-0000-4000-8000-${String(++lopnr).padStart(12, '0')}`, created_at: new Date().toISOString(), ...structuredClone(n),
          }))
          tabeller[tabell] = [...(tabeller[tabell] ?? []), ...nya]
          return { data: en ? nya[0] : nya, error: null, count: null }
        }
        const alla = tabeller[tabell] ?? []
        let traff = alla.filter(r => villkor.every(v => v(r)) && far(tabell, metod, r))
        if (metod === 'update') for (const r of traff) Object.assign(r, structuredClone(varden))
        if (metod === 'delete') {
          tabeller[tabell] = alla.filter(r => !traff.includes(r))
          if (tabell === 'forum_threads') for (const barn of ['forum_posts', 'loppis_saves', 'forum_subscriptions']) {
            tabeller[barn] = (tabeller[barn] ?? []).filter(b => !traff.some(t => t.id === b.thread_id))
          }
        }
        const count = raknat ? traff.length : null
        if (ordning) { const [k, upp] = ordning; traff = [...traff].sort((a, b) => String(a[k]).localeCompare(String(b[k])) * (upp ? 1 : -1)) }
        const rader = structuredClone(traff.slice(0, grans))
        return { data: bara ? null : en ? rader[0] ?? null : rader, error: null, count }
      }
      const b = {
        select: (_k?: string, val?: { count?: string; head?: boolean }) => { raknat = !!val?.count; bara = !!val?.head; return b },
        update: (r: Rad) => { metod = 'update'; varden = r; return b },
        delete: () => { metod = 'delete'; return b },
        insert: (n: Rad | Rad[]) => { metod = 'insert'; nytt = Array.isArray(n) ? n : [n]; return b },
        upsert: (n: Rad) => { metod = 'insert'; nytt = [n]; return b },
        lte: (k: string, v: string) => { villkor.push(r => String(r[k]) <= v); return b },
        gte: (k: string, v: string) => { villkor.push(r => String(r[k]) >= v); return b },
        ilike: (k: string, v: string) => { villkor.push(r => String(r[k]).toLowerCase() === v.replace(/\\/g, '').toLowerCase()); return b },
        eq: (k: string, v: unknown) => { villkor.push(r => r[k] === v); return b },
        neq: (k: string, v: unknown) => { villkor.push(r => r[k] != null && r[k] !== v); return b },
        in: (k: string, v: unknown[]) => { villkor.push(r => v.includes(r[k])); return b },
        like: (k: string, m: string) => { villkor.push(r => String(varde(r, k)).includes(m.slice(1, -1))); return b },
        or: (q: string) => {
          const id = /^user_id\.is\.null,user_id\.neq\.(.+)$/.exec(q)?.[1]
          if (!id) throw new Error(`okänt or: ${q}`)
          villkor.push(r => r.user_id == null || r.user_id !== id); return b
        },
        order: (k: string, o?: { ascending?: boolean }) => { ordning = [k, o?.ascending !== false]; return b },
        limit: (n: number) => { grans = n; return b },
        maybeSingle: () => { en = true; return b },
        single: () => { en = true; return b },
        then: (ok: (s: Svar) => unknown, nej?: (e: unknown) => unknown) => Promise.resolve().then(kor).then(ok, nej),
      }
      return b
    }
    return {
      from,
      auth: { getUser: async () => ({ data: { user: vem && !tjanst ? { id: vem } : null } }) },
      rpc: async (namn: string, arg?: { a: string; b: string }) => ({
        data: namn.startsWith('forummejl_') ? o.rpc?.(namn, (arg ?? {}) as Record<string, unknown>) ?? null : namn === 'ar_blockerad' ? blockerade.has(`${arg?.a} ${arg?.b}`) : !!vem && admins.includes(vem), error: null,
      }),
      storage: {
        from: () => ({
          remove: async (filer: string[]) => {
            lagring.anrop.push(filer)
            if (lagring.fel > 0) { lagring.fel--; return { data: null, error: { message: 'lagringen nere' } } }
            const borta = filer.filter(f => lagring.filer.delete(f))
            return { data: borta.map(name => ({ name })), error: null }
          },
          list: async (mapp: string, sok: { search: string }) => ({
            data: [...lagring.filer].filter(f => f.startsWith(`${mapp}/`) && f.includes(sok.search)).map(f => ({ name: f.slice(mapp.length + 1) })),
            error: null,
          }),
        }),
      },
    }
  }
  const laggTill = (tabell: string, r: Rad) => { tabeller[tabell] = [...(tabeller[tabell] ?? []), r] }
  return { klient, fel, lagring, blockerade, laggTill, rader: (tabell: string): Rad[] => structuredClone(tabeller[tabell] ?? []) }
}
