import { describe, expect, it } from 'vitest'
import { locations, workers } from '../data/seed'
import { seedShifts } from '../data/shifts'
import { suggestReplacement } from '../domain/replacement'
import { validateAssignment } from '../domain/validation'
import type { Shift } from '../domain/types'
import { seedOrders } from '../data/orders'
import { generateExampleData } from '../data/exampleData'
import { getCurrentWeekMonday, rebaseSampleDate } from '../data/demoDates'

const liisa = workers.find(worker => worker.id === 'liisa')!

function addDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + days)
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

describe('vuoron osoitus', () => {
  it('estää päällekkäisen vuoron', () => {
    const candidate: Shift = { id: 'x', date: seedShifts[0].date, locationId: 'aino', start: '09:00', end: '11:00', workerId: 'liisa', status: 'normal' }
    const issues = validateAssignment(liisa, candidate, seedShifts, locations[0])
    expect(issues.some(issue => issue.type === 'overlap')).toBe(true)
  })

  it('tarkistaa osaamisvaatimuksen', () => {
    const worker = workers.find(item => item.id === 'sami')!
    const candidate: Shift = { id: 'x', date: seedShifts[0].date, locationId: 'aino', start: '18:00', end: '20:00', workerId: worker.id, status: 'normal' }
    const issues = validateAssignment(worker, candidate, seedShifts, locations[0])
    expect(issues.some(issue => issue.type === 'skill')).toBe(true)
  })

  it('estää yli 8 tunnin työpäivän', () => {
    const worker = workers.find(item => item.id === 'liisa')!
    const candidate: Shift = { id: 'x', date: seedShifts[0].date, locationId: 'olli', start: '15:00', end: '19:00', workerId: worker.id, status: 'normal' }
    const issues = validateAssignment(worker, candidate, [
      ...seedShifts,
      { id: 'daywork', date: seedShifts[0].date, locationId: 'olli', start: '07:00', end: '13:00', workerId: 'liisa', status: 'normal' },
    ], locations[3])
    expect(issues.some(issue => issue.type === 'hours')).toBe(true)
  })

  it('vaatii vähintään 11 tuntia lepoaikaa', () => {
    const worker = workers.find(item => item.id === 'liisa')!
    const candidate: Shift = { id: 'x', date: addDays(seedShifts[0].date, 1), locationId: 'olli', start: '08:00', end: '11:00', workerId: worker.id, status: 'normal' }
    const issues = validateAssignment(worker, candidate, [
      ...seedShifts,
      { id: 'late', date: seedShifts[0].date, locationId: 'olli', start: '16:00', end: '22:00', workerId: 'liisa', status: 'normal' },
    ], locations[3])
    expect(issues.some(issue => issue.type === 'rest')).toBe(true)
  })
})

describe('tilaukset', () => {
  it('sisältää 10 tilausta ja toistuvia tilauksia', () => {
    expect(seedOrders).toHaveLength(10)
    expect(seedOrders.filter(order => order.recurrence !== 'kertaluonteinen').length).toBeGreaterThan(0)
  })

  it('generoi nykyiseen viikkoon tarvittavat sairaus- ja korvaajaesimerkit', () => {
    const example = generateExampleData(new Date('2027-01-03T12:00:00'))
    const mandatory = example.orders.find(order =>
      order.preferenceStrength === 'pakollinen' && order.preferredWorkerId === 'jani',
    )
    const mandatoryWorker = example.workers.find(worker => worker.id === mandatory?.preferredWorkerId)
    const easyReplacement = example.shifts.find(shift => shift.id === 's6')
    const noReplacement = example.shifts.find(shift => shift.id === 's3')

    expect(example.today).toBe('2026-12-28')
    expect(example.shifts.some(shift => shift.date === example.today)).toBe(true)
    expect(example.workers.some(worker => worker.sick)).toBe(true)
    expect(mandatoryWorker?.sick).toBe(true)
    expect(mandatory).toBeDefined()
    expect(mandatory?.linkedShiftId).toBeNull()
    expect(easyReplacement).toBeDefined()
    expect(suggestReplacement(easyReplacement!, example.workers, example.locations, example.shifts)).not.toHaveLength(0)
    expect(noReplacement).toBeDefined()
    expect(suggestReplacement(noReplacement!, example.workers, example.locations, example.shifts)).toHaveLength(0)
    expect(example.orders.some(order => order.orderType === 'sopimus' && order.contractRecurrence === 'joka_viikko')).toBe(true)
    expect(example.orders.some(order => order.orderType === 'sopimus' && order.contractRecurrence === 'joka_toinen_viikko')).toBe(true)
    expect(example.orders.some(order => order.orderType === 'sopimus' && order.contractRecurrence === 'kuukausittain')).toBe(true)
    expect(example.orders.some(order => order.exceptionDays?.length)).toBe(true)
  })

  it('käyttää vain yksityisiä kotiasiakkaita esimerkkitilauksissa', () => {
    expect(seedOrders.some(order =>
      /Oy|Päiväkoti|Taloyhtiö|Toimisto/.test(order.customerName),
    )).toBe(false)
  })

  it('sisältää tilauksen, jonka kesto ylittää päivän 8 tunnin rajan', () => {
    const longOrder = seedOrders.find(order => order.duration > 8)
    expect(longOrder).toBeDefined()
  })

  it('laskee esimerkkipäivämäärät annetun viikon maanantaista', () => {
    const referenceDate = new Date('2027-01-03T12:00:00')
    expect(getCurrentWeekMonday(referenceDate)).toBe('2026-12-28')
    expect(rebaseSampleDate('2026-11-30', referenceDate)).toBe('2026-12-29')
  })
})

describe('sairastuminen ja korvaajaehdotukset', () => {
  it('ei ehdota työntekijää vapaa-päivälle', () => {
    const dayOff = liisa.preferences?.dayOffs[0] ?? seedShifts[0].date
    const shift: Shift = { id: 'day-off-test', date: dayOff, locationId: 'aino', start: '08:00', end: '11:00', workerId: null, status: 'missing' }
    const suggestions = suggestReplacement(shift, workers, locations, seedShifts)
    expect(suggestions.some(item => item.worker.id === 'liisa')).toBe(false)
  })

  it('sijoittaa tutun ja vähemmän työskentelevän työntekijän etusijalle', () => {
    const shift = seedShifts[0]
    const suggestions = suggestReplacement(shift, workers, locations, seedShifts)
    expect(suggestions.length).toBeGreaterThan(0)
    expect(suggestions[0].worker.id).toBe('oona')
  })

  it('näyttää tilanteen, jossa sopivaa korvaajaa ei löydy', () => {
    const shift: Shift = { id: 'no-replacement', date: seedShifts[0].date, locationId: 'henna', start: '08:00', end: '19:00', workerId: null, status: 'missing' }
    const suggestions = suggestReplacement(shift, workers, locations, [
      ...seedShifts,
      { id: 'long-a', date: seedShifts[0].date, locationId: 'aino', start: '07:00', end: '16:00', workerId: 'mikko', status: 'normal' },
    ])
    expect(suggestions.find(item => item.worker.id === 'emma')).toBeUndefined()
  })
})
