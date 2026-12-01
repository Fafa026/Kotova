export type AppPage = 'schedule' | 'preferences' | 'orders' | 'weekly'

const pageHashes: Record<AppPage, string> = {
  schedule: '#/',
  preferences: '#/preferences',
  orders: '#/orders',
  weekly: '#/weekly',
}

export function pageFromHash(hash: string): AppPage {
  const page = Object.entries(pageHashes).find(([, value]) => value === hash)?.[0]
  return page === 'preferences' || page === 'orders' || page === 'weekly' ? page : 'schedule'
}

export function hashForPage(page: AppPage): string {
  return pageHashes[page]
}
