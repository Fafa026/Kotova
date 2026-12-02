import type { AppPage } from '../domain/routes'

interface AppChromeProps {
  activePage: AppPage
  navigateToPage: (page: AppPage) => void
  resetDemo: () => void
  profileOpen: boolean
  onProfileToggle: () => void
  storageNotice: string
  onDismissStorage: () => void
  validationMessage: string
  isEditing: boolean
  demoGuideOpen: boolean
  onShowDemoGuide: () => void
  onDismissDemoGuide: () => void
}

export function AppChrome({
  activePage,
  navigateToPage,
  resetDemo,
  profileOpen,
  onProfileToggle,
  storageNotice,
  onDismissStorage,
  validationMessage,
  isEditing,
  demoGuideOpen,
  onShowDemoGuide,
  onDismissDemoGuide,
}: AppChromeProps) {
  return (
    <>
      <header className="sticky top-0 z-30 min-h-[72px] border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-[72px] max-w-[1280px] flex-wrap items-center justify-between gap-y-2 px-4 py-2 lg:h-full lg:flex-nowrap lg:px-8 lg:py-0">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand text-lg font-black text-white">K</div>
            <div>
              <div className="font-extrabold leading-tight">Kotova</div>
              <div className="text-xs text-slate-500">Vuorosuunnittelu</div>
            </div>
          </div>
          <nav className="order-3 flex basis-full items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 sm:order-none sm:basis-auto" aria-label="Päänavigaatio">
            <button
              className={`rounded-md px-2 py-2 text-sm font-bold lg:px-3 ${activePage === 'schedule' ? 'bg-brand text-white shadow-sm' : 'text-slate-500'}`}
              aria-current={activePage === 'schedule' ? 'page' : undefined}
              onClick={() => navigateToPage('schedule')}
            >
              Vuorot
            </button>
            <button
              className={`rounded-md px-2 py-2 text-sm font-bold lg:px-3 ${activePage === 'preferences' ? 'bg-brand text-white shadow-sm' : 'text-slate-500'}`}
              aria-current={activePage === 'preferences' ? 'page' : undefined}
              onClick={() => navigateToPage('preferences')}
            >
              Työtoiveet
            </button>
            <button
              className={`rounded-md px-2 py-2 text-sm font-bold lg:px-3 ${activePage === 'orders' ? 'bg-brand text-white shadow-sm' : 'text-slate-500'}`}
              aria-current={activePage === 'orders' ? 'page' : undefined}
              onClick={() => navigateToPage('orders')}
            >
              Tilaukset
            </button>
            <button
              className={`rounded-md px-2 py-2 text-sm font-bold lg:px-3 ${activePage === 'weekly' ? 'bg-brand text-white shadow-sm' : 'text-slate-500'}`}
              aria-current={activePage === 'weekly' ? 'page' : undefined}
              onClick={() => navigateToPage('weekly')}
            >
              Viikkolista
            </button>
          </nav>
          <div className="flex items-center gap-3">
            <button className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50" onClick={resetDemo} aria-label="Nollaa demodata">Nollaa</button>
            <div className="relative">
              <button className="grid h-10 w-10 place-items-center rounded-full border-2 border-white bg-avatar text-xs font-black text-brand-deep shadow ring-1 ring-slate-200" onClick={onProfileToggle} aria-label="Profiili Emilia Koskinen">EK</button>
              {profileOpen && (
                <div className="absolute right-0 top-12 w-56 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
                  <strong className="block text-sm">Emilia Koskinen</strong>
                  <span className="text-xs text-slate-500">Työvuorosuunnittelija</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {storageNotice && (
        <div className="mx-auto mt-3 flex max-w-[1280px] items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600" role="alert">
          <span>{storageNotice}</span>
          <button type="button" className="shrink-0 rounded px-2 py-1 underline" onClick={onDismissStorage} aria-label="Sulje ilmoitus">Sulje</button>
        </div>
      )}
      {validationMessage && !isEditing && (
        <div className="mx-auto mt-3 max-w-[1280px] px-5 lg:px-8" role="alert">
          <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-red-900">
            {validationMessage} Tarkista työntekijän saatavuus tai avaa vuoron muokkaus ja korjaa osoitus.
          </p>
        </div>
      )}

      <div className="mx-auto mt-2 max-w-[1280px] px-5 lg:px-8">
        <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
          Demoympäristö, kaikki tiedot ovat keksittyjä. Kirjautumista ei tarvita.
        </p>
        <section id="demo-guide" hidden={!demoGuideOpen} className="mt-2 rounded-lg border border-blue-200 bg-white p-3 shadow-sm" aria-labelledby="demo-guide-heading">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="demo-guide-heading" className="font-black">Kolmen minuutin kokeilupolku</h2>
                <ol className="mt-1 list-inside list-decimal space-y-0 text-sm leading-5 text-slate-700">
                  <li>Merkitse päivän vuorossa oleva työntekijä sairaaksi.</li>
                  <li>Tarkista korvaajaehdotukset ja hyväksy sopiva ehdokas.</li>
                  <li>Kokeile virheellistä työntekijäosoitusta ja lue näytetty perustelu.</li>
                  <li>Avaa muutosloki ja peru viimeisin muutos.</li>
                </ol>
              </div>
              <button
                type="button"
                className="shrink-0 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                onClick={onDismissDemoGuide}
                aria-label="Sulje kokeiluohje"
              >
                Sulje ohje
              </button>
            </div>
        </section>
        {!demoGuideOpen && (
          <button type="button" className="mt-1 text-xs font-semibold text-brand underline underline-offset-2" onClick={onShowDemoGuide} aria-controls="demo-guide" aria-expanded={demoGuideOpen}>
            Näytä ohje
          </button>
        )}
      </div>
    </>
  )
}
