import { locations } from '../data/seed'
import { generateExampleData } from '../data/exampleData'
import { DEMO_STORAGE_KEYS, isCleaningOrderList, isDemoSnapshot, loadDemo, saveDemo } from '../data/storage'
import type { CleaningOrder, DemoSnapshot } from '../domain/types'

export const STORAGE_KEY = DEMO_STORAGE_KEYS.workforce
export const ORDERS_KEY = DEMO_STORAGE_KEYS.orders

function isStoredSnapshot(value: unknown): value is DemoSnapshot {
  return isDemoSnapshot(value) &&
    value.shifts.every(shift =>
      locations.some(location => location.id === shift.locationId) &&
      (shift.workerId === null || value.workers.some(worker => worker.id === shift.workerId)),
    )
}

interface InitialDemoState {
  snapshot: DemoSnapshot
  orders: CleaningOrder[]
  notice: string
}

export function initialDemoState(seed: ReturnType<typeof generateExampleData>): InitialDemoState {
  const defaultSnapshot = { workers: seed.workers, shifts: seed.shifts }
  const snapshotResult = loadDemo(STORAGE_KEY, defaultSnapshot, isStoredSnapshot)
  const ordersResult = loadDemo(ORDERS_KEY, seed.orders, isCleaningOrderList)
  const legacyLocations: Record<string, string> = {
    kuutio: 'aino',
    pikkupolku: 'matti',
    aalto: 'laura',
    metsola: 'olli',
    ranta: 'sanna',
    portti: 'henna',
  }
  const snapshot = {
    workers: snapshotResult.data.workers.map(worker => {
      const seedWorker = seed.workers.find(seed => seed.id === worker.id)
      return { ...seedWorker, ...worker, preferences: worker.preferences ?? seedWorker?.preferences }
    }),
    shifts: snapshotResult.data.shifts.map(shift => ({
      ...shift,
      locationId: legacyLocations[shift.locationId] ?? shift.locationId,
    })),
  }
  const recovered = snapshotResult.recovered || ordersResult.recovered
  const storageAvailable = (!snapshotResult.recovered || saveDemo(STORAGE_KEY, defaultSnapshot)) &&
    (!ordersResult.recovered || saveDemo(ORDERS_KEY, seed.orders))
  const notice = recovered
    ? storageAvailable
      ? 'Tallennettu demodata oli virheellinen tai vanhentunut. Esimerkkidata palautettiin.'
      : 'Tallennettu demodata oli virheellinen tai vanhentunut. Esimerkkidata palautettiin, mutta selaintallennus ei ole käytettävissä.'
    : ''
  return { snapshot, orders: ordersResult.data, notice }
}

export function copySnapshot(snapshot: DemoSnapshot): DemoSnapshot {
  return { workers: structuredClone(snapshot.workers), shifts: structuredClone(snapshot.shifts) }
}

export function shouldShowDemoGuide(): boolean {
  try {
    return localStorage.getItem(DEMO_STORAGE_KEYS.guideDismissed) !== 'true'
  } catch {
    return true
  }
}
