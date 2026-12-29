import { describe, expect, it } from 'vitest'
import { stoppSlag } from './stoppSlag'

const BRYGGA = 'Brygga att lägga till vid'

describe('stoppSlag', () => {
  it('en krog med brygga är en krog, inte en gästhamn', () => {
    expect(stoppSlag({ type: 'restaurant', reason: BRYGGA })).toMatchObject({ typ: 'Krog', ikon: 'utensils' })
    expect(stoppSlag({ type: 'bar', reason: BRYGGA }).typ).toBe('Krog')
  })
  it('en brygga är en brygga och en hamn en gästhamn', () => {
    expect(stoppSlag({ type: 'pier', reason: BRYGGA }).typ).toBe('Brygga')
    expect(stoppSlag({ type: 'harbor', reason: BRYGGA }).typ).toBe('Gästhamn')
  })
  it('utan känd typ gäller intresset', () => {
    expect(stoppSlag({ type: null, reason: 'Bastu längs rutten' }).typ).toBe('Bastu')
    expect(stoppSlag({ reason: 'Något annat' })).toMatchObject({ typ: 'Något annat', ikon: 'pin' })
  })
})
