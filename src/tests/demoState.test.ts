import { describe, expect, it } from 'vitest'
import { generateExampleData } from '../data/exampleData'
import { undoLastChange } from '../state/demoState'

describe('peru viimeisin muutos', () => {
  it('palauttaa automaattisen vuorotuksen yhteydessä myös tilauksen', () => {
    const example = generateExampleData(new Date('2027-01-03T12:00:00'))
    const order = example.orders.find(item => item.id === 'order-1')!
    const scheduledOrder = { ...order, status: 'vuoroitettu' as const, linkedShiftId: 'auto-created' }
    const snapshot = { workers: example.workers, shifts: example.shifts }
    const afterSnapshot = {
      workers: example.workers,
      shifts: [
        ...example.shifts,
        {
          id: 'auto-created',
          date: example.today,
          locationId: 'aino',
          start: order.startTime,
          end: '10:30',
          workerId: 'liisa',
          status: 'resolved' as const,
          linkedOrderId: order.id,
          seriesId: order.seriesId,
        },
      ],
    }
    const state = {
      snapshot: afterSnapshot,
      orders: example.orders.map(item => item.id === order.id ? scheduledOrder : item),
      log: [{
        id: 'auto-change',
        at: '10:00',
        message: 'Vuorot luotiin automaattisesti',
        reason: 'Tilauksen tila',
        snapshot,
        orders: example.orders,
      }],
    }

    const result = undoLastChange(state)

    expect(result.snapshot).toEqual(snapshot)
    expect(result.orders).toEqual(example.orders)
    expect(result.log).toHaveLength(0)
  })
})
