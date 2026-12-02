import { useMemo, useState } from 'react'
import { AppChrome } from './components/AppChrome'
import { areas, locations, replacementModels } from './data/seed'
import { generateExampleData } from './data/exampleData'
import { useHashNavigation } from './hooks/useHashNavigation'
import type { Absence, ReplacementModel, Shift, Worker } from './domain/types'

const MODEL_KEY = 'kotova-replacement-models'
const ACTIVE_KEY = 'kotova-active-model'

function addDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + days)
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

function weekLabel(date: string) {
  const value = new Date(`${date}T12:00:00`)
  const end = addDays(date, 6)
  return `${value.toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric' })}–${new Date(`${end}T12:00:00`).toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric' })}`
}

function loadModels(seed: ReplacementModel[]) {
  try {
    const stored = localStorage.getItem(MODEL_KEY)
    if (stored) return JSON.parse(stored) as ReplacementModel[]
  } catch {}
  return seed
}

export default function App() {
  const [seed] = useState(() => generateExampleData(new Date()))
  const [workers, setWorkers] = useState<Worker[]>(seed.workers)
  const [shifts, setShifts] = useState<Shift[]>(seed.shifts)
  const [absences, setAbsences] = useState<Absence[]>([])
  const [activeDate, setActiveDate] = useState(seed.today)
  const [selectedArea, setSelectedArea] = useState('Helsinki Itä')
  const [selectedShift, setSelectedShift] = useState<Shift | null>(
    seed.shifts.find(shift => shift.status === 'missing') ?? null,
  )
  const [search, setSearch] = useState('')
  const [workerPage, setWorkerPage] = useState(1)
  const [customerPage, setCustomerPage] = useState(1)
  const [absenceOpen, setAbsenceOpen] = useState(false)
  const [absenceWorkerId, setAbsenceWorkerId] = useState('')
  const [absenceStart, setAbsenceStart] = useState(seed.today)
  const [absenceEnd, setAbsenceEnd] = useState(seed.today)
  const [dragError, setDragError] = useState('')
  const [storageNotice] = useState(() => {
    try {
      const stored = localStorage.getItem('kotova-workforce-demo')
      if (stored) JSON.parse(stored)
    } catch {
      localStorage.removeItem('kotova-workforce-demo')
      return 'Esimerkkidata palautettiin, koska tallennettu data oli virheellinen.'
    }
    return ''
  })
  const [models, setModels] = useState<ReplacementModel[]>(() => loadModels(replacementModels))
  const [activeModelId, setActiveModelId] = useState(() => {
    try { return localStorage.getItem(ACTIVE_KEY) ?? 'perus' } catch { return 'perus' }
  })
  const { activePage, navigateToPage } = useHashNavigation()
  const activeModel = models.find(model => model.id === activeModelId) ?? models[0]
  const areaNames = [...new Set(areas.map(area => area.area))]

  const filteredBySearch = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('fi')
    if (!query) return null
    return {
      workers: workers.filter(worker => worker.name.toLocaleLowerCase('fi').includes(query)),
      locations: locations.filter(location =>
        `${location.customerName ?? ''} ${location.name} ${location.address} ${location.postalCode ?? ''} ${location.regionName ?? ''}`
          .toLocaleLowerCase('fi').includes(query),
      ),
    }
  }, [search, workers])

  function saveModels(next: ReplacementModel[]) {
    setModels(next)
    try { localStorage.setItem(MODEL_KEY, JSON.stringify(next)) } catch {}
  }

  function changeActiveModel(id: string) {
    setActiveModelId(id)
    try { localStorage.setItem(ACTIVE_KEY, id) } catch {}
  }

  function candidateIssues(worker: Worker, shift: Shift) {
    const issues: string[] = []
    if (worker.sick || absences.some(item => item.workerId === worker.id && shift.date >= item.startDate && shift.date <= item.endDate)) {
      issues.push('Työntekijä on poissa')
    }
    const weekday = new Date(`${shift.date}T12:00:00`).getDay()
    if (worker.workDays && !worker.workDays.includes(weekday === 0 ? 7 : weekday)) issues.push('Ei työpäivä')
    if (worker.workWindow) {
      if (shift.start < worker.workWindow.start || shift.end > worker.workWindow.end) issues.push('Käynti ylittää vuoroikkunan')
    }
    if (shifts.some(item => item.id !== shift.id && item.workerId === worker.id && item.date === shift.date &&
      item.start < shift.end && shift.start < item.end)) issues.push('Päällekkäinen vuoro')
    const location = locations.find(item => item.id === shift.locationId)
    if (location?.petInfo?.toLocaleLowerCase('fi').includes('allerg') && worker.allergies?.length) issues.push('Lemmikki- tai allergiarajoite')
    const travel = worker.postalCode === location?.postalCode ? 12 : 24 + ((worker.id.length + shift.locationId.length) % 18)
    if (travel > activeModel.maxTravelMinutes) issues.push(`Siirtymäaika ${travel} min ylittää rajan`)
    return issues
  }

  function candidateScore(worker: Worker, shift: Shift) {
    const location = locations.find(item => item.id === shift.locationId)
    const travel = worker.postalCode === location?.postalCode ? 12 : 24
    const familiar = location?.familiarWorkerIds.includes(worker.id) ? 10 : 0
    const role = worker.role === 'kiertava_sijainen' ? 8 : 2
    const language = location?.language && worker.languages?.includes(location.language) ? 8 : 2
    const load = 10 - (shifts.filter(item => item.workerId === worker.id && item.date === shift.date).length * 2)
    return Math.round(
      (10 - travel / (activeModel.maxTravelMinutes / 10)) * activeModel.weights.travel +
      role * activeModel.weights.substituteRole +
      familiar * activeModel.weights.familiarity +
      language * activeModel.weights.language +
      load * activeModel.weights.loadBalance,
    )
  }

  function assignShift(worker: Worker, shift: Shift) {
    const issues = candidateIssues(worker, shift)
    if (issues.length) {
      setDragError(issues.join('. '))
      return
    }
    setShifts(current => current.map(item => item.id === shift.id
      ? { ...item, workerId: worker.id, status: 'resolved', note: `Siirto: ${worker.name}` }
      : item))
    setSelectedShift(null)
    setDragError('')
  }

  function reportAbsence() {
    if (!absenceWorkerId) return
    const absence: Absence = {
      id: `absence-${Date.now()}`,
      workerId: absenceWorkerId,
      startDate: absenceStart,
      endDate: absenceEnd,
      reason: 'sairaus',
    }
    setAbsences(current => [...current, absence])
    setWorkers(current => current.map(worker =>
      worker.id === absenceWorkerId ? { ...worker, sick: true, absences: [...(worker.absences ?? []), absence] } : worker,
    ))
    setShifts(current => current.map(shift =>
      shift.workerId === absenceWorkerId && shift.date >= absenceStart && shift.date <= absenceEnd
        ? { ...shift, workerId: null, status: 'missing' }
        : shift,
    ))
    setAbsenceOpen(false)
  }

  const openShifts = shifts.filter(shift => shift.status === 'missing' || shift.status === 'unhandled')
  const weekShifts = shifts.filter(shift => shift.date >= activeDate && shift.date <= addDays(activeDate, 6))
  const areaLocations = locations.filter(location => location.regionName === selectedArea)
  const areaLocationIds = new Set(areaLocations.map(location => location.id))
  const areaOpenShifts = openShifts.filter(shift => areaLocationIds.has(shift.locationId))
  const visibleOpenShifts = areaOpenShifts.length ? areaOpenShifts : openShifts.slice(0, 8)

  const areaWorkers = workers.filter(worker => worker.homeArea === selectedArea).slice(0, 14)

  const schedulePage = (
    <main className="ml-[216px] mt-[72px] min-h-[calc(100vh-72px)] bg-slate-50">
      <div className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-slate-500">Työvuorosuunnittelu</p>
            <h1 className="mt-1 text-2xl font-black text-slate-900">Avoimet vuorot</h1>
          </div>
          <span className="rounded-full bg-red-50 px-3 py-1.5 text-xs font-black text-red-700">{openShifts.length} avointa vuoroa</span>
        </div>
        <div className="mt-4 flex gap-2 overflow-x-auto">
          {areaNames.map(area => (
            <button
              key={area}
              type="button"
              onClick={() => setSelectedArea(area)}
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

      <div className="grid h-[calc(100vh-220px)] grid-cols-[280px_minmax(700px,1fr)] gap-0">
        <aside className="overflow-y-auto border-r border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-black">Avoimet vuorot</h2>
            <span className="text-xs text-slate-500">{visibleOpenShifts.length} kpl</span>
          </div>
          {visibleOpenShifts.map(shift => {
            const location = locations.find(item => item.id === shift.locationId)!
            return (
              <button
                key={shift.id}
                type="button"
                draggable
                onDragStart={event => event.dataTransfer.setData('text/shift-id', shift.id)}
                onClick={() => setSelectedShift(shift)}
                className={`mb-2 w-full rounded-lg border p-3 text-left ${selectedShift?.id === shift.id ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}
              >
                <div className="flex justify-between gap-2">
                  <strong className="text-sm">{location.customerName ?? location.name}</strong>
                  <span className="text-xs font-bold text-red-600">Avoin</span>
                </div>
                <div className="mt-1 text-xs text-slate-600">{shift.start}–{shift.end} · {location.address}</div>
              </button>
            )
          })}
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
              {areaWorkers.map(worker => (
                <tr key={worker.id}>
                  <td className="h-[68px] border-b border-r border-slate-200 px-3">
                    <div className="font-bold">{worker.name}</div>
                    <div className="mt-1 text-xs text-slate-500">{worker.role === 'kiertava_sijainen' ? 'Kiertävä sijainen' : 'Vakiosiivooja'} · {worker.weeklyTarget ?? 40} h</div>
                  </td>
                  {Array.from({ length: 7 }, (_, index) => {
                    const date = addDays(activeDate, index)
                    const dayShifts = weekShifts.filter(shift => shift.date === date && shift.workerId === worker.id)
                    const issues = selectedShift ? candidateIssues(worker, selectedShift) : []
                    const allowed = selectedShift && issues.length === 0
                    return (
                      <td
                        key={date}
                        onDragOver={event => { if (selectedShift) event.preventDefault() }}
                        onDrop={event => {
                          event.preventDefault()
                          const shiftId = event.dataTransfer.getData('text/shift-id')
                          const shift = shifts.find(item => item.id === shiftId) ?? selectedShift
                          if (shift) assignShift(worker, { ...shift, date })
                        }}
                        className={`h-[68px] border-b border-r border-slate-200 p-1 align-top ${selectedShift ? allowed ? 'bg-emerald-50 ring-1 ring-inset ring-emerald-200' : 'bg-red-50/40' : ''}`}
                      >
                        {dayShifts.map(shift => {
                          const location = locations.find(item => item.id === shift.locationId)
                          return (
                            <div key={shift.id} className="mb-1 rounded bg-blue-100 px-2 py-1 text-[11px] font-bold text-blue-900">
                              {shift.start} {location?.customerName?.split(' ')[0] ?? location?.name}
                            </div>
                          )
                        })}
                        {selectedShift && allowed && (
                          <button type="button" onClick={() => assignShift(worker, { ...selectedShift, date })} className="mt-1 w-full rounded border border-emerald-300 bg-white py-1 text-[11px] font-black text-emerald-700">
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
                  <strong>{locations.find(location => location.id === selectedShift.locationId)?.customerName}</strong>
                  <span className="ml-2 text-sm text-slate-500">{selectedShift.start}–{selectedShift.end}</span>
                </div>
                <button type="button" onClick={() => setSelectedShift(null)} className="text-xs font-bold text-slate-500">Sulje valinta</button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  )

  const workersPage = (
    <main className="ml-[216px] mt-[72px] p-6">
      <div className="flex items-end justify-between">
        <div><p className="text-xs font-black uppercase text-slate-500">Henkilöstö</p><h1 className="mt-1 text-2xl font-black">Työntekijät ({workers.length})</h1></div>
        <select className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm" value={selectedArea} onChange={event => setSelectedArea(event.target.value)}>{areaNames.map(area => <option key={area}>{area}</option>)}</select>
      </div>
      <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left"><tr>{['Työntekijä', 'Rooli', 'Alue', 'Vuoroikkuna', 'Tuntitavoite', 'Poissaolo'].map(label => <th key={label} className="border-b px-4 py-3">{label}</th>)}</tr></thead>
          <tbody>{workers.filter(worker => !selectedArea || worker.homeArea === selectedArea).slice((workerPage - 1) * 15, workerPage * 15).map(worker => (
            <tr key={worker.id} className="border-b last:border-0"><td className="px-4 py-3 font-bold">{worker.name}</td><td className="px-4 py-3">{worker.role === 'kiertava_sijainen' ? 'Kiertävä sijainen' : 'Vakiosiivooja'}</td><td className="px-4 py-3">{worker.homeArea}</td><td className="px-4 py-3">{worker.workWindow?.start}–{worker.workWindow?.end}</td><td className="px-4 py-3">{worker.weeklyTarget} h</td><td className="px-4 py-3"><span className={worker.sick ? 'rounded-full bg-red-100 px-2 py-1 text-xs font-bold text-red-700' : 'text-slate-500'}>{worker.sick ? 'Poissa' : 'Ei poissaoloja'}</span></td></tr>
          ))}</tbody>
        </table>
      </div>
      <div className="mt-4 flex justify-end gap-2"><button disabled={workerPage === 1} onClick={() => setWorkerPage(page => page - 1)} className="rounded border px-3 py-2 text-sm disabled:opacity-40">Edellinen</button><span className="px-3 py-2 text-sm">Sivu {workerPage}</span><button onClick={() => setWorkerPage(page => page + 1)} className="rounded border px-3 py-2 text-sm">Seuraava</button></div>
    </main>
  )

  const customersPage = (
    <main className="ml-[216px] mt-[72px] p-6">
      <div className="flex items-end justify-between"><div><p className="text-xs font-black uppercase text-slate-500">Asiakaskanta</p><h1 className="mt-1 text-2xl font-black">Kohteet ({locations.length})</h1></div><select className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm" value={selectedArea} onChange={event => setSelectedArea(event.target.value)}>{areaNames.map(area => <option key={area}>{area}</option>)}</select></div>
      <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white"><table className="w-full text-sm"><thead className="bg-slate-50 text-left"><tr>{['Asiakas', 'Osoite', 'Vakiosiivooja', 'Kesto', 'Tyyppi'].map(label => <th key={label} className="border-b px-4 py-3">{label}</th>)}</tr></thead><tbody>{locations.filter(location => location.regionName === selectedArea).slice((customerPage - 1) * 20, customerPage * 20).map(location => (
        <tr key={location.id} className="border-b last:border-0"><td className="px-4 py-3 font-bold">{location.customerName ?? location.name}</td><td className="px-4 py-3">{location.address}, {location.postalCode}</td><td className="px-4 py-3">{workers.find(worker => worker.id === location.regularWorkerId)?.name ?? 'Määrittämättä'}</td><td className="px-4 py-3">{location.duration ?? 3} h</td><td className="px-4 py-3">{location.contractType}</td></tr>
      ))}</tbody></table></div>
      <div className="mt-4 flex justify-end gap-2"><button disabled={customerPage === 1} onClick={() => setCustomerPage(page => page - 1)} className="rounded border px-3 py-2 text-sm disabled:opacity-40">Edellinen</button><span className="px-3 py-2 text-sm">Sivu {customerPage}</span><button onClick={() => setCustomerPage(page => page + 1)} className="rounded border px-3 py-2 text-sm">Seuraava</button></div>
    </main>
  )

  const areasPage = (
    <main className="ml-[216px] mt-[72px] p-6">
      <p className="text-xs font-black uppercase text-slate-500">Aluejako</p><h1 className="mt-1 text-2xl font-black">Alueet</h1>
      <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white"><table className="w-full text-sm"><thead className="bg-slate-50 text-left"><tr>{['Postinumero', 'Alue', 'Kunta', 'Kohteita'].map(label => <th key={label} className="border-b px-4 py-3">{label}</th>)}</tr></thead><tbody>{areas.map(area => <tr key={area.postalCode} className="border-b last:border-0"><td className="px-4 py-3 font-bold">{area.postalCode}</td><td className="px-4 py-3">{area.area}</td><td className="px-4 py-3">{area.municipality}</td><td className="px-4 py-3">{locations.filter(location => location.postalCode === area.postalCode).length}</td></tr>)}</tbody></table></div>
    </main>
  )

  const settingsPage = (
    <main className="ml-[216px] mt-[72px] grid min-h-[calc(100vh-72px)] grid-cols-[1fr_420px] bg-slate-50">
      <section className="p-6">
        <p className="text-xs font-black uppercase text-slate-500">Sijaishaku</p><h1 className="mt-1 text-2xl font-black">Asetusmallit</h1>
        <div className="mt-5 grid grid-cols-2 gap-3">{models.map(model => <button key={model.id} type="button" onClick={() => changeActiveModel(model.id)} className={`rounded-xl border p-4 text-left ${model.id === activeModelId ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-white'}`}><strong>{model.name}</strong><p className="mt-1 text-xs text-slate-500">{model.description}</p></button>)}</div>
        {activeModel && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-black">Kovat rajat</h2>
            <label className="mt-4 block text-sm font-bold">Maksimisiirtymä <span className="float-right">{activeModel.maxTravelMinutes} min</span><input type="range" min="15" max="90" value={activeModel.maxTravelMinutes} onChange={event => saveModels(models.map(model => model.id === activeModel.id ? { ...model, maxTravelMinutes: Number(event.target.value) } : model))} className="mt-2 w-full" /></label>
            <label className="mt-4 flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={activeModel.allowOvertime} onChange={event => saveModels(models.map(model => model.id === activeModel.id ? { ...model, allowOvertime: event.target.checked } : model))} />Salli ylityö</label>
            <h2 className="mt-6 font-black">Pisteytyspainot</h2>
            {([
              ['travel', 'Lyhyt siirtymä'],
              ['substituteRole', 'Sijaisen rooli'],
              ['familiarity', 'Kohteen tuntemus'],
              ['language', 'Yhteinen kieli'],
              ['loadBalance', 'Päivän tasainen kuorma'],
            ] as const).map(([key, label]) => (
              <label key={key} className="mt-4 block text-sm font-bold">{label}<span className="float-right">{activeModel.weights[key]}</span><input type="range" min="0" max="10" step="0.5" value={activeModel.weights[key]} onChange={event => saveModels(models.map(model => model.id === activeModel.id ? { ...model, weights: { ...model.weights, [key]: Number(event.target.value) } } : model))} className="mt-2 w-full" /></label>
            ))}
          </div>
        )}
      </section>
      <aside className="border-l border-slate-200 bg-white p-5">
        <h2 className="font-black">Reaaliaikainen esikatselu</h2>
        <p className="mt-1 text-xs text-slate-500">Esimerkkivuoro: Kontulan koti, 08:00–11:00</p>
        <div className="mt-4 space-y-2">
          {workers.slice(0, 8).map(worker => {
            const previewShift: Shift = { id: 'preview', date: activeDate, locationId: 'kohde-7', start: '08:00', end: '11:00', workerId: null, status: 'missing' }
            const issues = candidateIssues(worker, previewShift)
            return issues.length ? (
              <div key={worker.id} className="rounded-lg border border-red-200 bg-red-50 p-3"><div className="text-sm font-bold">{worker.name}</div><div className="mt-1 text-xs text-red-700">{issues.join(', ')}</div></div>
            ) : (
              <div key={worker.id} className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 p-3"><div><div className="text-sm font-bold">{worker.name}</div><div className="text-xs text-slate-500">Kelvollinen ehdokas</div></div><strong className="text-emerald-700">{candidateScore(worker, previewShift)}</strong></div>
            )
          })}
        </div>
      </aside>
    </main>
  )

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {storageNotice && <div role="alert" className="fixed left-[232px] top-[78px] z-50 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-900">{storageNotice}</div>}
      <p className="sr-only">Demoympäristö, kaikki tiedot ovat keksittyjä. Kirjautumista ei tarvita.</p>
      <AppChrome activePage={activePage} navigateToPage={navigateToPage} search={search} onSearchChange={setSearch} weekLabel={weekLabel(activeDate)} onPreviousWeek={() => setActiveDate(date => addDays(date, -7))} onNextWeek={() => setActiveDate(date => addDays(date, 7))} modelName={activeModel.name} onOpenAbsence={() => setAbsenceOpen(true)} />
      {activePage === 'workers' ? workersPage : activePage === 'orders' ? customersPage : activePage === 'areas' ? areasPage : activePage === 'settings' ? settingsPage : schedulePage}

      {absenceOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" role="dialog" aria-modal="true">
          <div className="w-[420px] rounded-xl bg-white p-5 shadow-2xl">
            <h2 className="text-lg font-black">Ilmoita poissaolo</h2>
            <label className="mt-4 block text-sm font-bold">Työntekijä<select value={absenceWorkerId} onChange={event => setAbsenceWorkerId(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3"><option value="">Valitse työntekijä</option>{workers.map(worker => <option key={worker.id} value={worker.id}>{worker.name}</option>)}</select></label>
            <div className="mt-4 grid grid-cols-2 gap-3"><label className="text-sm font-bold">Alkaa<input type="date" value={absenceStart} onChange={event => setAbsenceStart(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3" /></label><label className="text-sm font-bold">Päättyy<input type="date" value={absenceEnd} onChange={event => setAbsenceEnd(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3" /></label></div>
            <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setAbsenceOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold">Peruuta</button><button type="button" onClick={reportAbsence} disabled={!absenceWorkerId} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-black text-white disabled:opacity-40">Merkitse poissaolevaksi</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
