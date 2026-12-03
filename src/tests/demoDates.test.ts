import { describe, expect, it } from 'vitest'
import { getCurrentWeekMonday, rebaseSampleDate } from '../data/demoDates'

describe('esimerkkipäivien laskenta', () => {
  it('laskee esimerkkipäivämäärät annetun viikon maanantaista', () => {
    const referenceDate = new Date('2027-01-03T12:00:00')
    expect(getCurrentWeekMonday(referenceDate)).toBe('2026-12-28')
    expect(rebaseSampleDate('2026-11-30', referenceDate)).toBe('2026-12-29')
  })
})
