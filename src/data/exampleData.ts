import { createSeedWorkers, locations } from './seed'
import { createSeedShifts } from './shifts'
import { getCurrentWeekMonday } from './demoDates'

export function generateExampleData(referenceDate: Date) {
  return {
    today: getCurrentWeekMonday(referenceDate),
    workers: createSeedWorkers(),
    shifts: createSeedShifts(referenceDate),
    locations,
  }
}
