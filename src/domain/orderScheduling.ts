// Päivittää tulevat sopimusvuorot vain, kun vuoroitukseen vaikuttavat tiedot muuttuvat.
import type { CleaningOrder, Location, Shift, Worker } from './types'
import { generateShiftsForOrder, syncFutureContractShifts } from './shiftGeneration'
import type { GeneratedResult } from './shiftGeneration'

const contractScheduleFields: (keyof CleaningOrder)[] = [
  'date',
  'startTime',
  'duration',
  'locationName',
  'address',
  'cleaningType',
  'preferredWorkerId',
  'preferenceStrength',
  'orderType',
  'contractRecurrence',
  'weekday',
  'monthlyDay',
  'monthlyRule',
  'contractStart',
  'contractEnd',
  'allowedWeekdays',
  'allowedStartTime',
  'allowedEndTime',
  'exceptionDays',
  'seriesId',
]

function sameValue(left: unknown, right: unknown): boolean {
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((value, index) => value === right[index])
  }
  return left === right
}

function contractScheduleChanged(previous: CleaningOrder, next: CleaningOrder): boolean {
  return contractScheduleFields.some(field => !sameValue(previous[field], next[field]))
}

export function scheduleOrderSave(
  previous: CleaningOrder | undefined,
  order: CleaningOrder,
  shifts: Shift[],
  workers: Worker[],
  locations: Location[],
  today: string,
  horizonEnd: string,
): GeneratedResult | null {
  if (order.status !== 'vuoroitettu') return null

  if (previous?.status === 'vuoroitettu') {
    if (order.orderType !== 'sopimus' || !contractScheduleChanged(previous, order)) return null
    return syncFutureContractShifts(order, shifts, workers, locations, today, horizonEnd)
  }

  return generateShiftsForOrder(order, shifts, workers, locations, horizonEnd, today)
}
