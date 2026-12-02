import type { CleaningOrder, DemoSnapshot, Location, Shift, Worker } from '../domain/types'
import type { AppPage } from '../domain/routes'
import { suggestReplacement } from '../domain/replacement'
import { validateAssignment } from '../domain/validation'

interface OrderShiftActionsOptions {
  snapshot: DemoSnapshot
  orders: CleaningOrder[]
  locations: Location[]
  setSnapshot: (snapshot: DemoSnapshot) => void
  persistSnapshot: (snapshot: DemoSnapshot) => void
  saveOrders: (orders: CleaningOrder[]) => void
  commit: (workers: Worker[], shifts: Shift[], message: string, reason: string) => void
  toEndTime: (startTime: string, duration: number) => string
  setSelectedDate: (date: string) => void
  navigateToPage: (page: AppPage) => void
  setEditing: (shift: Shift | null) => void
}

export function createOrderShiftActions({
  snapshot,
  orders,
  locations,
  setSnapshot,
  persistSnapshot,
  saveOrders,
  commit,
  toEndTime,
  setSelectedDate,
  navigateToPage,
  setEditing,
}: OrderShiftActionsOptions) {
  function getOrderAvailability(order: CleaningOrder) {
    const location = locations.find(item =>
      item.name === order.locationName || item.address === order.address,
    ) ?? {
      id: `order-location-${order.id}`,
      name: order.locationName,
      address: order.address,
      requiredSkill: order.cleaningType,
      familiarWorkerIds: order.preferredWorkerId ? [order.preferredWorkerId] : [],
      area: order.area,
      pets: '',
    }
    const candidate: Shift = {
      id: `availability-${order.id}`,
      date: order.date,
      locationId: location.id,
      start: order.startTime,
      end: toEndTime(order.startTime, order.duration),
      workerId: null,
      status: 'missing',
    }
    const alternativeNames = suggestReplacement(candidate, snapshot.workers, [...locations, location], snapshot.shifts)
      .map(suggestion => suggestion.worker.name)
    let preferredStatus = 'Ei toivottua työntekijää'
    if (order.preferredWorkerId) {
      const preferred = snapshot.workers.find(worker => worker.id === order.preferredWorkerId)
      if (!preferred) {
        preferredStatus = 'Toivottu työntekijä puuttuu demodatasta'
      } else if (preferred.sick) {
        preferredStatus = `${preferred.name} on sairaana`
      } else if (preferred.preferences?.dayOffs.includes(order.date)) {
        preferredStatus = `${preferred.name} on vapaa ${order.date}`
      } else {
        const issues = validateAssignment(preferred, candidate, snapshot.shifts, location)
        if (issues.length) {
          preferredStatus = `${preferred.name}: ${issues.map(issue => issue.message).join(' ')}`
        } else {
          preferredStatus = `${preferred.name} on vapaa ja sopii vuoroon`
        }
      }
    }
    return {
      preferredStatus,
      alternativeCount: alternativeNames.length,
      alternativeNames,
    }
  }

  function createAutomaticShifts(date: string): { created: number; skipped: number; message: string } {
    let workingShifts = snapshot.shifts.map(shift => ({ ...shift }))
    let workingOrders = orders.map(order => ({ ...order }))
    let created = 0
    let skipped = 0

    for (const order of workingOrders) {
      if (
        order.date !== date ||
        order.status === 'peruttu' ||
        order.status === 'vuoroitettu' ||
        order.status === 'tehty' ||
        order.linkedShiftId
      ) continue

      const location = locations.find(item =>
        item.name === order.locationName || item.address === order.address,
      ) ?? locations[0]

      const candidate: Shift = {
        id: crypto.randomUUID(),
        date: order.date,
        locationId: location.id,
        start: order.startTime,
        end: toEndTime(order.startTime, order.duration),
        workerId: null,
        status: 'missing',
      }

      let mandatoryPreferenceUnavailable = false
      if (order.preferredWorkerId) {
        const preferred = snapshot.workers.find(worker => worker.id === order.preferredWorkerId)
        if (preferred) {
          const dayOff = preferred.preferences?.dayOffs.includes(order.date) ?? false
          const issues = validateAssignment(preferred, candidate, workingShifts, location)
          if (!preferred.sick && !dayOff && !issues.length) {
            candidate.workerId = preferred.id
            candidate.status = 'resolved'
          } else if (order.preferenceStrength === 'pakollinen') {
            mandatoryPreferenceUnavailable = true
          }
        } else if (order.preferenceStrength === 'pakollinen') {
          mandatoryPreferenceUnavailable = true
        }
      }

      if (!candidate.workerId && !mandatoryPreferenceUnavailable) {
        const suggestions = suggestReplacement(candidate, snapshot.workers, [...locations, location], workingShifts)
        if (suggestions.length) {
          candidate.workerId = suggestions[0].worker.id
          candidate.status = 'resolved'
        }
      }

      workingShifts = [...workingShifts, candidate]
      workingOrders = workingOrders.map(item =>
        item.id === order.id
          ? { ...item, status: 'vuoroitettu' as const, linkedShiftId: candidate.id }
          : item,
      )
      created++
    }

    const nextSnapshot = { workers: snapshot.workers, shifts: workingShifts }
    setSnapshot(nextSnapshot)
    persistSnapshot(nextSnapshot)
    saveOrders(workingOrders)
    if (created) {
      commit(snapshot.workers, workingShifts, `${created} tilauksen vuoro luotiin automaattisesti`, 'Automaattinen vuoronluonti')
    }

    return {
      created,
      skipped,
      message: created
        ? `${created} vuoroa luotu${skipped ? `, ${skipped} tilauksen vuoro ohitettiin` : ''}.`
        : 'Vuoroja ei voitu luoda. Tarkista pakolliset toiveet tai työvuorot.',
    }
  }

  function createShiftFromOrder(order: CleaningOrder): { success: boolean; message: string } {
    if (order.status === 'peruttu') {
      return { success: false, message: 'Peruttua tilausta ei voi muuttaa vuoroksi.' }
    }
    const location = locations.find(item =>
      item.name === order.locationName || item.address === order.address,
    ) ?? {
      id: `order-location-${order.id}`,
      name: order.locationName,
      address: order.address,
      requiredSkill: order.cleaningType,
      familiarWorkerIds: order.preferredWorkerId ? [order.preferredWorkerId] : [],
      area: order.area,
      pets: '',
    }

    const candidate: Shift = {
      id: crypto.randomUUID(),
      date: order.date,
      locationId: location.id,
      start: order.startTime,
      end: toEndTime(order.startTime, order.duration),
      workerId: null,
      status: 'missing',
    }

    let mandatoryPreferenceUnavailable = false
    const preferred = order.preferredWorkerId
      ? snapshot.workers.find(worker => worker.id === order.preferredWorkerId)
      : undefined
    if (preferred) {
      const dayOff = preferred.preferences?.dayOffs.includes(order.date) ?? false
      const preferredIssues = validateAssignment(preferred, candidate, snapshot.shifts, location)
      if (!preferred.sick && !dayOff && !preferredIssues.length) {
        candidate.workerId = preferred.id
        candidate.status = 'resolved'
      } else if (order.preferenceStrength === 'pakollinen') {
        mandatoryPreferenceUnavailable = true
      }
    } else if (order.preferredWorkerId && order.preferenceStrength === 'pakollinen') {
      mandatoryPreferenceUnavailable = true
    }

    if (!candidate.workerId && !mandatoryPreferenceUnavailable) {
      const suggestions = suggestReplacement(candidate, snapshot.workers, [...locations, location], snapshot.shifts)
      if (suggestions.length) {
        candidate.workerId = suggestions[0].worker.id
        candidate.status = 'resolved'
      }
    }

    if (!candidate.workerId) {
      candidate.status = 'missing'
    }

    const nextShifts = [...snapshot.shifts, candidate]
    const nextSnapshot = { workers: snapshot.workers, shifts: nextShifts }
    setSnapshot(nextSnapshot)
    persistSnapshot(nextSnapshot)

    const nextOrders = orders.map(item =>
      item.id === order.id
        ? { ...item, status: 'vuoroitettu' as const, linkedShiftId: candidate.id }
        : item,
    )
    saveOrders(nextOrders)
    commit(snapshot.workers, nextShifts, `${order.number}: vuoro luotiin tilauksesta`, 'Tilauksesta vuoroksi')
    return {
      success: true,
      message: candidate.workerId
        ? `Vuoro luotiin ja osoitettiin ${snapshot.workers.find(worker => worker.id === candidate.workerId)?.name}.`
        : 'Vuoro luotiin tilaan Ei tekijää. Valitse korvaaja suoritustilanteesta.',
    }
  }

  function openShiftFromOrder(shiftId: string) {
    const shift = snapshot.shifts.find(item => item.id === shiftId)
    if (!shift) return
    setSelectedDate(shift.date)
    navigateToPage('schedule')
    setEditing(shift)
  }

  return {
    getOrderAvailability,
    createAutomaticShifts,
    createShiftFromOrder,
    openShiftFromOrder,
  }
}
