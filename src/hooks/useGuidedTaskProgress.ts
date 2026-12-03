import { useEffect, useMemo, useRef, useState } from 'react'
import { GUIDED_TASK_IDS, guidedTasks } from '../data/guidedTasks'
import { clearGuidedTaskEvents, loadGuidedTaskEvents, saveGuidedTaskEvents } from '../data/guidedTaskProgress'
import { calculateGuidedTaskProgress, type GuidedTaskEvent } from '../domain/guidedTaskProgress'

export function useGuidedTaskProgress() {
  const [events, setEvents] = useState<GuidedTaskEvent[]>(loadGuidedTaskEvents)
  const [notifications, setNotifications] = useState<{ id: number; message: string }[]>([])
  const nextNotificationId = useRef(0)
  const progress = useMemo(() => calculateGuidedTaskProgress(events), [events])

  useEffect(() => {
    if (!notifications.length) return
    const timeout = window.setTimeout(() => setNotifications(current => current.slice(1)), 3500)
    return () => window.clearTimeout(timeout)
  }, [notifications])

  function recordEvent(event: GuidedTaskEvent) {
    const currentStatuses = calculateGuidedTaskProgress(events)
    const isComplete = (taskId: string) => currentStatuses.some(status => status.id === taskId && status.completed)
    if (event.type === 'absence-recorded' && isComplete(GUIDED_TASK_IDS.absence)) return
    if ((event.type === 'model-changed' || event.type === 'score-slider-moved') &&
      isComplete(GUIDED_TASK_IDS.compareModels)) return
    if (event.type === 'search-results-found' && isComplete(GUIDED_TASK_IDS.searchData)) return
    if (event.type === 'open-shift-assigned') {
      if (isComplete(GUIDED_TASK_IDS.assignFiveWorkers)) return
      if (events.some(item => item.type === 'open-shift-assigned' && item.shiftId === event.shiftId)) return
    }

    const updatedEvents = [...events, event]
    const nextStatuses = calculateGuidedTaskProgress(updatedEvents)
    setEvents(updatedEvents)
    saveGuidedTaskEvents(updatedEvents)
    const completedTaskIds = new Set(currentStatuses.filter(status => status.completed).map(status => status.id))
    const newlyCompleted = nextStatuses.filter(status => status.completed && !completedTaskIds.has(status.id))
    if (newlyCompleted.length) {
      setNotifications(current => [
        ...current,
        ...newlyCompleted.map(status => ({
          id: ++nextNotificationId.current,
          message: `Tehtävä ${guidedTasks.find(task => task.id === status.id)?.number} suoritettu.`,
        })),
      ])
    }
  }

  function resetProgress() {
    clearGuidedTaskEvents()
    setEvents([])
    setNotifications([])
  }

  return { progress, notifications, recordEvent, resetProgress }
}
