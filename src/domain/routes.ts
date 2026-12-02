export type AppPage = 'schedule' | 'workers' | 'orders' | 'areas' | 'settings' | 'preferences' | 'weekly'

const pageHashes: Record<AppPage, string> = {
  schedule: '#/',
  workers: '#/workers',
  orders: '#/orders',
  areas: '#/areas',
  settings: '#/settings',
  preferences: '#/preferences',
  weekly: '#/weekly',
}

export function pageFromHash(hash: string): AppPage {
  const page = Object.entries(pageHashes).find(([, value]) => value === hash)?.[0]
  return page === 'workers' || page === 'orders' || page === 'areas' || page === 'settings' || page === 'preferences' || page === 'weekly' ? page : 'schedule'
}

export function hashForPage(page: AppPage): string {
  return pageHashes[page]
}
