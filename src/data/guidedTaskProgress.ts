import type { GuidedTaskEvent } from '../domain/guidedTaskProgress'
import { GUIDED_TASK_EVENTS_KEY } from './storage'

type StorageApi = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

let sessionEvents: GuidedTaskEvent[] = []

function browserStorage(): StorageApi | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isGuidedTaskEvent(value: unknown): value is GuidedTaskEvent {
  if (!isRecord(value) || typeof value.type !== 'string') return false

  switch (value.type) {
    case 'absence-recorded':
    case 'model-changed':
    case 'score-slider-moved':
      return true
    case 'open-shift-assigned':
      return typeof value.shiftId === 'string' && value.shiftId.length > 0 &&
        typeof value.workerId === 'string' && value.workerId.length > 0
    case 'search-results-found':
      return typeof value.resultCount === 'number' && Number.isFinite(value.resultCount) &&
        Number.isInteger(value.resultCount) && value.resultCount > 0
    default:
      return false
  }
}

export function loadGuidedTaskEvents(storage = browserStorage()): GuidedTaskEvent[] {
  if (!storage) return sessionEvents
  let saved: string | null
  try {
    saved = storage.getItem(GUIDED_TASK_EVENTS_KEY)
  } catch {
    return sessionEvents
  }
  if (saved === null) return sessionEvents

  let parsed: unknown
  try {
    parsed = JSON.parse(saved)
  } catch {
    sessionEvents = []
    return []
  }
  if (!Array.isArray(parsed) || !parsed.every(isGuidedTaskEvent)) {
    sessionEvents = []
    return []
  }
  sessionEvents = parsed
  return sessionEvents
}

export function saveGuidedTaskEvents(events: readonly GuidedTaskEvent[], storage = browserStorage()): boolean {
  sessionEvents = [...events]
  if (!storage) return false
  try {
    storage.setItem(GUIDED_TASK_EVENTS_KEY, JSON.stringify(sessionEvents))
    return true
  } catch {
    return false
  }
}

export function clearGuidedTaskEvents(storage = browserStorage()): boolean {
  sessionEvents = []
  if (!storage) return false
  try {
    storage.removeItem(GUIDED_TASK_EVENTS_KEY)
    return true
  } catch {
    try {
      storage.setItem(GUIDED_TASK_EVENTS_KEY, '[]')
      return true
    } catch {
      return false
    }
  }
}
