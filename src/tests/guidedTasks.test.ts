import { beforeEach, describe, expect, it } from 'vitest'
import { GUIDED_TASK_EVENTS_KEY } from '../data/storage'
import { GUIDED_TASK_IDS, guidedTasks } from '../data/guidedTasks'
import { clearGuidedTaskEvents, loadGuidedTaskEvents, saveGuidedTaskEvents } from '../data/guidedTaskProgress'
import { calculateGuidedTaskProgress, type GuidedTaskEvent } from '../domain/guidedTaskProgress'

function statusFor(events: readonly GuidedTaskEvent[], taskId: string) {
  return calculateGuidedTaskProgress(events).find(status => status.id === taskId)
}

describe('opastetut tehtävät', () => {
  beforeEach(() => {
    clearGuidedTaskEvents(localStorage)
    localStorage.clear()
  })

  it('sisältää viisi tehtävää ilman Alueet-sivuun viittaavia ohjeita', () => {
    expect(guidedTasks).toHaveLength(5)
    for (const task of guidedTasks) {
      expect(task.title.trim()).not.toBe('')
      expect(task.steps.length).toBeGreaterThanOrEqual(2)
      expect(task.steps.length).toBeLessThanOrEqual(3)
      expect(task.destination).toBeTruthy()
      expect(`${task.title} ${task.steps.join(' ')}`).not.toContain('Alueet')
    }
  })

  it('täyttää poissaolotehtävän vain tallennetusta poissaolotapahtumasta', () => {
    expect(statusFor([], GUIDED_TASK_IDS.absence)?.completed).toBe(false)
    expect(statusFor([{ type: 'absence-recorded' }], GUIDED_TASK_IDS.absence)?.completed).toBe(true)
  })

  it('ei täytä vuorotehtäviä ilman onnistunutta avovuoron osoitustapahtumaa', () => {
    const progress = calculateGuidedTaskProgress([])
    expect(progress.find(status => status.id === GUIDED_TASK_IDS.findSubstitute)?.completed).toBe(false)
    expect(progress.find(status => status.id === GUIDED_TASK_IDS.assignFiveWorkers)).toMatchObject({
      completed: false,
      count: 0,
    })
  })

  it('laskee saman työntekijän usean avovuoron osoituksen vain kerran', () => {
    const events: GuidedTaskEvent[] = [
      { type: 'open-shift-assigned', shiftId: 'shift-1', workerId: 'worker-1' },
      { type: 'open-shift-assigned', shiftId: 'shift-2', workerId: 'worker-1' },
    ]
    expect(statusFor(events, GUIDED_TASK_IDS.findSubstitute)?.completed).toBe(true)
    expect(statusFor(events, GUIDED_TASK_IDS.assignFiveWorkers)).toMatchObject({ completed: false, count: 1 })
  })

  it('täyttää viiden työntekijän tehtävän viidellä eri kelvollisella osoituksella', () => {
    const events: GuidedTaskEvent[] = Array.from({ length: 5 }, (_, index) => ({
      type: 'open-shift-assigned',
      shiftId: `shift-${index}`,
      workerId: `worker-${index}`,
    }))
    expect(statusFor(events, GUIDED_TASK_IDS.assignFiveWorkers)).toMatchObject({ completed: true, count: 5 })
  })

  it('täyttää vertailutehtävän sekä mallin vaihdosta että pisteytysliukusäätimestä', () => {
    expect(statusFor([{ type: 'model-changed' }], GUIDED_TASK_IDS.compareModels)?.completed).toBe(true)
    expect(statusFor([{ type: 'score-slider-moved' }], GUIDED_TASK_IDS.compareModels)?.completed).toBe(true)
  })

  it('täyttää hakutehtävän vain, kun tuloksia löytyi', () => {
    expect(statusFor([{ type: 'search-results-found', resultCount: 0 }], GUIDED_TASK_IDS.searchData)?.completed).toBe(false)
    expect(statusFor([{ type: 'search-results-found', resultCount: 1 }], GUIDED_TASK_IDS.searchData)?.completed).toBe(true)
  })

  it('tallentaa tapahtumat, lataa ne uudelleen ja nollaa tehtävät', () => {
    const events: GuidedTaskEvent[] = [{ type: 'absence-recorded' }]
    expect(saveGuidedTaskEvents(events)).toBe(true)
    expect(localStorage.getItem(GUIDED_TASK_EVENTS_KEY)).toContain('absence-recorded')
    expect(loadGuidedTaskEvents()).toEqual(events)
    expect(statusFor(loadGuidedTaskEvents(), GUIDED_TASK_IDS.absence)?.completed).toBe(true)
    expect(clearGuidedTaskEvents()).toBe(true)
    expect(loadGuidedTaskEvents()).toEqual([])
  })

  it('ohittaa virheellisen tallennetun datan ja säilyttää istunnon edistymisen ilman tallennustilaa', () => {
    localStorage.setItem(GUIDED_TASK_EVENTS_KEY, '{broken')
    expect(loadGuidedTaskEvents()).toEqual([])

    const unavailableStorage: Storage = {
      getItem: () => { throw new Error('Storage disabled') },
      setItem: () => { throw new Error('Storage disabled') },
      removeItem: () => { throw new Error('Storage disabled') },
      clear: () => {},
      key: () => null,
      get length() { return 0 },
    }
    const events: GuidedTaskEvent[] = [{ type: 'absence-recorded' }]
    expect(saveGuidedTaskEvents(events, unavailableStorage)).toBe(false)
    expect(loadGuidedTaskEvents(unavailableStorage)).toEqual(events)
    expect(statusFor(loadGuidedTaskEvents(unavailableStorage), GUIDED_TASK_IDS.absence)?.completed).toBe(true)
  })
})
