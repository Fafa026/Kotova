import { estimatedTravelMinutes } from './replacementScoring'
import type { Location, ReplacementModel, Shift, Worker } from './types'

export function hasAssignableWorker(
  shift: Shift,
  workers: readonly Worker[],
  shifts: readonly Shift[],
  locations: readonly Location[],
  model: ReplacementModel,
) {
  const location = locations.find(item => item.id === shift.locationId)
  if (!location) return false
  const weekday = new Date(`${shift.date}T12:00:00`).getDay() || 7
  return workers.some(worker => {
    if (!worker.nearbyAreas?.includes(location.regionName ?? '') || worker.sick || !worker.workDays?.includes(weekday)) return false
    if (worker.workWindow && (shift.start < worker.workWindow.start || shift.end > worker.workWindow.end)) return false
    if (shifts.some(item => item.id !== shift.id && item.workerId === worker.id && item.date === shift.date &&
      item.start < shift.end && shift.start < item.end)) return false
    return estimatedTravelMinutes(worker, location) <= model.maxTravelMinutes
  })
}
