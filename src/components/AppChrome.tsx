import type { AppPage } from '../domain/routes'

interface AppChromeProps {
  activePage: AppPage
  navigateToPage: (page: AppPage) => void
  search: string
  onSearchChange: (value: string) => void
  searchResultCount: number | null
  weekLabel: string
  onPreviousWeek: () => void
  onNextWeek: () => void
  models: { id: string; name: string }[]
  activeModelId: string
  onModelChange: (id: string) => void
  onOpenAbsence: () => void
  onResetDemo: () => void
}

export function AppChrome({
  activePage,
  navigateToPage,
  search,
  onSearchChange,
  searchResultCount,
  weekLabel,
  onPreviousWeek,
  onNextWeek,
  models,
  activeModelId,
  onModelChange,
  onOpenAbsence,
  onResetDemo,
}: AppChromeProps) {
  const nav: [AppPage, string][] = [
    ['home', 'Aloitus'],
    ['schedule', 'Työvuorolista'],
    ['workers', 'Työntekijät'],
    ['orders', 'Kohteet'],
    ['settings', 'Asetukset'],
  ]

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 flex w-[216px] flex-col border-r border-slate-800 bg-slate-950 text-white">
        <div className="flex h-[72px] items-center gap-3 px-5">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-blue-500 text-lg font-black">K</div>
          <div>
            <div className="text-base font-black">Kotova</div>
            <div className="text-[11px] text-slate-400">Työnjohdon työkalut</div>
          </div>
        </div>
        <nav className="mt-4 space-y-1 px-3" aria-label="Päänavigaatio">
          {nav.map(([page, label]) => (
            <button
              key={page}
              type="button"
              onClick={() => navigateToPage(page)}
              className={`flex w-full items-center rounded-lg px-3 py-3 text-left text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 ${activePage === page ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="mt-auto border-t border-slate-800 p-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-slate-700 text-xs font-black">EK</div>
            <div>
              <div className="text-sm font-bold">Emilia Koskinen</div>
              <div className="text-xs text-slate-400">Työvuorosuunnittelija</div>
            </div>
          </div>
        </div>
      </aside>
      <header className="fixed left-[216px] right-0 top-0 z-30 flex h-[72px] items-center gap-4 border-b border-slate-200 bg-white px-6">
        <input
          value={search}
          onChange={event => onSearchChange(event.target.value)}
          className="h-10 w-full max-w-[520px] rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          placeholder="Hae työntekijää, asiakasta, osoitetta tai postinumeroa"
        />
        {searchResultCount !== null && (
          <span aria-live="polite" className="shrink-0 text-xs font-bold text-slate-600">
            {searchResultCount} hakutulosta
          </span>
        )}
        <div className="hidden shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2 xl:flex">
          <button type="button" onClick={onPreviousWeek} className="h-8 px-2 text-slate-500" aria-label="Edellinen viikko">‹</button>
          <span className="min-w-[120px] text-center text-sm font-bold">{weekLabel}</span>
          <button type="button" onClick={onNextWeek} className="h-8 px-2 text-slate-500" aria-label="Seuraava viikko">›</button>
        </div>
        <select aria-label="Aktiivinen asetusmalli" value={activeModelId} onChange={event => onModelChange(event.target.value)} className="hidden h-10 shrink-0 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 xl:block">
          {models.map(model => <option key={model.id} value={model.id}>{model.name}</option>)}
        </select>
        <button type="button" onClick={onOpenAbsence} className="h-10 shrink-0 rounded-lg bg-red-600 px-4 text-sm font-black text-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2">Ilmoita poissaolo</button>
        <button type="button" onClick={onResetDemo} className="h-10 shrink-0 rounded-lg border border-slate-300 bg-white px-4 text-sm font-black text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">Nollaa demo</button>
      </header>
    </>
  )
}
