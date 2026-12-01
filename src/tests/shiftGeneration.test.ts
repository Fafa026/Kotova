import { describe, expect, it } from 'vitest'
import { generateShiftsForOrder } from '../domain/shiftGeneration'
import { seedOrders } from '../data/orders'
import { locations, workers } from '../data/seed'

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
