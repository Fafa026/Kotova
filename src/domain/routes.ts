export type AppPage = 'home' | 'schedule' | 'workers' | 'orders' | 'settings'

const pageHashes: Record<AppPage, string> = {
  home: '#/aloitus',
  schedule: '#/',
  workers: '#/workers',
  orders: '#/orders',
  settings: '#/settings',
}

export function pageFromHash(hash: string): AppPage {
  if (!hash) return 'home'
  const page = Object.entries(pageHashes).find(([, value]) => value === hash)?.[0]
  return page === 'home' || page === 'workers' || page === 'orders' || page === 'settings' ? page : 'schedule'
}

export function hashForPage(page: AppPage): string {
  return pageHashes[page]
}
