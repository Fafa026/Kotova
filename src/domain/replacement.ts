// Rajaa kelvolliset työntekijät ja pisteyttää heidät vuoroon sopivuuden perusteella.
import type { Location, Shift, Worker } from './types'
import { dailyHours, validateAssignment } from './validation'

export interface ReplacementSuggestion {
  worker: Worker
  score: number
  reason: string
}

export function suggestReplacement(
  shift: Shift,
  workers: Worker[],
  locations: Location[],
  shifts: Shift[],
): ReplacementSuggestion[] {
  const location = locations.find(item => item.id === shift.locationId)!
  return workers
    .filter(worker => !worker.sick && worker.id !== shift.workerId)
    .map(worker => {
      if (worker.preferences?.dayOffs.includes(shift.date)) return null
      const issues = validateAssignment(worker, shift, shifts, location)
      if (issues.length) return null
      const familiar = location.familiarWorkerIds.includes(worker.id)
      const hours = dailyHours(worker.id, shifts, shift.date)
      const isMorning = shift.start < '12:00'
      const preferenceMatches =
        worker.preferences?.preferredTime === 'joustava' ||
        (worker.preferences?.preferredTime === 'aamu' && isMorning) ||
        (worker.preferences?.preferredTime === 'ilta' && !isMorning)
      const score = (familiar ? 100 : 0) - hours * 5 + (preferenceMatches ? 20 : -20)
      const preferenceText =
        worker.preferences?.preferredTime === 'aamu' ? 'aamutöihin sopiva' :
        worker.preferences?.preferredTime === 'ilta' ? 'iltavuoroihin sopiva' :
        'joustava'
      const reason = `Vapaa vuoronaikana, osaa ${location.requiredSkill}${familiar ? ', tuttu kohteen työntekijä' : ''}, ${hours} h tänään, ${preferenceText}`
      return { worker, score, reason }
    })
    .filter((item): item is ReplacementSuggestion => item !== null)
    .sort((a, b) => b.score - a.score)
}
