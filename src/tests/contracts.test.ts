import { describe, expect, it } from 'vitest'
import { fitsAllowedVisitTime, getContractOccurrences } from '../domain/contracts'
import { isoWeekNumber, monthGridDays } from '../domain/calendar'

describe('sopimusvuorojen laskenta', () => {
  it('tuottaa viikoittaiset tiistait', () => {
    const dates = getContractOccurrences({
      startDate: '2026-12-01',
      recurrence: 'joka_viikko',
      weekday: 2,
    }, '2026-12-31')
    expect(dates).toEqual(['2026-12-01', '2026-12-08', '2026-12-15', '2026-12-22', '2026-12-29'])
  })

  it('tuottaa joka toinen viikko oikein', () => {
    const dates = getContractOccurrences({
      startDate: '2026-12-01',
      recurrence: 'joka_toinen_viikko',
      weekday: 2,
    }, '2026-12-31')
    expect(dates).toEqual(['2026-12-01', '2026-12-15', '2026-12-29'])
  })

  it('tuottaa kuukauden ensimmäisen maanantain, myös vuoden vaihteessa', () => {
    const dates = getContractOccurrences({
      startDate: '2026-11-30',
      recurrence: 'kuukausittain',
      monthlyRule: 'ensimmainen_maanantai',
    }, '2027-02-28')
    expect(dates).toContain('2026-12-07')
    expect(dates).toContain('2027-01-04')
  })

  it('käyttää kuukauden viimeisen päivän lyhyempää kuukautta', () => {
    const dates = getContractOccurrences({
      startDate: '2026-01-31',
      recurrence: 'kuukausittain',
      monthlyRule: 'viimeinen_paiva',
    }, '2026-03-31')
    expect(dates).toContain('2026-01-31')
    expect(dates).toContain('2026-02-28')
    expect(dates).toContain('2026-03-31')
  })

  it('laskee kuukauden vaihteen ja helmikuun sopimuspäivät', () => {
    const dates = getContractOccurrences({
      startDate: '2026-01-31',
      recurrence: 'kuukausittain',
      monthlyDay: 31,
    }, '2026-03-31')
    expect(dates).toEqual(['2026-01-31', '2026-02-28', '2026-03-31'])
  })

  it('ohittaa poikkeuspäivän', () => {
    const dates = getContractOccurrences({
      startDate: '2026-12-01',
      recurrence: 'joka_viikko',
      weekday: 2,
      exceptionDays: ['2026-12-15'],
    }, '2026-12-31')
    expect(dates).not.toContain('2026-12-15')
  })

  it('estää käynnin, joka ei mahdu sallittuun aikaan', () => {
    const result = fitsAllowedVisitTime('2026-12-01', '14:30', 3, [1, 2, 3, 4, 5], '08:00', '16:00')
    expect(result.valid).toBe(false)
  })
})

describe('kuukausiruudukko', () => {
  it('alkaa maanantaista', () => {
    const days = monthGridDays(2026, 11)
    expect(days[0]).toBe('2026-11-30')
  })

  it('käyttää ISO-viikkonumeroa vuodenvaihteen molemmin puolin', () => {
    expect(isoWeekNumber(new Date('2021-01-01T12:00:00'))).toBe(53)
    expect(isoWeekNumber(new Date('2021-01-04T12:00:00'))).toBe(1)
  })
})
