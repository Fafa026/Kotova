import type { CleaningOrder, DemoSnapshot, Shift, Worker } from '../domain/types'

export const STORAGE_VERSION = 1
export const DEMO_STORAGE_KEYS = {
  workforce: 'kotova-workforce-demo',
  orders: 'kotova-cleaning-orders',
  guideDismissed: 'kotova-demo-guide-dismissed',
} as const

export interface LoadResult<T> {
  data: T
  recovered: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string')
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every(item => typeof item === 'number' && Number.isFinite(item))
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function isTime(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

function isWorker(value: unknown): value is Worker {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string' ||
    typeof value.initials !== 'string' || typeof value.sick !== 'boolean' ||
    !isStringArray(value.skills) ||
    !value.skills.every(skill => ['perussiivous', 'ikkunanpesu', 'lattiahoito', 'rakennussiivous', 'hygieniasiivous'].includes(skill))) {
    return false
  }
  const preferences = value.preferences
  return preferences === undefined || (
    isRecord(preferences) &&
    (preferences.preferredTime === 'aamu' || preferences.preferredTime === 'ilta' || preferences.preferredTime === 'joustava') &&
    isStringArray(preferences.dayOffs) &&
    typeof preferences.note === 'string'
  )
}

function isShift(value: unknown): value is Shift {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    isDate(value.date) &&
    typeof value.locationId === 'string' &&
    isTime(value.start) &&
    isTime(value.end) &&
    (typeof value.workerId === 'string' || value.workerId === null) &&
    (value.status === 'normal' || value.status === 'missing' || value.status === 'resolved' || value.status === 'unhandled') &&
    (value.note === undefined || typeof value.note === 'string') &&
    (value.linkedOrderId === undefined || typeof value.linkedOrderId === 'string') &&
    (value.seriesId === undefined || typeof value.seriesId === 'string')
}

export function isDemoSnapshot(value: unknown): value is DemoSnapshot {
  return isRecord(value) &&
    Array.isArray(value.workers) && value.workers.every(isWorker) &&
    Array.isArray(value.shifts) && value.shifts.every(isShift)
}

function isCleaningOrder(value: unknown): value is CleaningOrder {
  if (!isRecord(value)) return false
  return typeof value.id === 'string' &&
    typeof value.number === 'string' &&
    typeof value.customerName === 'string' &&
    typeof value.locationName === 'string' &&
    typeof value.address === 'string' &&
    (value.cleaningType === 'perussiivous' || value.cleaningType === 'ikkunanpesu' ||
      value.cleaningType === 'lattiahoito' || value.cleaningType === 'rakennussiivous' ||
      value.cleaningType === 'hygieniasiivous') &&
    typeof value.description === 'string' &&
    isStringArray(value.tasks) &&
    typeof value.area === 'number' &&
    typeof value.duration === 'number' &&
    isDate(value.date) &&
    isTime(value.startTime) &&
    (value.recurrence === 'kertaluonteinen' || value.recurrence === 'viikoittain' || value.recurrence === 'kuukausittain') &&
    (typeof value.preferredWorkerId === 'string' || value.preferredWorkerId === null) &&
    (value.preferenceStrength === 'toive' || value.preferenceStrength === 'pakollinen') &&
    typeof value.specialInstructions === 'string' &&
    (value.status === 'uusi' || value.status === 'vahvistettu' || value.status === 'vuoroitettu' || value.status === 'tehty' || value.status === 'peruttu') &&
    (typeof value.linkedShiftId === 'string' || value.linkedShiftId === null) &&
    (value.orderType === undefined || value.orderType === 'kertatilaus' || value.orderType === 'sopimus') &&
    (value.contractRecurrence === undefined || value.contractRecurrence === 'joka_viikko' ||
      value.contractRecurrence === 'joka_toinen_viikko' || value.contractRecurrence === 'kuukausittain') &&
    (value.weekday === undefined || (typeof value.weekday === 'number' && Number.isInteger(value.weekday))) &&
    (value.monthlyDay === undefined || (typeof value.monthlyDay === 'number' && Number.isInteger(value.monthlyDay))) &&
    (value.monthlyRule === undefined || value.monthlyRule === 'paiva' ||
      value.monthlyRule === 'ensimmainen_maanantai' || value.monthlyRule === 'viimeinen_paiva') &&
    (value.contractStart === undefined || isDate(value.contractStart)) &&
    (value.contractEnd === undefined || isDate(value.contractEnd)) &&
    (value.allowedWeekdays === undefined || isNumberArray(value.allowedWeekdays)) &&
    (value.allowedStartTime === undefined || isTime(value.allowedStartTime)) &&
    (value.allowedEndTime === undefined || isTime(value.allowedEndTime)) &&
    (value.allowedText === undefined || typeof value.allowedText === 'string') &&
    (value.accessInstructions === undefined || typeof value.accessInstructions === 'string') &&
    (value.exceptionDays === undefined || (isStringArray(value.exceptionDays) && value.exceptionDays.every(isDate))) &&
    (value.seriesId === undefined || typeof value.seriesId === 'string')
}

export function isCleaningOrderList(value: unknown): value is CleaningOrder[] {
  return Array.isArray(value) && value.every(isCleaningOrder)
}

export function loadDemo<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
): LoadResult<T> {
  try {
    const saved = localStorage.getItem(key)
    if (saved === null) return { data: fallback, recovered: false }

    const parsed: unknown = JSON.parse(saved)
    if (
      isRecord(parsed) &&
      parsed.version === STORAGE_VERSION &&
      isValid(parsed.data)
    ) {
      return { data: parsed.data, recovered: false }
    }
    return { data: fallback, recovered: true }
  } catch {
    return { data: fallback, recovered: true }
  }
}

export function saveDemo<T>(key: string, data: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify({ version: STORAGE_VERSION, data }))
    return true
  } catch {
    return false
  }
}

export function clearDemoStorage(): boolean {
  try {
    Object.values(DEMO_STORAGE_KEYS).forEach(key => localStorage.removeItem(key))
    return true
  } catch {
    return false
  }
}
