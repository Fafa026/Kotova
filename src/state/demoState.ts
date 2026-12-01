import type { ChangeLogEntry, DemoSnapshot } from '../domain/types'

export interface DemoState {
  snapshot: DemoSnapshot
  log: ChangeLogEntry[]
}

export function undoLastChange(state: DemoState): DemoState {
  const entry = state.log[0]
  if (!entry) return state
  return {
    snapshot: structuredClone(entry.snapshot),
    log: state.log.slice(1),
  }
}
