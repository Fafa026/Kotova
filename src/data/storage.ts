export const GUIDED_TASK_EVENTS_KEY = 'kotova-guided-task-events'

const legacyStorageKeys = [
  'kotova-workforce-demo',
  'kotova-cleaning-orders',
  'kotova-demo-guide-dismissed',
  'kotova-replacement-models',
  'kotova-active-model',
  'kotova-guided-task-progress',
]

export function canAccessLocalStorage(): boolean {
  try {
    localStorage.getItem('')
    return true
  } catch {
    return false
  }
}

export function clearDemoStorage(): boolean {
  try {
    localStorage.removeItem(GUIDED_TASK_EVENTS_KEY)
    legacyStorageKeys.forEach(key => localStorage.removeItem(key))
    return true
  } catch {
    return false
  }
}
