// Estää tuplavuorot ja säilyttää menneet sopimusvuorot synkronoinnissa.
import type { CleaningOrder, Location, Shift, Worker } from './types'
import { getContractOccurrences, fitsAllowedVisitTime } from './contracts'
import { suggestReplacement } from './replacement'
import { validateAssignment } from './validation'

export interface GeneratedResult {
  shifts: Shift[]
  warnings: string[]
  createdCount: number
}

function toEndTime(startTime: string, duration: number): string {
  const [h, m] = startTime.split(':').map(Number)
  const total = h * 60 + m + Math.round(duration * 60)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export function generateShiftsForOrder(
  order: CleaningOrder,
  existingShifts: Shift[],
  workers: Worker[],
  locations: Location[],
  horizonEnd: string,
  fromDate?: string,
): GeneratedResult {
  if (order.status !== 'vuoroitettu') {
    return { shifts: existingShifts, warnings: [], createdCount: 0 }
  }

  let dates: string[] = [order.date]
  if (order.orderType === 'sopimus') {
    dates = getContractOccurrences({
      startDate: order.contractStart ?? order.date,
      endDate: order.contractEnd,
      recurrence: order.contractRecurrence ?? 'joka_viikko',
      weekday: order.weekday,
      monthlyDay: order.monthlyDay,
      monthlyRule: order.monthlyRule,
      exceptionDays: order.exceptionDays,
    }, horizonEnd)
  }
  if (fromDate) dates = dates.filter(date => date >= fromDate)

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

  const shifts = existingShifts.map(shift => ({ ...shift }))
  const seriesId = order.seriesId ?? order.id
  const warnings: string[] = []
  let createdCount = 0
  for (const date of dates) {
    if (order.orderType === 'sopimus' && shifts.some(shift => shift.seriesId === seriesId && shift.date === date)) continue
    if (order.orderType === 'kertatilaus' && shifts.some(shift =>
      shift.linkedOrderId === order.id && shift.date === date,
    )) continue

    if (order.allowedWeekdays && order.allowedStartTime && order.allowedEndTime) {
      const visit = fitsAllowedVisitTime(
        date,
        order.startTime,
        order.duration,
        order.allowedWeekdays,
        order.allowedStartTime,
        order.allowedEndTime,
        order.exceptionDays,
      )
      if (!visit.valid) {
        warnings.push(`${order.number}: ${visit.message}`)
        continue
      }
    }

    const candidate: Shift = {
      id: crypto.randomUUID(),
      date,
      locationId: location.id,
      start: order.startTime,
      end: toEndTime(order.startTime, order.duration),
      workerId: null,
      status: 'missing',
      linkedOrderId: order.id,
      seriesId: order.orderType === 'sopimus' ? seriesId : undefined,
    }

    try {
      let mandatoryPreferenceUnavailable = false
      if (order.preferredWorkerId) {
        const preferred = workers.find(worker => worker.id === order.preferredWorkerId)
        if (preferred) {
          const dayOff = preferred.preferences?.dayOffs.includes(date) ?? false
          const issues = validateAssignment(preferred, candidate, shifts, location)
          if (!preferred.sick && !dayOff && !issues.length) {
            candidate.workerId = preferred.id
            candidate.status = 'resolved'
          } else if (order.preferenceStrength === 'pakollinen') {
            warnings.push(`${order.number}: pakollinen toive ei toteudu (${preferred.name}) ${date}`)
            mandatoryPreferenceUnavailable = true
          }
        } else if (order.preferenceStrength === 'pakollinen') {
          warnings.push(`${order.number}: pakollista työntekijää ei löydy ${date}`)
          mandatoryPreferenceUnavailable = true
        }
      }

      if (!candidate.workerId && !mandatoryPreferenceUnavailable) {
        const suggestions = suggestReplacement(candidate, workers, [...locations, location], shifts)
        if (suggestions.length) {
          candidate.workerId = suggestions[0].worker.id
          candidate.status = 'resolved'
        } else {
          candidate.status = 'missing'
          warnings.push(`${order.number}: sopivaa tekijää ei löydy ${date}`)
        }
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Tuntematon tarkistusvirhe'
      warnings.push(`${order.number}: vuoron tarkistus epäonnistui ${date}: ${detail}`)
      continue
    }

    shifts.push(candidate)
    createdCount++
  }
  return { shifts, warnings, createdCount }
}

export function syncFutureContractShifts(
  order: CleaningOrder,
  existingShifts: Shift[],
  workers: Worker[],
  locations: Location[],
  today: string,
  horizonEnd: string,
): GeneratedResult {
  const seriesId = order.seriesId ?? order.id
  const preservedShifts = existingShifts.filter(shift =>
    shift.seriesId !== seriesId || shift.date < today,
  )
  return generateShiftsForOrder(order, preservedShifts, workers, locations, horizonEnd, today)
}
