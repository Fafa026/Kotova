import type { ChangeLogEntry, Location, Shift, Worker } from '../domain/types'
import { suggestReplacement } from '../domain/replacement'
import { StatusBadge } from './StatusBadge'

interface SchedulePageProps {
  selectedDate: string
  onSelectDate: (date: string) => void
  onOpenSicknessDialog: () => void
  onCreateShift: () => void
  viewMode: 'location' | 'worker'
  onViewModeChange: (mode: 'location' | 'worker') => void
  showLog: boolean
  onToggleLog: () => void
  visibleShifts: Shift[]
  missingShifts: Shift[]
  shifts: Shift[]
  workers: Worker[]
  locations: Location[]
  changeLog: ChangeLogEntry[]
  onEditShift: (shift: Shift) => void
  onAcceptReplacement: (shift: Shift, worker: Worker) => void
  onMarkUnhandled: (shift: Shift) => void
  onUndoLast: () => void
}

function timeLabel(time: string) {
  return time
}

function formatSelectedDate(date: string): string {
  if (!date) return ''
  const value = new Date(`${date}T12:00:00`)
  const weekday = value.toLocaleDateString('fi-FI', { weekday: 'long' })
  const dateLabel = value.toLocaleDateString('fi-FI', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  })
  return `${weekday.charAt(0).toLocaleUpperCase('fi-FI') + weekday.slice(1)} ${dateLabel}`
}

export function SchedulePage({
  selectedDate,
  onSelectDate,
  onOpenSicknessDialog,
  onCreateShift,
  viewMode,
  onViewModeChange,
  showLog,
  onToggleLog,
  visibleShifts,
  missingShifts,
  shifts,
  workers,
  locations,
  changeLog,
  onEditShift,
  onAcceptReplacement,
  onMarkUnhandled,
  onUndoLast,
}: SchedulePageProps) {
  const selectedDateLabel = formatSelectedDate(selectedDate)

  return (
    <main className="mx-auto max-w-[1280px] px-5 py-7 lg:px-8">
      <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-slate-600">Päivän työjako</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight">Kotisiivoukset</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm" type="date" value={selectedDate} onChange={event => onSelectDate(event.target.value)} aria-label="Valitse päivä" />
          <span className="text-sm font-semibold text-slate-700">{selectedDateLabel}</span>
          <button
            type="button"
            className="h-11 rounded-lg border border-red-200 bg-red-50 px-4 text-sm font-extrabold text-red-700"
            onClick={onOpenSicknessDialog}
            aria-haspopup="dialog"
          >
            Poikkeustilanne: sairaus
          </button>
          <button className="h-11 rounded-lg bg-brand px-4 text-sm font-extrabold text-white" onClick={onCreateShift}>+ Lisää vuoro</button>
        </div>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex rounded-lg border border-slate-200 bg-white p-1">
              <button aria-pressed={viewMode === 'location'} className={`rounded-md px-3 py-2 text-sm font-bold ${viewMode === 'location' ? 'bg-brand-soft text-brand' : 'text-slate-500'}`} onClick={() => onViewModeChange('location')}>Kohteittain</button>
              <button aria-pressed={viewMode === 'worker'} className={`rounded-md px-3 py-2 text-sm font-bold ${viewMode === 'worker' ? 'bg-brand-soft text-brand' : 'text-slate-500'}`} onClick={() => onViewModeChange('worker')}>Työntekijöittäin</button>
            </div>
            <button className="text-sm font-bold text-slate-600" onClick={onToggleLog}>{showLog ? 'Piilota muutosloki' : 'Näytä muutosloki'}</button>
          </div>

          <div className="space-y-3">
            {visibleShifts.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-700" role="status">
                Tälle päivälle ei ole vuoroja. Valitse toinen päivä tai lisää uusi vuoro.
              </div>
            )}
            {visibleShifts.map(shift => {
              const location = locations.find(item => item.id === shift.locationId)!
              const worker = workers.find(item => item.id === shift.workerId)
              const statusStyle = shift.status === 'missing' ? 'border-red-300 bg-red-50' : shift.status === 'resolved' ? 'border-emerald-300 bg-emerald-50' : shift.status === 'unhandled' ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white'
              return (
                <article key={shift.id} className={`grid gap-3 rounded-xl border p-4 md:grid-cols-[76px_minmax(0,1fr)_180px_auto] md:items-center ${statusStyle}`}>
                  <time className="text-sm font-black">{timeLabel(shift.start)}–{shift.end}</time>
                  <button className="text-left" onClick={() => onEditShift(shift)}>
                    <strong className="block">{location.name}</strong>
                    <span className="text-sm text-slate-600">{location.address} · {location.requiredSkill}</span>
                  </button>
                  <div>
                    {worker && <><span className="block text-sm font-bold">{worker.name}</span><span className="text-xs text-slate-500">{worker.skills.join(', ')}</span></>}
                    <StatusBadge status={shift.status} />
                  </div>
                  <button className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold" onClick={() => onEditShift(shift)}>Muokkaa</button>
                </article>
              )
            })}
          </div>
        </section>

        <aside className="space-y-4">
          {missingShifts.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-white p-4">
              <h2 className="text-lg font-black">Korvaajaehdotukset</h2>
              <p className="mt-1 text-sm text-slate-500">{missingShifts.length} vuoroa ilman tekijää</p>
              {missingShifts.map(shift => {
                const location = locations.find(item => item.id === shift.locationId)!
                const suggestions = suggestReplacement(shift, workers, locations, shifts)
                return (
                  <div key={shift.id} className="mt-4 border-t border-slate-100 pt-4">
                    <strong className="block text-sm">{location.name}</strong>
                    {suggestions.length ? suggestions.slice(0, 3).map(suggestion => (
                      <div key={suggestion.worker.id} className="mt-2 rounded-lg bg-slate-50 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-sm">{suggestion.worker.name}</strong>
                          <button className="rounded-md bg-emerald-700 px-2 py-1 text-xs font-black text-white" onClick={() => onAcceptReplacement(shift, suggestion.worker)}>Hyväksy</button>
                        </div>
                        <p className="mt-1 text-xs leading-5 text-slate-600">{suggestion.reason}</p>
                      </div>
                    )) : (
                      <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
                        <p className="text-sm font-bold text-amber-900">Sopivaa tekijää ei löytynyt.</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-bold" onClick={() => onEditShift(shift)}>Siirrä vuoro</button>
                          <button className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-bold" onClick={() => onMarkUnhandled(shift)}>Merkitse hoitamattomaksi</button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {showLog && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-black">Muutosloki</h2>
                <button className="text-xs font-black text-brand disabled:text-slate-500" onClick={onUndoLast} disabled={!changeLog.length}>Peru viimeisin muutos</button>
              </div>
              <div className="mt-3 space-y-3">
                {changeLog.length ? changeLog.map(entry => (
                  <div key={entry.id} className="border-l-2 border-slate-300 pl-3">
                    <time className="text-xs text-slate-500">{entry.at}</time>
                    <p className="text-sm font-bold">{entry.message}</p>
                    <p className="text-xs text-slate-500">{entry.reason}</p>
                  </div>
                )) : <p className="text-sm text-slate-500">Ei vielä muutoksia.</p>}
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  )
}
