import { describe, it, expect } from 'vitest'
import {
  arKvotFel,
  arNyckelFel,
  felFranResRobot,
  klassificeraResRobotFel,
  tidtabellFelText,
} from './resrobotFel'

describe('klassificeraResRobotFel', () => {
  it('API_QUOTA med HTTP 400 blir kvot', () => {
    expect(klassificeraResRobotFel(400, 'API_QUOTA')).toBe('kvot')
  })
  it('API_TOO_MANY_REQUESTS och 429 blir kvot', () => {
    expect(klassificeraResRobotFel(429, 'API_TOO_MANY_REQUESTS')).toBe('kvot')
    expect(klassificeraResRobotFel(429, null)).toBe('kvot')
  })
  it('401, 403 och API_AUTH blir api_fel, inte kvot', () => {
    expect(klassificeraResRobotFel(401, null)).toBe('api_fel')
    expect(klassificeraResRobotFel(403, 'API_AUTH')).toBe('api_fel')
    expect(arNyckelFel(401, null)).toBe(true)
    expect(arNyckelFel(403, 'API_AUTH')).toBe(true)
    expect(arKvotFel(403, 'API_AUTH')).toBe(false)
  })
  it('SVC_FAILED_SEARCH blir api_fel', () => {
    expect(klassificeraResRobotFel(500, 'SVC_FAILED_SEARCH')).toBe('api_fel')
  })
})

describe('felFranResRobot', () => {
  it('SVC_NO_RESULT är äkta tomt', () => {
    expect(felFranResRobot('api_fel', 'SVC_NO_RESULT')).toBe(null)
  })
  it('API_QUOTA blir kvot även om transportlagret sagt api_fel', () => {
    expect(felFranResRobot('api_fel', 'API_QUOTA')).toBe('kvot')
  })
  it('utan kod gäller transportfelet', () => {
    expect(felFranResRobot('timeout', null)).toBe('timeout')
    expect(felFranResRobot('kvot', null)).toBe('kvot')
  })
})

describe('tidtabellFelText', () => {
  it('kvot säger att Trafiklabs kvot är slut', () => {
    expect(tidtabellFelText('kvot')).toMatch(/kvot/)
    expect(tidtabellFelText('kvot')).not.toMatch(/[–—]/)
  })
  it('andra fel får den vanliga texten', () => {
    expect(tidtabellFelText('api_fel')).toBe('Tidtabellinfo ej tillgänglig just nu.')
  })
})
