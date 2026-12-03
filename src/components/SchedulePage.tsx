import { ScoreBreakdown } from './ScoreBreakdown'
import type { DemoSearchResults } from '../domain/demoSearch'
import type { ReplacementScoreBreakdown } from '../domain/replacementScoring'
import type { Location, Shift, Worker } from '../domain/types'

interface ScheduleCandidateRow {
  worker: Worker
  issues: readonly string[]
  score: ReplacementScoreBreakdown | null
}

interface SchedulePageProps {
  areaNames: string[]
  selectedArea: string
  onAreaChange: (area: string) => void
  filteredBySearch: DemoSearchResults | null
  weekShifts: Shift[]
  shifts: Shift[]
  activeDate: string
  currentLocations: Location[]
  visibleOpenShifts: Shift[]
  selectedShift: Shift | null
  onSelectShift: (shift: Shift | null) => void
  onOpenLocation: (location: Location, shift: Shift) => void
  onAssignShift: (worker: Worker, shift: Shift) => void
  candidateIssues: (worker: Worker, shift: Shift) => string[]
  rankedCandidates: ScheduleCandidateRow[]
  dragError: string
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + days)
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

export function SchedulePage({
  areaNames,
  selectedArea,
  onAreaChange,
  filteredBySearch,
  weekShifts,
  shifts,
  activeDate,
  currentLocations,
  visibleOpenShifts,
  selectedShift,
  onSelectShift,
  onOpenLocation,
  onAssignShift,
  candidateIssues,
  rankedCandidates,
  dragError,
}: SchedulePageProps) {
  const openCount = weekShifts.filter(shift => shift.status === 'missing' || shift.status === 'unhandled').length

  return (
    <main className="ml-[216px] mt-[72px] min-h-[calc(100vh-72px)] bg-slate-50">
      <div className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-slate-500">Työvuorosuunnittelu</p>
            <h1 className="mt-1 text-2xl font-black text-slate-900">Avoimet siivouskäynnit</h1>
          </div>
          <span className="rounded-full bg-red-50 px-3 py-1.5 text-xs font-black text-red-700">{openCount} avointa siivouskäyntiä</span>
        </div>
        <div className="mt-4 flex gap-2 overflow-x-auto">
          {areaNames.map(area => (
            <button
              key={area}
              type="button"
              onClick={() => onAreaChange(area)}
              className={`rounded-lg px-4 py-2 text-sm font-bold ${selectedArea === area ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600'}`}
            >
              {area}
            </button>
          ))}
        </div>
      </div>

      {filteredBySearch && (
        <div className="border-b border-blue-200 bg-blue-50 px-6 py-3 text-sm">
          <strong>{filteredBySearch.workers.length + filteredBySearch.locations.length} hakutulosta:</strong>{' '}
          {filteredBySearch.workers.slice(0, 3).map(worker => worker.name).join(', ')}
          {filteredBySearch.locations.slice(0, 3).map(location => ` ${location.address}`).join(',')}
        </div>
      )}

      {selectedShift && (
        <div className="border-b border-emerald-200 bg-emerald-50 px-6 py-3 text-sm text-emerald-900">
          Kelvolliset sijaiset ovat pistejärjestyksessä. Valitse vihreästä kalenterisolusta <strong>Valitse</strong>, niin vuoro siirtyy työntekijälle kyseiselle päivälle.
        </div>
      )}

      <div className="grid h-[calc(100vh-220px)] grid-cols-[280px_minmax(700px,1fr)] gap-0">
        <aside className="overflow-y-auto border-r border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-black">Asiakkaiden avoimet käynnit</h2>
            <span className="text-xs text-slate-500">{visibleOpenShifts.length} kpl</span>
          </div>
          {visibleOpenShifts.map(shift => {
            const location = currentLocations.find(item => item.id === shift.locationId)
            if (!location) return null
            return (
              <article
                key={shift.id}
                draggable
                onDragStart={event => event.dataTransfer.setData('text/shift-id', shift.id)}
                className={`mb-2 w-full rounded-lg border p-3 text-left ${selectedShift?.id === shift.id ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-white'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenLocation(location, shift)}
                    aria-label={`Avaa asiakkaan tiedot: ${location.customerName ?? location.name}`}
                    className="text-left text-sm font-black text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-blue-700"
                  >
                    {location.customerName ?? location.name}
                  </button>
                  <span className="text-xs font-bold text-red-600">Avoin</span>
                </div>
                <div className="mt-1 text-xs text-slate-600">{shift.start}–{shift.end} · {location.address}</div>
                <button
                  type="button"
                  onClick={() => onSelectShift(shift)}
                  className="mt-3 rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
                >
                  Etsi sijainen
                </button>
              </article>
            )
          })}
          {visibleOpenShifts.length === 0 && (
            <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500">
              Tällä alueella ei ole avoimia vuoroja valitulla viikolla.
            </p>
          )}
        </aside>

        <section className="overflow-auto bg-white">
          {dragError && <div className="sticky top-0 z-10 border-b border-red-200 bg-red-50 px-4 py-2 text-sm font-bold text-red-800">{dragError}</div>}
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead className="sticky top-0 z-[5] bg-slate-100">
              <tr>
                <th className="w-[180px] border-b border-r border-slate-200 px-3 py-3 text-left">Työntekijä</th>
                {['Ma', 'Ti', 'Ke', 'To', 'Pe', 'La', 'Su'].map((day, index) => (
                  <th key={day} className="border-b border-r border-slate-200 px-2 py-3 text-center">
                    {day}<div className="text-xs font-normal text-slate-500">{addDays(activeDate, index).slice(8)}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rankedCandidates.map(({ worker, issues: selectedShiftIssues, score }) => (
                <tr key={worker.id}>
                  <td className="h-[68px] border-b border-r border-slate-200 px-3">
                    <div className="font-bold">{worker.name}</div>
                    <div className="mt-1 text-xs text-slate-500">{worker.role === 'kiertava_sijainen' ? 'Kiertävä sijainen' : 'Vakiosiivooja'} · {weekShifts.filter(shift => shift.workerId === worker.id).length} vuoroa / {worker.weeklyTarget ?? 30} h viikossa</div>
                    {selectedShift && selectedShiftIssues.length === 0 && score && (
                      <div className="mt-2 rounded-md bg-emerald-50 p-2 text-emerald-900">
                        <ScoreBreakdown score={score} />
                      </div>
                    )}
                  </td>
                  {Array.from({ length: 7 }, (_, index) => {
                    const date = addDays(activeDate, index)
                    const dayShifts = weekShifts.filter(shift => shift.date === date && shift.workerId === worker.id)
                    const candidateShift = selectedShift ? { ...selectedShift, date } : null
                    const issues = candidateShift ? candidateIssues(worker, candidateShift) : []
                    const allowed = selectedShift && issues.length === 0
                    return (
                      <td
                        key={date}
                        onDragOver={event => event.preventDefault()}
                        onDrop={event => {
                          event.preventDefault()
                          const shiftId = event.dataTransfer.getData('text/shift-id')
                          const shift = shifts.find(item => item.id === shiftId) ?? selectedShift
                          if (shift) onAssignShift(worker, { ...shift, date })
                        }}
                        className={`h-[68px] border-b border-r border-slate-200 p-1 align-top ${selectedShift ? allowed ? 'bg-emerald-50 ring-1 ring-inset ring-emerald-200' : 'bg-red-50/40' : ''}`}
                      >
                        {dayShifts.map(shift => {
                          const location = currentLocations.find(item => item.id === shift.locationId)
                          return (
                            <div key={shift.id} className="mb-1 rounded bg-blue-100 px-2 py-1 text-[11px] font-bold text-blue-900">
                              {shift.start} {location?.customerName?.split(' ')[0] ?? location?.name}
                            </div>
                          )
                        })}
                        {selectedShift && allowed && (
                          <button type="button" onClick={() => candidateShift && onAssignShift(worker, candidateShift)} className="mt-1 w-full rounded border border-emerald-300 bg-white py-1 text-[11px] font-black text-emerald-700">
                            Valitse
                          </button>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {selectedShift && (
            <div className="sticky bottom-0 border-t border-slate-200 bg-white px-4 py-3">
              <div className="flex items-center justify-between">
                <div>
                  <strong>{currentLocations.find(location => location.id === selectedShift.locationId)?.customerName}</strong>
                  <span className="ml-2 text-sm text-slate-500">{selectedShift.start}–{selectedShift.end}</span>
                </div>
                <button type="button" onClick={() => onSelectShift(null)} className="text-xs font-bold text-slate-500">Sulje valinta</button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
