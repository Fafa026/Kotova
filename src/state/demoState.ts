import type { ChangeLogEntry, CleaningOrder, DemoSnapshot } from '../domain/types'

export interface DemoState {
  snapshot: DemoSnapshot
  orders: CleaningOrder[]
  log: ChangeLogEntry[]
}

export function undoLastChange(state: DemoState): DemoState {
  const entry = state.log[0]
  if (!entry) return state
  return {
    snapshot: structuredClone(entry.snapshot),
    orders: structuredClone(entry.orders),
    log: state.log.slice(1),
  }
}
