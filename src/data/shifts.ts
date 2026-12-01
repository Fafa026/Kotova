import type { Shift } from '../domain/types'
import { getCurrentWeekMonday, rebaseSampleDate } from './demoDates'

export const today = getCurrentWeekMonday(new Date())

const shiftTemplates: Shift[] = [
  { id: 's1', date: '2026-11-29', locationId: 'aino', start: '07:30', end: '10:00', workerId: 'liisa', status: 'normal' },
  { id: 's2', date: '2026-11-29', locationId: 'matti', start: '07:00', end: '10:30', workerId: 'aisha', status: 'normal' },
  { id: 's3', date: '2026-11-29', locationId: 'laura', start: '08:00', end: '18:00', workerId: null, status: 'missing' },
  { id: 's4', date: '2026-11-29', locationId: 'olli', start: '11:00', end: '14:00', workerId: 'sami', status: 'normal' },
  { id: 's5', date: '2026-11-29', locationId: 'sanna', start: '13:00', end: '16:00', workerId: 'venla', status: 'normal' },
  { id: 's6', date: '2026-11-29', locationId: 'henna', start: '16:00', end: '19:00', workerId: null, status: 'missing' },
  { id: 's7', date: '2026-11-30', locationId: 'aino', start: '08:00', end: '11:00', workerId: 'oona', status: 'normal' },
  { id: 's8', date: '2026-11-30', locationId: 'matti', start: '10:00', end: '13:00', workerId: 'venla', status: 'normal' },
  { id: 's9', date: '2026-12-01', locationId: 'laura', start: '07:30', end: '12:00', workerId: 'mikko', status: 'normal' },
  { id: 's10', date: '2026-12-01', locationId: 'sanna', start: '12:30', end: '16:30', workerId: 'aisha', status: 'normal' },
  { id: 's11', date: '2026-12-02', locationId: 'olli', start: '08:00', end: '12:00', workerId: 'sami', status: 'normal' },
  { id: 's12', date: '2026-12-02', locationId: 'henna', start: '12:30', end: '17:30', workerId: 'emma', status: 'normal' },
  { id: 's13', date: '2026-12-03', locationId: 'aino', start: '08:00', end: '12:30', workerId: 'liisa', status: 'normal' },
  { id: 's14', date: '2026-12-03', locationId: 'matti', start: '13:00', end: '16:30', workerId: 'aisha', status: 'normal' },
  { id: 's15', date: '2026-12-04', locationId: 'laura', start: '09:00', end: '14:00', workerId: 'jani', status: 'normal' },
  { id: 's16', date: '2026-12-04', locationId: 'sanna', start: '14:30', end: '18:30', workerId: 'venla', status: 'normal' },
  { id: 's17', date: '2026-11-23', locationId: 'aino', start: '08:00', end: '12:00', workerId: 'liisa', status: 'normal' },
  { id: 's18', date: '2026-11-24', locationId: 'matti', start: '09:00', end: '12:30', workerId: 'aisha', status: 'normal' },
  { id: 's19', date: '2026-11-25', locationId: 'laura', start: '10:00', end: '15:00', workerId: 'mikko', status: 'normal' },
  { id: 's20', date: '2026-11-26', locationId: 'olli', start: '08:30', end: '12:30', workerId: 'sami', status: 'normal' },
  { id: 's21', date: '2026-12-07', locationId: 'sanna', start: '08:00', end: '12:00', workerId: 'venla', status: 'normal' },
  { id: 's22', date: '2026-12-08', locationId: 'henna', start: '09:00', end: '14:00', workerId: 'emma', status: 'normal' },
  { id: 's23', date: '2026-12-09', locationId: 'aino', start: '08:00', end: '12:00', workerId: 'liisa', status: 'normal' },
  { id: 's24', date: '2026-12-10', locationId: 'laura', start: '13:00', end: '17:00', workerId: null, status: 'missing' },
]

export function createSeedShifts(referenceDate: Date): Shift[] {
  return shiftTemplates.map(shift => ({
    ...shift,
    date: rebaseSampleDate(shift.date, referenceDate),
  }))
}

export const seedShifts = createSeedShifts(new Date())
