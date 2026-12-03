import type { Shift } from '../domain/types'
import { getCurrentWeekMonday, rebaseSampleDate } from './demoDates'
import { areas, createSeedWorkers, locations } from './seed'

export const today = getCurrentWeekMonday(new Date())

const shiftTemplates: Shift[] = [
  { id: 's1', date: '2026-11-29', locationId: 'aino', start: '09:00', end: '11:30', workerId: 'liisa', status: 'normal' },
  { id: 's3', date: '2026-11-29', locationId: 'henna', start: '10:00', end: '13:00', workerId: null, status: 'missing' },
  { id: 's4', date: '2026-11-29', locationId: 'olli', start: '08:00', end: '10:30', workerId: 'sami', status: 'normal' },
  { id: 's6', date: '2026-11-29', locationId: 'aino', start: '10:00', end: '13:00', workerId: null, status: 'missing' },
  { id: 's24', date: '2026-12-09', locationId: 'laura', start: '13:00', end: '16:00', workerId: null, status: 'missing' },
]

export function createSeedShifts(referenceDate: Date): Shift[] {
  const shifts: Shift[] = shiftTemplates.map(shift => ({
    ...shift,
    date: rebaseSampleDate(shift.date, referenceDate),
  }))
  const workers = createSeedWorkers()
  const monday = getCurrentWeekMonday(referenceDate)

  function addDays(date: string, days: number) {
    const value = new Date(`${date}T12:00:00`)
    value.setDate(value.getDate() + days)
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
  }

  function minutes(time: string) {
    const [hours, mins] = time.split(':').map(Number)
    return hours * 60 + mins
  }

  function timeLabel(total: number) {
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
  }

  function durationHours(shift: Shift) {
    return (minutes(shift.end) - minutes(shift.start)) / 60
  }

  for (let week = 0; week < 2; week++) {
    const weekMonday = addDays(monday, week * 7)
    for (const [workerIndex, worker] of workers.entries()) {
      const currentWeekShifts = shifts.filter(shift =>
        shift.workerId === worker.id &&
        shift.date >= weekMonday &&
        shift.date <= addDays(weekMonday, 6),
      )
      const targetHours = worker.weeklyTarget ?? 30
      let totalHours = currentWeekShifts.reduce((sum, shift) => sum + durationHours(shift), 0)
      let shiftIndex = 0
      const firstDay = (workerIndex * 3 + week * 2) % 7
      for (let dayOffset = 0; dayOffset < 7 && totalHours < targetHours; dayOffset++) {
        const day = (firstDay + dayOffset) % 7
        const date = addDays(weekMonday, day)
        const weekday = new Date(`${date}T12:00:00`).getDay() || 7
        if (!worker.workDays?.includes(weekday)) continue
        if (worker.reserveWeekday === weekday) continue

        const windowStart = minutes(worker.workWindow?.start ?? '08:00')
        const windowEnd = minutes(worker.workWindow?.end ?? '16:00')
        let dailyHours = shifts
          .filter(shift => shift.workerId === worker.id && shift.date === date)
          .reduce((sum, shift) => sum + durationHours(shift), 0)
        while (dailyHours < 7.5 && totalHours < targetHours) {
          const wantedMinutes = Math.floor(Math.min(4, 7.5 - dailyHours, targetHours - totalHours) * 2) * 30
          if (wantedMinutes < 120) break
          let start: number | null = null
          let durationMinutes = 0
          for (let candidateStart = windowStart; candidateStart + durationMinutes <= windowEnd; candidateStart += 15) {
            const occupied = shifts.some(existing => {
              if (existing.date !== date || existing.workerId !== worker.id) return false
              return minutes(existing.start) - 15 < candidateStart + 120 && candidateStart < minutes(existing.end) + 15
            })
            if (occupied) continue

            const nextBlockStart = shifts
              .filter(existing => existing.date === date && existing.workerId === worker.id && minutes(existing.start) > candidateStart)
              .reduce((earliest, existing) => Math.min(earliest, minutes(existing.start)), windowEnd + 15)
            const freeMinutes = Math.min(windowEnd, nextBlockStart - 15) - candidateStart
            if (freeMinutes < 120) continue
            durationMinutes = Math.min(wantedMinutes, Math.floor(freeMinutes / 30) * 30)
            const leftover = freeMinutes - durationMinutes
            if (freeMinutes >= 255 && leftover > 0 && leftover < 120) {
              durationMinutes = Math.floor((freeMinutes - 15 - 120) / 30) * 30
            }
            if (durationMinutes < 120) continue
            start = candidateStart
            break
          }
          if (start === null) break

          const areaLocations = locations.filter(location =>
            location.regionName === worker.homeArea &&
            worker.skills.includes(location.requiredSkill),
          )
          const compatibleLocations = areaLocations.length
            ? areaLocations
            : locations.filter(location => worker.skills.includes(location.requiredSkill))
          if (!compatibleLocations.length) break
          const locationIndex = (workerIndex * 7 + week * 5 + day + shiftIndex) % compatibleLocations.length
          const location = compatibleLocations[locationIndex]
          shifts.push({
            id: `generated-${worker.id}-${week}-${day}-${shiftIndex}`,
            date,
            locationId: location.id,
            start: timeLabel(start),
            end: timeLabel(start + durationMinutes),
            workerId: worker.id,
            status: 'normal',
          })
          const addedHours = durationMinutes / 60
          dailyHours += addedHours
          totalHours += addedHours
          shiftIndex++
        }
      }
    }
  }

  for (let week = 0; week < 2; week++) {
    const weekMonday = addDays(monday, week * 7)
    for (const [areaIndex, area] of areas.entries()) {
      const alreadyOpen = shifts.some(shift => {
        if (shift.status !== 'missing' || shift.date < weekMonday || shift.date > addDays(weekMonday, 6)) return false
        return locations.find(location => location.id === shift.locationId)?.regionName === area.area
      })
      if (alreadyOpen) continue

      const suitableLocation = locations.find(location => location.regionName === area.area)
      if (!suitableLocation) continue
      const durationMinutes = (suitableLocation.duration ?? 3) * 60
      for (let dayOffset = 0; dayOffset < 4; dayOffset++) {
        const weekday = ((areaIndex + dayOffset) % 4) + 1
        const availableSubstitutes = workers.filter(worker =>
          worker.role === 'kiertava_sijainen' &&
          worker.reserveWeekday === weekday &&
          !worker.sick &&
          worker.workDays?.includes(weekday) &&
          minutes(worker.workWindow?.start ?? '08:00') <= 600 &&
          minutes(worker.workWindow?.end ?? '16:00') >= 600 + durationMinutes &&
          !shifts.some(shift =>
            shift.workerId === worker.id &&
            shift.date === addDays(weekMonday, weekday - 1) &&
            minutes(shift.start) < 600 + durationMinutes &&
            600 < minutes(shift.end),
          ),
        )
        if (availableSubstitutes.length < 3) continue
        shifts.push({
          id: `open-${week}-${areaIndex}`,
          date: addDays(weekMonday, weekday - 1),
          locationId: suitableLocation.id,
          start: '10:00',
          end: timeLabel(600 + durationMinutes),
          workerId: null,
          status: 'missing',
        })
        break
      }
    }
  }

  return shifts
}

export const seedShifts = createSeedShifts(new Date())
