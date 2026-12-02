// Tarkistaa päällekkäisyydet, osaamisen, päivän työajan ja vuorojen lepoajan.
import type { Location, Shift, Skill, Worker } from './types'

export interface ValidationIssue {
  type: 'overlap' | 'skill' | 'hours' | 'rest'
  message: string
}

export function minutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export function duration(shift: Shift): number {
  return (minutes(shift.end) - minutes(shift.start)) / 60
}

export function hasSkill(worker: Worker, skill: Skill): boolean {
  return worker.skills.includes(skill)
}

export function dailyHours(workerId: string, shifts: Shift[], date: string, excludeShiftId?: string): number {
  return shifts
    .filter(shift => shift.date === date && shift.workerId === workerId && shift.id !== excludeShiftId)
    .reduce((sum, shift) => sum + duration(shift), 0)
}

export function validateAssignment(
  worker: Worker,
  candidate: Shift,
  shifts: Shift[],
  location: Location,
): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const others = shifts.filter(shift => shift.id !== candidate.id && shift.workerId === worker.id && shift.date === candidate.date)

  if (others.some(shift => minutes(candidate.start) < minutes(shift.end) && minutes(shift.start) < minutes(candidate.end))) {
    issues.push({ type: 'overlap', message: 'Työntekijällä on päällekkäinen vuoro.' })
  }

  if (!hasSkill(worker, location.requiredSkill)) {
    issues.push({ type: 'skill', message: `Puutteellinen osaaminen: vaaditaan ${location.requiredSkill}.` })
  }

  if (dailyHours(worker.id, shifts, candidate.date, candidate.id) + duration(candidate) > 8) {
    issues.push({ type: 'hours', message: 'Päivittäinen työtuntiraja 8 tuntia ylittyisi.' })
  }

  const candidateStart = new Date(`${candidate.date}T${candidate.start}:00`)
  const restConflict = shifts.some(shift => {
    if (shift.id === candidate.id || shift.workerId !== worker.id) return false
    const shiftEnd = new Date(`${shift.date}T${shift.end}:00`)
    const hours = (candidateStart.getTime() - shiftEnd.getTime()) / 3_600_000
    return hours >= 0 && hours < 11
  })
  if (restConflict) {
    issues.push({ type: 'rest', message: 'Vuorojen välille ei jää vähintään 11 tunnin lepoaikaa.' })
  }
  return issues
}
