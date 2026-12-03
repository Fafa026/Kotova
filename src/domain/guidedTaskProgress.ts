import { GUIDED_TASK_IDS, guidedTasks } from '../data/guidedTasks'

export type GuidedTaskEvent =
  | { type: 'absence-recorded' }
  | { type: 'open-shift-assigned'; shiftId: string; workerId: string }
  | { type: 'model-changed' }
  | { type: 'score-slider-moved' }
  | { type: 'search-results-found'; resultCount: number }

export interface GuidedTaskStatus {
  id: string
  completed: boolean
  count?: number
}

export function calculateGuidedTaskProgress(events: readonly GuidedTaskEvent[]): GuidedTaskStatus[] {
  const assignedShiftIds = new Set<string>()
  const assignedWorkerIds = new Set<string>()

  for (const event of events) {
    if (event.type !== 'open-shift-assigned' || assignedShiftIds.has(event.shiftId)) continue
    assignedShiftIds.add(event.shiftId)
    assignedWorkerIds.add(event.workerId)
  }

  const hasAbsence = events.some(event => event.type === 'absence-recorded')
  const hasAssignment = events.some(event => event.type === 'open-shift-assigned')
  const hasModelComparison = events.some(event =>
    event.type === 'model-changed' || event.type === 'score-slider-moved',
  )
  const hasSearchResult = events.some(event =>
    event.type === 'search-results-found' && event.resultCount > 0,
  )

  return guidedTasks.map(task => {
    if (task.id === GUIDED_TASK_IDS.absence) return { id: task.id, completed: hasAbsence }
    if (task.id === GUIDED_TASK_IDS.findSubstitute) return { id: task.id, completed: hasAssignment }
    if (task.id === GUIDED_TASK_IDS.assignFiveWorkers) {
      const count = Math.min(assignedWorkerIds.size, task.targetCount ?? 5)
      return { id: task.id, completed: count >= (task.targetCount ?? 5), count }
    }
    if (task.id === GUIDED_TASK_IDS.compareModels) return { id: task.id, completed: hasModelComparison }
    if (task.id === GUIDED_TASK_IDS.searchData) return { id: task.id, completed: hasSearchResult }
    return { id: task.id, completed: false }
  })
}
