import type { FormEvent } from 'react'
import type { DemoSnapshot, Location, Shift, Worker, WorkerPreferences } from '../domain/types'
import { validateAssignment } from '../domain/validation'

interface ScheduleActionsOptions {
  snapshot: DemoSnapshot
  selectedDate: string
  editing: Shift | null
  isNew: boolean
  locations: Location[]
  setEditing: (shift: Shift | null) => void
  setIsNew: (isNew: boolean) => void
  setValidationMessage: (message: string) => void
  commit: (workers: Worker[], shifts: Shift[], message: string, reason: string) => void
}

export function createScheduleActions({
  snapshot,
  selectedDate,
  editing,
  isNew,
  locations,
  setEditing,
  setIsNew,
  setValidationMessage,
  commit,
}: ScheduleActionsOptions) {
  function markSick(workerId: string) {
    const worker = snapshot.workers.find(item => item.id === workerId)!
    const affected = snapshot.shifts.filter(shift => shift.workerId === workerId && shift.date === selectedDate)
    const nextWorkers = snapshot.workers.map(item => item.id === workerId ? { ...item, sick: true } : item)
    const nextShifts = snapshot.shifts.map(shift =>
      affected.some(item => item.id === shift.id) ? { ...shift, status: 'missing' as const, workerId: null } : shift,
    )
    commit(nextWorkers, nextShifts, `${worker.name} merkitty sairaaksi`, 'Sairastuminen tänään')
  }

  function acceptReplacement(shift: Shift, worker: Worker) {
    const location = locations.find(item => item.id === shift.locationId)!
    const issues = validateAssignment(worker, shift, snapshot.shifts, location)
    if (issues.length) {
      setValidationMessage(issues.map(issue => issue.message).join(' '))
      return
    }
    setValidationMessage('')
    const nextShifts = snapshot.shifts.map(item =>
      item.id === shift.id ? { ...item, workerId: worker.id, status: 'resolved' as const } : item,
    )
    commit(snapshot.workers, nextShifts, `${location.name}: ${worker.name} hyväksyttiin`, 'Sairastumisen korvaus')
  }

  function markUnhandled(shift: Shift) {
    const nextShifts = snapshot.shifts.map(item => item.id === shift.id ? { ...item, status: 'unhandled' as const } : item)
    commit(snapshot.workers, nextShifts, 'Vuoro merkittiin hoitamattomaksi', 'Korvaajaa ei löytynyt')
  }

  function saveShift(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing) return
    const form = new FormData(event.currentTarget)
    const workerId = String(form.get('worker') || '') || null
    const candidate: Shift = {
      ...editing,
      date: String(form.get('date')),
      start: String(form.get('start')),
      end: String(form.get('end')),
      locationId: String(form.get('location')),
      workerId,
      status: workerId ? 'normal' : 'missing',
    }
    if (workerId) {
      const worker = snapshot.workers.find(item => item.id === workerId)!
      const location = locations.find(item => item.id === candidate.locationId)!
      const issues = validateAssignment(worker, candidate, snapshot.shifts, location)
      if (issues.length) {
        setValidationMessage(issues.map(issue => issue.message).join(' '))
        return
      }
    }
    const nextShifts = isNew
      ? [...snapshot.shifts, candidate]
      : snapshot.shifts.map(item => item.id === candidate.id ? candidate : item)
    commit(snapshot.workers, nextShifts, `${locations.find(item => item.id === candidate.locationId)?.name} päivitettiin`, 'Vuoron lisäys tai muokkaus')
    setEditing(null)
    setValidationMessage('')
  }

  function deleteShift(shift: Shift) {
    commit(snapshot.workers, snapshot.shifts.filter(item => item.id !== shift.id), 'Vuoro poistettiin', 'Kohde muutettu')
    setEditing(null)
  }

  function openNew() {
    setIsNew(true)
    setValidationMessage('')
    setEditing({
      id: crypto.randomUUID(),
      date: selectedDate,
      locationId: locations[0].id,
      start: '08:00',
      end: '11:00',
      workerId: snapshot.workers[0].id,
      status: 'normal',
    })
  }

  function openEdit(shift: Shift) {
    setIsNew(false)
    setValidationMessage('')
    setEditing({ ...shift })
  }

  function updatePreferences(workerId: string, preferences: WorkerPreferences) {
    const nextWorkers = snapshot.workers.map(worker =>
      worker.id === workerId ? { ...worker, preferences } : worker,
    )
    commit(nextWorkers, snapshot.shifts, 'Työvuorotoiveita päivitettiin', 'Työntekijän oma toive')
  }

  return {
    markSick,
    acceptReplacement,
    markUnhandled,
    saveShift,
    deleteShift,
    openNew,
    openEdit,
    updatePreferences,
  }
}
