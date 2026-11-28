import { describe, it, expect } from 'vitest'
import { teamNamn, TEAM_NAMN } from './teamNamn'

describe('teamNamn', () => {
  it('följer id:t, inte användarnamnet', () => {
    expect(teamNamn('9520b990-4818-45aa-88bc-c21081fdb05a', 'thomas-nordin')).toBe('Tom')
    expect(teamNamn('9520b990-4818-45aa-88bc-c21081fdb05a', 'tsinordin')).toBe('Tom')
    expect(TEAM_NAMN['08b47ca6-cfb0-4b52-9458-f4b7f67b76d3']!.initials).toBe('CD')
  })
  it('faller tillbaka på användarnamnet', () => {
    expect(teamNamn('okand', 'nisse')).toBe('nisse')
    expect(teamNamn('okand', null)).toBe('Någon i teamet')
  })
})
