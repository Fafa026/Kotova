import type { Location, Worker } from './types'

export interface DemoSearchResults {
  workers: Worker[]
  locations: Location[]
}

export function searchDemoData(
  query: string,
  workers: readonly Worker[],
  locations: readonly Location[],
): DemoSearchResults | null {
  const normalizedQuery = query.trim().toLocaleLowerCase('fi')
  if (!normalizedQuery) return null

  return {
    workers: workers.filter(worker =>
      `${worker.name} ${worker.postalCode ?? ''} ${worker.homeArea ?? ''}`
        .toLocaleLowerCase('fi').includes(normalizedQuery),
    ),
    locations: locations.filter(location =>
      `${location.customerName ?? ''} ${location.name} ${location.address} ${location.postalCode ?? ''} ${location.regionName ?? ''}`
        .toLocaleLowerCase('fi').includes(normalizedQuery),
    ),
  }
}
