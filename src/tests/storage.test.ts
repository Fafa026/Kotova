import { beforeEach, describe, expect, it } from 'vitest'
import { clearDemoStorage, GUIDED_TASK_EVENTS_KEY } from '../data/storage'

describe('demon nollaus', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('poistaa tehtävätapahtumat ja vanhat tallennusavaimet mutta säilyttää muut tiedot', () => {
    localStorage.setItem(GUIDED_TASK_EVENTS_KEY, '[{"type":"absence-recorded"}]')
    localStorage.setItem('kotova-guided-task-progress', '["report-absence"]')
    localStorage.setItem('kotova-workforce-demo', 'old workers')
    localStorage.setItem('kotova-cleaning-orders', 'old orders')
    localStorage.setItem('kotova-replacement-models', 'old models')
    localStorage.setItem('unrelated', 'keep')

    expect(clearDemoStorage()).toBe(true)
    expect(localStorage.getItem(GUIDED_TASK_EVENTS_KEY)).toBeNull()
    expect(localStorage.getItem('kotova-guided-task-progress')).toBeNull()
    expect(localStorage.getItem('kotova-workforce-demo')).toBeNull()
    expect(localStorage.getItem('kotova-cleaning-orders')).toBeNull()
    expect(localStorage.getItem('kotova-replacement-models')).toBeNull()
    expect(localStorage.getItem('unrelated')).toBe('keep')
  })
})
