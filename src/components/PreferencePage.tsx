import type { Worker, WorkerPreferences } from '../domain/types'
import { today } from '../data/shifts'

interface PreferencePageProps {
  workers: Worker[]
  onChange: (workerId: string, preferences: WorkerPreferences) => void
}

function currentWeekDates() {
  const start = new Date(`${today}T12:00:00`)
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  })
}

export function PreferencePage({ workers, onChange }: PreferencePageProps) {
  function change(worker: Worker, patch: Partial<WorkerPreferences>) {
    onChange(worker.id, {
      preferredTime: worker.preferences?.preferredTime ?? 'joustava',
      dayOffs: worker.preferences?.dayOffs ?? [],
      note: worker.preferences?.note ?? '',
      ...patch,
    })
  }

  return (
    <main className="mx-auto max-w-[1280px] px-5 py-7 lg:px-8">
      <div>
        <p className="text-xs font-black uppercase tracking-widest text-slate-600">Työntekijöiden toiveet</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight">Työvuorotoiveet</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          Tällä sivulla voidaan merkitä aamu- ja iltatoiveita sekä pyydettyjä vapaita päiviä.
          Tiedot näkyvät myös vuorosuunnittelussa.
        </p>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {workers.map(worker => (
          <article key={worker.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#dce8f7] text-xs font-black text-[#173e7a]">
                {worker.initials}
              </span>
              <div>
                <h2 className="font-black">{worker.name}</h2>
                <p className="mt-1 text-xs text-slate-500">{worker.skills.join(', ')}</p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-bold">
                Suosituin vuoroaika
                <select
                  className="h-11 rounded-lg border border-slate-200 px-3"
                  value={worker.preferences?.preferredTime ?? 'joustava'}
                  onChange={event => change(worker, { preferredTime: event.target.value as WorkerPreferences['preferredTime'] })}
                >
                  <option value="aamu">Aamu</option>
                  <option value="ilta">Ilta</option>
                  <option value="joustava">Joustava</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-bold">
                Lisätieto
                <input
                  className="h-11 rounded-lg border border-slate-200 px-3"
                  value={worker.preferences?.note ?? ''}
                  onChange={event => change(worker, { note: event.target.value })}
                  placeholder="esim. toivoo vapaita viikonloppuisin"
                />
              </label>
            </div>

            <fieldset className="mt-4">
              <legend className="text-sm font-bold">Pyydetyt vapaat päivät</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {currentWeekDates().map(date => {
                  const selected = worker.preferences?.dayOffs.includes(date) ?? false
                  return (
                    <label key={date} className={`rounded-lg border px-3 py-2 text-xs font-bold ${selected ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-slate-200 bg-white text-slate-600'}`}>
                      <input
                        className="mr-2"
                        type="checkbox"
                        checked={selected}
                        onChange={event => {
                          const dayOffs = worker.preferences?.dayOffs ?? []
                          change(worker, {
                            dayOffs: event.target.checked
                              ? [...dayOffs, date]
                              : dayOffs.filter(item => item !== date),
                          })
                        }}
                      />
                      {new Date(`${date}T12:00:00`).toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric' })}
                    </label>
                  )
                })}
              </div>
            </fieldset>
          </article>
        ))}
      </div>
    </main>
  )
}
