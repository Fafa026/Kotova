import type { AppPage } from '../domain/routes'
import type { GuidedTaskStatus } from '../domain/guidedTaskProgress'
import type { GuidedTask } from '../data/guidedTasks'

interface StartPageProps {
  tasks: readonly GuidedTask[]
  taskProgress: readonly GuidedTaskStatus[]
  workerCount: number
  locationCount: number
  openShiftCount: number
  onResetTasks: () => void
  navigateToPage: (page: AppPage) => void
}

export function StartPage({
  tasks,
  taskProgress,
  workerCount,
  locationCount,
  openShiftCount,
  onResetTasks,
  navigateToPage,
}: StartPageProps) {
  const progressById = new Map(taskProgress.map(status => [status.id, status]))
  const completedCount = taskProgress.filter(status => status.completed).length
  const progressPercent = tasks.length ? (completedCount / tasks.length) * 100 : 0

  return (
    <main className="ml-[216px] mt-[72px] min-h-[calc(100vh-72px)] bg-slate-50 p-4 sm:p-6">
      <section className="mx-auto max-w-6xl">
        <p className="text-xs font-black uppercase tracking-widest text-slate-500">Tervetuloa</p>
        <h1 className="mt-1 text-3xl font-black text-slate-950">Kotova – työvuorosuunnittelun demo</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-700">
          Kotova auttaa siivousyrityksen työnjohtajaa suunnittelemaan työvuoroja.
          Kun työntekijä sairastuu, sovellus auttaa löytämään avoimille käynneille sijaisen.
          Kaikki tämän demon työntekijä-, asiakas- ja kohdetiedot ovat keksittyjä.
        </p>
        <p className="mt-3 inline-flex rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-900">
          Demoympäristö, kaikki tiedot ovat keksittyjä. Kirjautumista ei tarvita.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Demon koko">
          {[
            ['Työntekijää', workerCount],
            ['Kohdetta', locationCount],
            ['Avoimia käyntejä', openShiftCount],
          ].map(([label, count]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-2xl font-black text-slate-950">{count}</div>
              <div className="mt-1 text-sm text-slate-600">{label}</div>
            </div>
          ))}
        </div>

        <section className="mt-8" aria-labelledby="guided-tasks-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="guided-tasks-heading" className="text-xl font-black">Kokeile sovellusta</h2>
              <p className="mt-1 text-sm text-slate-600">Tee viisi lyhyttä tehtävää ja tutustu tärkeimpiin toimintoihin.</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-slate-700">{completedCount} / {tasks.length} tehty</span>
              <button
                type="button"
                onClick={onResetTasks}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                Nollaa tehtävät
              </button>
            </div>
          </div>
          <div
            className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-label="Tehtävien edistyminen"
            aria-valuemin={0}
            aria-valuemax={tasks.length}
            aria-valuenow={completedCount}
          >
            <div className="h-full rounded-full bg-emerald-600 transition-[width]" style={{ width: `${progressPercent}%` }} />
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {tasks.map(task => {
              const status = progressById.get(task.id)
              const isComplete = status?.completed ?? false
              return (
                <article key={task.id} className={`rounded-xl border bg-white p-5 ${isComplete ? 'border-emerald-300' : 'border-slate-200'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-sm font-black">{task.number}</span>
                      <h3 className="pt-1 font-black">{task.title}</h3>
                    </div>
                    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-black ${isComplete ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}>
                      <span aria-hidden="true">{isComplete ? '✓' : '○'}</span>
                      {isComplete ? 'Tehty' : 'Ei tehty'}
                    </span>
                  </div>
                  <ol className="mt-4 list-decimal space-y-2 pl-12 text-sm leading-5 text-slate-700">
                    {task.steps.map(step => <li key={step}>{step}</li>)}
                  </ol>
                  {task.targetCount !== undefined && (
                    <p className="ml-12 mt-3 text-sm font-bold text-slate-700">
                      {status?.count ?? 0} / {task.targetCount} eri työntekijää
                    </p>
                  )}
                  {task.note && <p className="ml-12 mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">{task.note}</p>}
                  <div className="ml-12 mt-4">
                    <button
                      type="button"
                      onClick={() => navigateToPage(task.destination)}
                      className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-black text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                    >
                      {task.actionLabel}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
          {completedCount === tasks.length && (
            <p role="status" className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
              Hienoa – olet käynyt demon tärkeimmät toiminnot läpi.
            </p>
          )}
        </section>

        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="technical-choices-heading">
          <h2 id="technical-choices-heading" className="text-lg font-black">Tekniset valinnat</h2>
          <dl className="mt-3 divide-y divide-slate-100 text-sm">
            <div className="grid gap-1 py-3 sm:grid-cols-[220px_1fr]"><dt className="font-bold">Ei backendia</dt><dd className="text-slate-600">Demo toimii selaimessa eikä tarvitse palvelinta tai kirjautumista.</dd></div>
            <div className="grid gap-1 py-3 sm:grid-cols-[220px_1fr]"><dt className="font-bold">Liiketoimintalogiikka erillään</dt><dd className="text-slate-600">Laskenta ja säännöt ovat erillään käyttöliittymästä.</dd></div>
            <div className="grid gap-1 py-3 sm:grid-cols-[220px_1fr]"><dt className="font-bold">Selitettävät päätökset</dt><dd className="text-slate-600">Sovellus kertoo, miksi vuoroa ei voi antaa työntekijälle.</dd></div>
          </dl>
        </section>
      </section>
    </main>
  )
}
