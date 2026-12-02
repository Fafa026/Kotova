import type { CleaningOrder, DemoSnapshot, Location, Shift, Worker } from '../domain/types'
import { formatLocalDate } from '../data/demoDates'
import { scheduleOrderSave } from '../domain/orderScheduling'

interface OrderActionsOptions {
  orders: CleaningOrder[]
  snapshot: DemoSnapshot
  locations: Location[]
  setSnapshot: (snapshot: DemoSnapshot) => void
  persistSnapshot: (snapshot: DemoSnapshot) => void
  saveOrders: (orders: CleaningOrder[]) => void
  toEndTime: (startTime: string, duration: number) => string
  commit: (workers: Worker[], shifts: Shift[], message: string, reason: string) => void
}

function horizonAfter84Days(date: string) {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + 84)
  const y = value.getFullYear()
  const m = String(value.getMonth() + 1).padStart(2, '0')
  const d = String(value.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function createOrderActions({
  orders,
  snapshot,
  locations,
  setSnapshot,
  persistSnapshot,
  saveOrders,
  toEndTime,
  commit,
}: OrderActionsOptions) {
  function saveOrder(order: CleaningOrder) {
    const oldOrder = orders.find(item => item.id === order.id)
    let nextOrders = orders.some(item => item.id === order.id)
      ? orders.map(item => item.id === order.id ? order : item)
      : [...orders, order]
    let nextShifts = snapshot.shifts
    let shouldCommit = false
    let changeMessage = ''
    let changeReason = ''

    if (oldOrder?.linkedShiftId) {
      const linkedShift = nextShifts.find(shift => shift.id === oldOrder.linkedShiftId)
      if (linkedShift && (
        oldOrder.date !== order.date ||
        oldOrder.startTime !== order.startTime ||
        oldOrder.duration !== order.duration
      ) && window.confirm('Tilaus muutettiin vuoron luomisen jälkeen. Päivitetäänkö liittyvä vuoro uusilla tiedoilla?')) {
        const end = toEndTime(order.startTime, order.duration)
        nextShifts = nextShifts.map(shift =>
          shift.id === linkedShift.id
            ? { ...shift, date: order.date, start: order.startTime, end, status: 'normal' as const }
            : shift,
        )
        shouldCommit = true
        changeMessage = `${order.number}: liittyvää vuoroa päivitettiin`
        changeReason = 'Tilauksen muokkaus'
      }
    }

    if (order.status === 'peruttu' && oldOrder?.linkedShiftId) {
      if (window.confirm('Tilaus peruutettiin. Poistetaanko myös siihen liittyvä vuoro?')) {
        nextShifts = nextShifts.filter(shift => shift.id !== oldOrder.linkedShiftId)
        shouldCommit = true
        changeMessage = `${order.number}: liittyvä vuoro poistettiin`
        changeReason = 'Tilauksen peruutus'
        nextOrders = nextOrders.map(item =>
          item.id === order.id ? { ...item, linkedShiftId: null } : item,
        )
      }
    }

    const today = formatLocalDate(new Date())
    const generated = scheduleOrderSave(
      oldOrder,
      order,
      nextShifts,
      snapshot.workers,
      locations,
      today,
      horizonAfter84Days(today),
    )
    if (generated) {
      nextShifts = generated.shifts
      const linkedShift = generated.shifts.find(shift =>
        shift.linkedOrderId === order.id && shift.date >= today,
      )
      nextOrders = nextOrders.map(item =>
        item.id === order.id ? { ...item, linkedShiftId: linkedShift?.id ?? null } : item,
      )
      shouldCommit = true
      changeMessage = `${order.number}: vuorot päivitettiin automaattisesti`
      changeReason = 'Tilauksen sopimus- tai vuoroitustila'
    }

    if (shouldCommit) commit(snapshot.workers, nextShifts, changeMessage, changeReason)
    saveOrders(nextOrders)
  }

  function deleteOrder(orderId: string) {
    const order = orders.find(item => item.id === orderId)
    if (order?.linkedShiftId && window.confirm('Tilaukseen liittyvä vuoro poistetaan myös. Jatketaanko?')) {
      const nextSnapshot = {
        workers: snapshot.workers,
        shifts: snapshot.shifts.filter(shift => shift.id !== order.linkedShiftId),
      }
      setSnapshot(nextSnapshot)
      persistSnapshot(nextSnapshot)
    }
    saveOrders(orders.filter(item => item.id !== orderId))
  }

  return { saveOrder, deleteOrder }
}
