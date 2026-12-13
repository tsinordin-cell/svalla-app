import { describe, it, expect } from 'vitest'
import { testnyckel } from './batteri'

describe('testnyckel', () => {
  it('vägrar utan testnyckel, även när sajtens nyckel finns', () => {
    expect('fel' in testnyckel({ ANTHROPIC_API_KEY: 'sajtens' })).toBe(true)
    expect('fel' in testnyckel({ ANTHROPIC_API_KEY: 'sajtens', THORKEL_TEST_API_KEY: '  ' })).toBe(true)
  })
  it('vägrar när testnyckeln är samma som sajtens', () => {
    expect('fel' in testnyckel({ ANTHROPIC_API_KEY: 'samma', THORKEL_TEST_API_KEY: 'samma' })).toBe(true)
  })
  it('använder testnyckeln', () => {
    expect(testnyckel({ ANTHROPIC_API_KEY: 'sajtens', THORKEL_TEST_API_KEY: 'test' })).toEqual({ nyckel: 'test' })
  })
})
