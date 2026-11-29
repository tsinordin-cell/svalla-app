import { afterEach, describe, expect, it } from 'vitest'
import { openMeteoUrl } from './openMeteo'

const gammal = { ...process.env }
afterEach(() => { process.env = { ...gammal } })

describe('openMeteoUrl', () => {
  it('använder gratisadresserna utan nyckel', () => {
    delete process.env.OPEN_METEO_API_KEY
    expect(openMeteoUrl('forecast', 'latitude=59.3&longitude=18.9')).toBe('https://api.open-meteo.com/v1/forecast?latitude=59.3&longitude=18.9')
    expect(openMeteoUrl('archive', 'a=1')).toBe('https://archive-api.open-meteo.com/v1/archive?a=1')
    expect(openMeteoUrl('marine', 'a=1')).toBe('https://marine-api.open-meteo.com/v1/marine?a=1')
  })

  it('går till kundadressen med nyckel', () => {
    process.env.OPEN_METEO_API_KEY = 'testnyckel'
    expect(openMeteoUrl('forecast', 'latitude=59.3')).toBe('https://customer-api.open-meteo.com/v1/forecast?latitude=59.3&apikey=testnyckel')
    expect(openMeteoUrl('archive', 'a=1')).toBe('https://customer-archive-api.open-meteo.com/v1/archive?a=1&apikey=testnyckel')
  })

  it('låter värdnamnen ändras utan kod', () => {
    process.env.OPEN_METEO_API_KEY = 'k'
    process.env.OPEN_METEO_MARINE_HOST = 'annan.example'
    expect(openMeteoUrl('marine', 'a=1')).toBe('https://annan.example/v1/marine?a=1&apikey=k')
  })

  it('släpper aldrig igenom en apikey från anroparen', () => {
    delete process.env.OPEN_METEO_API_KEY
    expect(openMeteoUrl('forecast', 'a=1&apikey=stulen')).toBe('https://api.open-meteo.com/v1/forecast?a=1')
  })

  it('tar emot URLSearchParams', () => {
    delete process.env.OPEN_METEO_API_KEY
    const p = new URLSearchParams({ timezone: 'Europe/Stockholm' })
    expect(openMeteoUrl('forecast', p)).toBe('https://api.open-meteo.com/v1/forecast?timezone=Europe%2FStockholm')
  })
})
