import { useEffect, useState } from 'react'
import { hashForPage, pageFromHash } from '../domain/routes'
import type { AppPage } from '../domain/routes'

export function useHashNavigation() {
  const [activePage, setActivePage] = useState<AppPage>(() => pageFromHash(window.location.hash || '#/'))

  useEffect(() => {
    const syncPage = () => setActivePage(pageFromHash(window.location.hash))
    window.addEventListener('hashchange', syncPage)
    return () => window.removeEventListener('hashchange', syncPage)
  }, [])

  function navigateToPage(page: AppPage) {
    const hash = hashForPage(page)
    if (window.location.hash === hash) {
      setActivePage(page)
    } else {
      window.location.hash = hash
    }
  }

  return { activePage, navigateToPage }
}
