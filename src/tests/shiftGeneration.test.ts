import { describe, expect, it, vi } from 'vitest'
import { generateShiftsForOrder } from '../domain/shiftGeneration'
import { scheduleOrderSave } from '../domain/orderScheduling'
import { seedOrders } from '../data/orders'
import { locations, workers } from '../data/seed'
import { generateExampleData } from '../data/exampleData'
import * as assignmentValidation from '../domain/validation'

describe('tilauksen vuorogenerointi', () => {
  function horizonAfter84Days(date: string) {
    const value = new Date(`${date}T12:00:00`)
    value.setDate(value.getDate() + 84)
    return value.toISOString().slice(0, 10)
  }

  it('ei tee kaksoiskappaleita sopimusvuoroista', () => {
    const order = { ...seedOrders.find(item => item.id === 'order-1')!, status: 'vuoroitettu' as const }
    const horizon = horizonAfter84Days(order.contractStart ?? order.date)
    const first = generateShiftsForOrder(order, [], workers, locations, horizon)
    const second = generateShiftsForOrder(order, first.shifts, workers, locations, horizon)
    expect(second.createdCount).toBe(0)
  })

  it('ohittaa poikkeuspäivän', () => {
    const order = { ...seedOrders.find(item => item.id === 'order-1')!, status: 'vuoroitettu' as const }
    const result = generateShiftsForOrder(order, [], workers, locations, horizonAfter84Days(order.date))
    expect(result.shifts.some(shift => order.exceptionDays?.includes(shift.date))).toBe(false)
  })

  it('sisältää ja ohittaa poikkeuspäivän viikoittaisessa, joka toinen viikko- ja kuukausisopimuksessa', () => {
    const example = generateExampleData(new Date('2027-01-03T12:00:00'))
    const recurrences = ['joka_viikko', 'joka_toinen_viikko', 'kuukausittain']
    for (const recurrence of recurrences) {
      const order = example.orders.find(item =>
        item.orderType === 'sopimus' && item.contractRecurrence === recurrence,
      )
      expect(order?.exceptionDays?.length).toBeGreaterThan(0)
      const completedOrder = { ...order!, status: 'vuoroitettu' as const }
      const result = generateShiftsForOrder(
        completedOrder,
        [],
        example.workers,
        example.locations,
        horizonAfter84Days(completedOrder.contractStart ?? completedOrder.date),
      )
      expect(result.shifts.some(shift => order?.exceptionDays?.includes(shift.date))).toBe(false)
    }
  })

  it('luo vuorot, kun tilauksen tila muuttuu vuorotetuksi', () => {
    const example = generateExampleData(new Date('2027-01-03T12:00:00'))
    const previous = example.orders.find(item => item.id === 'order-1')!
    const order = { ...previous, status: 'vuoroitettu' as const }
    const result = scheduleOrderSave(
      previous,
      order,
      [],
      example.workers,
      example.locations,
      example.today,
      horizonAfter84Days(example.today),
    )
    expect(result?.createdCount).toBeGreaterThan(0)
    expect(result?.shifts.every(shift => shift.date >= example.today)).toBe(true)
  })

  it('säilyttää menneen sopimusvuoron ja korvaa tulevat sopimusvuorot', () => {
    const example = generateExampleData(new Date('2027-01-03T12:00:00'))
    const order = { ...example.orders.find(item => item.id === 'order-1')!, status: 'vuoroitettu' as const }
    const pastShift = {
      id: 'past-generated',
      date: '2026-12-21',
      locationId: 'aino',
      start: '08:00',
      end: '10:30',
      workerId: 'liisa',
      status: 'resolved' as const,
      seriesId: order.seriesId,
    }
    const futureShift = { ...pastShift, id: 'old-future', date: example.today }
    const next = { ...order, startTime: '09:00' }
    const result = scheduleOrderSave(
      order,
      next,
      [pastShift, futureShift],
      example.workers,
      example.locations,
      example.today,
      horizonAfter84Days(example.today),
    )
    expect(result?.shifts.find(shift => shift.id === pastShift.id)).toEqual(pastShift)
    expect(result?.shifts.some(shift => shift.id === futureShift.id)).toBe(false)
    expect(result?.shifts.filter(shift => shift.seriesId === order.seriesId && shift.date >= example.today)
      .every(shift => shift.start === '09:00')).toBe(true)
  })

  it('luo pakollisen toiveen sairaustilanteessa vuoron ilman tekijää', () => {
    const example = generateExampleData(new Date('2027-01-03T12:00:00'))
    const order = { ...example.orders.find(item => item.id === 'order-2')!, status: 'vuoroitettu' as const }
    const result = generateShiftsForOrder(
      order,
      [],
      example.workers,
      example.locations,
      horizonAfter84Days(order.date),
    )
    const shift = result.shifts.find(item => item.date === order.date)
    expect(shift).toMatchObject({ workerId: null, status: 'missing' })
  })

  it('ehdottaa muita työntekijöitä, kun toive on vapaaehtoinen', () => {
    const example = generateExampleData(new Date('2027-01-03T12:00:00'))
    const order = {
      ...example.orders.find(item => item.id === 'order-2')!,
      preferenceStrength: 'toive' as const,
      status: 'vuoroitettu' as const,
    }
    const result = generateShiftsForOrder(
      order,
      [],
      example.workers,
      example.locations,
      horizonAfter84Days(order.date),
    )
    const shift = result.shifts.find(item => item.date === order.date)
    expect(shift?.status).toBe('resolved')
    expect(shift?.workerId).not.toBe(order.preferredWorkerId)
  })

  it('jatkaa muiden päivien luontia, jos yhden vuoron tarkistus epäonnistuu', () => {
    const example = generateExampleData(new Date('2027-01-03T12:00:00'))
    const order = { ...example.orders.find(item => item.id === 'order-1')!, status: 'vuoroitettu' as const }
    vi.spyOn(assignmentValidation, 'validateAssignment')
      .mockImplementationOnce(() => { throw new Error('testitarkistus epäonnistui') })

    const result = generateShiftsForOrder(
      order,
      [],
      example.workers,
      example.locations,
      horizonAfter84Days(order.date),
    )

    expect(result.createdCount).toBeGreaterThan(0)
    expect(result.warnings.some(warning => warning.includes('testitarkistus epäonnistui'))).toBe(true)
  })

  it('ei osoita työntekijää hänen vapaapäivänään', () => {
    const example = generateExampleData(new Date('2027-01-03T12:00:00'))
    const order = {
      ...example.orders.find(item => item.id === 'order-1')!,
      status: 'vuoroitettu' as const,
    }
    const adjustedWorkers = example.workers.map(worker =>
      worker.id === order.preferredWorkerId
        ? { ...worker, preferences: { ...worker.preferences!, dayOffs: [order.date] } }
        : worker,
    )
    const result = generateShiftsForOrder(
      order,
      [],
      adjustedWorkers,
      example.locations,
      horizonAfter84Days(order.date),
    )
    const shift = result.shifts.find(item => item.date === order.date)
    expect(shift?.workerId).not.toBe(order.preferredWorkerId)
  })

  it('pystyy luomaan vuoron ilman tekijää ilman muiden vuorojen estoa', () => {
    const order = seedOrders.find(item => item.id === 'order-3')!
    const completedOrder = { ...order, status: 'vuoroitettu' as const }
    const result = generateShiftsForOrder(completedOrder, [], workers, locations, horizonAfter84Days(order.date))
    expect(result.shifts.length).toBeGreaterThanOrEqual(1)
  })

  it('kertatilauksesta syntyy vain yksi vuoro', () => {
    const order = { ...seedOrders.find(item => item.id === 'order-3')!, orderType: 'kertatilaus' as const, status: 'vuoroitettu' as const }
    const result = generateShiftsForOrder(order, [], workers, locations, horizonAfter84Days(order.date))
    expect(result.shifts).toHaveLength(1)
  })
})
