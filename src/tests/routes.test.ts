import { describe, expect, it } from 'vitest'
import { hashForPage, pageFromHash } from '../domain/routes'

describe('hash-pohjainen sivunavigaatio', () => {
  it('palauttaa sivun hash-osoitteesta myös suoraan avattaessa', () => {
    expect(pageFromHash('#/orders')).toBe('orders')
    expect(pageFromHash('#/weekly')).toBe('weekly')
    expect(pageFromHash('#/preferences')).toBe('preferences')
  })

  it('ohjaa tuntemattoman hashin vuoronäkymään', () => {
    expect(pageFromHash('#/unknown')).toBe('schedule')
    expect(hashForPage('schedule')).toBe('#/')
  })
})
