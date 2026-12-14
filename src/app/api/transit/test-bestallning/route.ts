// TILLFÄLLIGT TEST, ska aldrig till main: läser om ResRobot anger beställningsturer (Notes) för Waxholmsbolagets
// bryggor. Returnerar bara anmärkningarna, aldrig nyckeln. Tom bad om testet 2026-12-14 10:09 New York.
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const STOPP: Record<string, string> = {
  'Husarö brygga': '740020692',
  'Utö Gruvbryggan': '740020695',
  'Rödlöga brygga': '740024879',
  'Norröra brygga': '740034551',
  'Arholma brygga': '740024314',
}

type Note = { key?: string; type?: string; value?: string; txtN?: string }

export async function GET() {
  const key = process.env.TRAFIKLAB_RESROBOT_KEY
  if (!key) return NextResponse.json({ fel: 'ingen nyckel i den här miljön' })
  const ut: Record<string, unknown> = {}
  for (const [namn, id] of Object.entries(STOPP)) {
    for (const datum of ['2026-12-18', '2026-12-19']) {
      const url = `https://api.resrobot.se/v2.1/departureBoard?id=${id}&date=${datum}&time=00:00&duration=1439&maxJourneys=60&format=json&accessId=${key}`
      try {
        const r = await fetch(url, { cache: 'no-store' })
        const j = await r.json()
        const avg = (j.Departure ?? []) as { time?: string; name?: string; direction?: string; Notes?: { Note?: Note[] }; ProductAtStop?: { operator?: string } }[]
        ut[`${namn} ${datum}`] = {
          status: r.status,
          antal: avg.length,
          turer: avg.map(a => ({ tid: a.time, linje: a.name, mot: a.direction, op: a.ProductAtStop?.operator, notes: (a.Notes?.Note ?? []).map(n => `${n.type}|${n.key}|${n.value}`) })),
        }
      } catch (e) {
        ut[`${namn} ${datum}`] = { fel: String(e) }
      }
    }
  }
  return NextResponse.json(ut)
}
