import { describe, expect, it } from 'vitest'
import { hashForPage, pageFromHash } from '../domain/routes'

describe('hash-pohjainen sivunavigaatio', () => {
  it('palauttaa sivun hash-osoitteesta myös suoraan avattaessa', () => {
    expect(pageFromHash('')).toBe('home')
    expect(pageFromHash('#/aloitus')).toBe('home')
    expect(pageFromHash('#/orders')).toBe('orders')
    expect(pageFromHash('#/workers')).toBe('workers')
    expect(pageFromHash('#/settings')).toBe('settings')
  })

  it('ohjaa tuntemattoman hashin vuoronäkymään', () => {
    expect(pageFromHash('#/unknown')).toBe('schedule')
    expect(pageFromHash('#/areas')).toBe('schedule')
    expect(hashForPage('home')).toBe('#/aloitus')
    expect(hashForPage('schedule')).toBe('#/')
  })
})
