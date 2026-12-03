import { useEffect, useMemo, useState } from 'react'
import { AbsenceDialog } from './components/AbsenceDialog'
import { AppChrome } from './components/AppChrome'
import { CustomersPage } from './components/CustomersPage'
import { GuidedTaskNotifications } from './components/GuidedTaskNotifications'
import { OpenShiftLocationDialog } from './components/OpenShiftLocationDialog'
import { SchedulePage } from './components/SchedulePage'
import { SettingsPage } from './components/SettingsPage'
import { StartPage } from './components/StartPage'
import { WorkersPage } from './components/WorkersPage'
import { replacementModels } from './data/seed'
import { guidedTasks } from './data/guidedTasks'
import { canAccessLocalStorage, clearDemoStorage } from './data/storage'
import { generateExampleData } from './data/exampleData'
import { useHashNavigation } from './hooks/useHashNavigation'
import { useGuidedTaskProgress } from './hooks/useGuidedTaskProgress'
import { useSchedulingData } from './hooks/useSchedulingData'
import { searchDemoData } from './domain/demoSearch'
import { addDays, weekLabel } from './domain/demoDates'
import { hasAssignableWorker } from './domain/shiftEligibility'
import type { Absence, Location, ReplacementModel, Shift, Worker } from './domain/types'

export default function App() {
  const [seed] = useState(() => generateExampleData(new Date()))
  const [currentLocations, setCurrentLocations] = useState<Location[]>(seed.locations)
  const initialSelection = useMemo(() => {
    const assignableShift = seed.shifts.find(shift =>
      (shift.status === 'missing' || shift.status === 'unhandled') &&
      shift.date >= seed.today &&
      shift.date <= addDays(seed.today, 6) &&
      hasAssignableWorker(shift, seed.workers, seed.shifts, seed.locations, replacementModels[0]),
    )
    const shift = assignableShift ?? seed.shifts.find(item =>
      (item.status === 'missing' || item.status === 'unhandled') &&
      seed.locations.find(location => location.id === item.locationId)?.regionName === 'Helsinki Itä',
    ) ?? null
    return { area: seed.locations.find(location => location.id === shift?.locationId)?.regionName ?? 'Helsinki Itä', shift }
  }, [seed])

  const [workers, setWorkers] = useState<Worker[]>(seed.workers)
  const [shifts, setShifts] = useState<Shift[]>(seed.shifts)
  const [absences, setAbsences] = useState<Absence[]>([])
  const [activeDate, setActiveDate] = useState(seed.today)
  const [selectedArea, setSelectedArea] = useState(initialSelection.area)
  const [selectedShift, setSelectedShift] = useState<Shift | null>(initialSelection.shift)
  const [detailLocation, setDetailLocation] = useState<Location | null>(null)
  const [detailShift, setDetailShift] = useState<Shift | null>(null)
  const [search, setSearch] = useState('')
  const [workerPage, setWorkerPage] = useState(1)
  const [customerPage, setCustomerPage] = useState(1)
  const [absenceOpen, setAbsenceOpen] = useState(false)
  const [absenceWorkerId, setAbsenceWorkerId] = useState('')
  const [absenceStart, setAbsenceStart] = useState(seed.today)
  const [absenceEnd, setAbsenceEnd] = useState(seed.today)
  const [dragError, setDragError] = useState('')
  const [resetError, setResetError] = useState('')
  const [models, setModels] = useState<ReplacementModel[]>(replacementModels)
  const [openInfoId, setOpenInfoId] = useState<string | null>(null)
  const [activeModelId, setActiveModelId] = useState('perus')
  const { activePage, navigateToPage } = useHashNavigation()
  const { progress, notifications, recordEvent, resetProgress } = useGuidedTaskProgress()
  const activeModel = models.find(model => model.id === activeModelId) ?? models[0]
  const filteredBySearch = useMemo(() => searchDemoData(search, workers, currentLocations), [currentLocations, search, workers])
  const {
    areaNames,
    weekShifts,
    visibleOpenShifts,
    workerRows,
    customerRows,
    candidateIssues,
    rankedAreaCandidates,
    settingsPreviewShift,
    settingsPreviewLocation,
    settingsPreviewCandidates,
  } = useSchedulingData({
    activeDate,
    selectedArea,
    selectedShift,
    workers,
    shifts,
    absences,
    locations: currentLocations,
    seedShifts: seed.shifts,
    activeModel,
    searchResults: filteredBySearch,
    isSearching: Boolean(search.trim()),
  })

  useEffect(() => {
    if (!openInfoId) return
    function closeInfo(event: PointerEvent) {
      const info = document.getElementById(`info-${openInfoId}`)
      if (event.target instanceof Node && !info?.contains(event.target)) setOpenInfoId(null)
    }
    document.addEventListener('pointerdown', closeInfo)
    return () => document.removeEventListener('pointerdown', closeInfo)
  }, [openInfoId])

  function toggleInfo(id: string) {
    setOpenInfoId(current => current === id ? null : id)
  }

  function updateSearch(value: string) {
    setSearch(value)
    const results = searchDemoData(value, workers, currentLocations)
    const resultCount = results ? results.workers.length + results.locations.length : 0
    if (resultCount > 0) recordEvent({ type: 'search-results-found', resultCount })
  }

  function updateModels(next: ReplacementModel[]) {
    setModels(next)
  }

  function changeActiveModel(id: string) {
    if (id === activeModelId) return
    setActiveModelId(id)
    recordEvent({ type: 'model-changed' })
  }

  function updateScoreWeight(key: keyof ReplacementModel['weights'], value: number) {
    if (activeModel.weights[key] === value) return
    updateModels(models.map(model => model.id === activeModel.id
      ? { ...model, weights: { ...model.weights, [key]: value } }
      : model))
    recordEvent({ type: 'score-slider-moved' })
  }

  function assignShift(worker: Worker, shift: Shift) {
    const issues = candidateIssues(worker, shift)
    if (issues.length) {
      setDragError(issues.join('. '))
      return
    }
    const isOpenShift = shifts.some(item =>
      item.id === shift.id && (item.status === 'missing' || item.status === 'unhandled'),
    )
    setShifts(current => current.map(item => item.id === shift.id
      ? { ...item, date: shift.date, workerId: worker.id, status: 'resolved', note: `Siirto: ${worker.name}` }
      : item))
    setSelectedShift(null)
    setDragError('')
    if (isOpenShift) recordEvent({ type: 'open-shift-assigned', shiftId: shift.id, workerId: worker.id })
  }

  function removeLocation(location: Location) {
    if (!window.confirm(`Poistetaanko ${location.customerName ?? location.name} ja kaikki siihen liittyvät vuorot demosta?`)) return
    setCurrentLocations(current => current.filter(item => item.id !== location.id))
    setShifts(current => current.filter(shift => shift.locationId !== location.id))
    setSelectedShift(current => current?.locationId === location.id ? null : current)
    setDetailLocation(null)
    setDetailShift(null)
  }

  function resetDemo() {
    if (!window.confirm('Nollataanko demo? Kaikki tekemäsi muutokset poistetaan ja alkuperäinen demodata palautetaan.')) return
    if (!clearDemoStorage()) {
      if (!canAccessLocalStorage()) {
        window.location.reload()
        return
      }
      setResetError('Demomuutoksia ei voitu palauttaa. Selaimen tallennustilaa ei voitu tyhjentää.')
      return
    }
    window.location.reload()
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
      worker.id === absenceWorkerId ? { ...worker, sick: true } : worker,
    ))
    setShifts(current => current.map(shift =>
      shift.workerId === absenceWorkerId && shift.date >= absenceStart && shift.date <= absenceEnd
        ? { ...shift, workerId: null, status: 'missing' }
        : shift,
    ))
    setAbsenceOpen(false)
    recordEvent({ type: 'absence-recorded' })
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {activePage !== 'home' && <p className="sr-only">Demoympäristö, kaikki tiedot ovat keksittyjä. Kirjautumista ei tarvita.</p>}
      <AppChrome
        activePage={activePage}
        navigateToPage={navigateToPage}
        search={search}
        onSearchChange={updateSearch}
        searchResultCount={filteredBySearch ? filteredBySearch.workers.length + filteredBySearch.locations.length : null}
        weekLabel={weekLabel(activeDate)}
        onPreviousWeek={() => setActiveDate(date => addDays(date, -7))}
        onNextWeek={() => setActiveDate(date => addDays(date, 7))}
        models={models}
        activeModelId={activeModel.id}
        onModelChange={changeActiveModel}
        onOpenAbsence={() => setAbsenceOpen(true)}
        onResetDemo={resetDemo}
      />
      {activePage === 'home' && (
        <StartPage
          tasks={guidedTasks}
          taskProgress={progress}
          workerCount={workers.length}
          locationCount={currentLocations.length}
          openShiftCount={shifts.filter(shift => shift.status === 'missing' || shift.status === 'unhandled').length}
          onResetTasks={resetProgress}
          navigateToPage={navigateToPage}
        />
      )}
      {activePage === 'schedule' && (
        <SchedulePage
          areaNames={areaNames}
          selectedArea={selectedArea}
          onAreaChange={setSelectedArea}
          filteredBySearch={filteredBySearch}
          weekShifts={weekShifts}
          shifts={shifts}
          activeDate={activeDate}
          currentLocations={currentLocations}
          visibleOpenShifts={visibleOpenShifts}
          selectedShift={selectedShift}
          onSelectShift={setSelectedShift}
          onOpenLocation={(location, shift) => { setDetailLocation(location); setDetailShift(shift) }}
          onAssignShift={assignShift}
          candidateIssues={candidateIssues}
          rankedCandidates={rankedAreaCandidates}
          dragError={dragError}
        />
      )}
      {activePage === 'workers' && (
        <WorkersPage
          workers={workers}
          rows={workerRows}
          shifts={shifts}
          activeDate={activeDate}
          selectedArea={selectedArea}
          areaNames={areaNames}
          page={workerPage}
          onAreaChange={setSelectedArea}
          onPageChange={setWorkerPage}
        />
      )}
      {activePage === 'orders' && (
        <CustomersPage
          locations={currentLocations}
          rows={customerRows}
          workers={workers}
          selectedArea={selectedArea}
          areaNames={areaNames}
          page={customerPage}
          onAreaChange={setSelectedArea}
          onPageChange={setCustomerPage}
          onOpenDetails={location => { setDetailLocation(location); setDetailShift(null) }}
        />
      )}
      {activePage === 'settings' && (
        <SettingsPage
          models={models}
          activeModelId={activeModelId}
          activeModel={activeModel}
          onChangeModel={changeActiveModel}
          onUpdateModels={updateModels}
          onUpdateScoreWeight={updateScoreWeight}
          openInfoId={openInfoId}
          onToggleInfo={toggleInfo}
          previewShift={settingsPreviewShift}
          previewLocation={settingsPreviewLocation}
          previewCandidates={settingsPreviewCandidates}
        />
      )}
      {resetError && <div role="alert" className="fixed right-4 top-[80px] z-[60] rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-800">{resetError}</div>}
      {detailLocation && (
        <OpenShiftLocationDialog
          location={detailLocation}
          shift={detailShift ?? undefined}
          onClose={() => { setDetailLocation(null); setDetailShift(null) }}
          onRemove={() => removeLocation(detailLocation)}
        />
      )}
      <GuidedTaskNotifications notifications={notifications} />
      {absenceOpen && (
        <AbsenceDialog
          workers={workers}
          workerId={absenceWorkerId}
          startDate={absenceStart}
          endDate={absenceEnd}
          onWorkerChange={setAbsenceWorkerId}
          onStartDateChange={setAbsenceStart}
          onEndDateChange={setAbsenceEnd}
          onCancel={() => setAbsenceOpen(false)}
          onSave={reportAbsence}
        />
      )}
    </div>
  )
}
