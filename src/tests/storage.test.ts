import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearDemoStorage, DEMO_STORAGE_KEYS, loadDemo, saveDemo, STORAGE_VERSION } from '../data/storage'

const isString = (value: unknown): value is string => typeof value === 'string'

describe('versioned demo storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('saves and loads a versioned value', () => {
    expect(saveDemo('test', 'demo')).toBe(true)
    expect(JSON.parse(localStorage.getItem('test') ?? '{}')).toEqual({
      version: STORAGE_VERSION,
      data: 'demo',
    })
    expect(loadDemo('test', 'fallback', isString)).toEqual({ data: 'demo', recovered: false })
  })

  it('recovers the fallback from malformed or obsolete saved data', () => {
    localStorage.setItem('test', '{bad json')
    expect(loadDemo('test', 'fallback', isString)).toEqual({ data: 'fallback', recovered: true })

    localStorage.setItem('test', JSON.stringify({ version: STORAGE_VERSION - 1, data: 'old' }))
    expect(loadDemo('test', 'fallback', isString)).toEqual({ data: 'fallback', recovered: true })
  })

  it('uses the fallback and reports failed writes when storage is unavailable', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('Storage disabled') },
      setItem: () => { throw new Error('Storage disabled') },
    })

    expect(loadDemo('test', 'fallback', isString)).toEqual({ data: 'fallback', recovered: true })
    expect(saveDemo('test', 'demo')).toBe(false)
  })

  it('clears only the application storage keys', () => {
    saveDemo(DEMO_STORAGE_KEYS.workforce, 'workers')
    saveDemo(DEMO_STORAGE_KEYS.orders, 'orders')
    localStorage.setItem('unrelated', 'keep')

    expect(clearDemoStorage()).toBe(true)
    expect(localStorage.getItem(DEMO_STORAGE_KEYS.workforce)).toBeNull()
    expect(localStorage.getItem(DEMO_STORAGE_KEYS.orders)).toBeNull()
    expect(localStorage.getItem('unrelated')).toBe('keep')
  })
})
