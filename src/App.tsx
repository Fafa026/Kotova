import { useMemo, useRef, useState } from 'react'
import { locations } from './data/seed'
import { generateExampleData } from './data/exampleData'
import { DEMO_STORAGE_KEYS, clearDemoStorage, saveDemo } from './data/storage'
import type { ChangeLogEntry, DemoSnapshot, Shift, Worker } from './domain/types'
import { SchedulePage } from './components/SchedulePage'
import { ShiftDialogs } from './components/ShiftDialogs'
import { PreferencePage } from './components/PreferencePage'
import type { CleaningOrder } from './domain/types'
import { OrdersPage } from './components/OrdersPage'
import { WeeklyPage } from './components/WeeklyPage'
import { undoLastChange } from './state/demoState'
import { createScheduleActions } from './hooks/scheduleActions'
import { createOrderActions } from './hooks/orderActions'
import { createOrderShiftActions } from './hooks/orderShiftActions'
import { useModalDialog } from './hooks/useModalDialog'
import { copySnapshot, initialDemoState, ORDERS_KEY, shouldShowDemoGuide, STORAGE_KEY } from './state/demoInitialization'
import { AppChrome } from './components/AppChrome'
import { useHashNavigation } from './hooks/useHashNavigation'

function App() {
  const [seed] = useState(() => generateExampleData(new Date()))
  const [initial] = useState(() => initialDemoState(seed))
  const [snapshot, setSnapshot] = useState<DemoSnapshot>(initial.snapshot)
  const [orders, setOrders] = useState<CleaningOrder[]>(initial.orders)
  const [storageNotice, setStorageNotice] = useState(initial.notice)
  const [selectedDate, setSelectedDate] = useState(seed.today)
  const [viewMode, setViewMode] = useState<'location' | 'worker'>('location')
  const [changeLog, setChangeLog] = useState<ChangeLogEntry[]>([])
  const [editing, setEditing] = useState<Shift | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [validationMessage, setValidationMessage] = useState('')
  const [profileOpen, setProfileOpen] = useState(false)
  const [showLog, setShowLog] = useState(false)
  const { activePage, navigateToPage } = useHashNavigation()
  const [weeklyOrderId, setWeeklyOrderId] = useState<string | null>(null)
  const [sicknessWorkerId, setSicknessWorkerId] = useState('')
  const [sicknessOpen, setSicknessOpen] = useState(false)
  const [demoGuideOpen, setDemoGuideOpen] = useState(shouldShowDemoGuide)
  const sicknessDialogRef = useRef<HTMLDialogElement>(null)
  const shiftDialogRef = useRef<HTMLDialogElement>(null)
  useModalDialog(sicknessOpen, sicknessDialogRef)
  useModalDialog(Boolean(editing), shiftDialogRef)

  const dayShifts = useMemo(
    () => snapshot.shifts.filter(shift => shift.date === selectedDate),
    [snapshot.shifts, selectedDate],
  )
  const visibleShifts = useMemo(() => {
    return [...dayShifts].sort((a, b) => {
      if (viewMode === 'worker') {
        const aName = snapshot.workers.find(worker => worker.id === a.workerId)?.name ?? 'Ei tekijää'
        const bName = snapshot.workers.find(worker => worker.id === b.workerId)?.name ?? 'Ei tekijää'
        return aName.localeCompare(bName, 'fi')
      }
      const aLocation = locations.find(location => location.id === a.locationId)?.name ?? ''
      const bLocation = locations.find(location => location.id === b.locationId)?.name ?? ''
      return aLocation.localeCompare(bLocation, 'fi')
    })
  }, [dayShifts, snapshot.workers, viewMode])

  function persistSnapshot(next: DemoSnapshot) {
    if (!saveDemo(STORAGE_KEY, next)) {
      setStorageNotice('Selaimen tallennustila ei ole käytettävissä. Muutokset eivät säily sivun päivityksen jälkeen.')
    }
  }

  function persistOrders(next: CleaningOrder[]) {
    if (!saveDemo(ORDERS_KEY, next)) {
      setStorageNotice('Selaimen tallennustila ei ole käytettävissä. Muutokset eivät säily sivun päivityksen jälkeen.')
    }
  }

  function commit(nextWorkers: Worker[], nextShifts: Shift[], message: string, reason: string) {
    const next: DemoSnapshot = { workers: nextWorkers, shifts: nextShifts }
    const entry: ChangeLogEntry = {
      id: crypto.randomUUID(),
      at: new Date().toLocaleTimeString('fi-FI', { hour: '2-digit', minute: '2-digit' }),
      message,
      reason,
      snapshot: copySnapshot(snapshot),
      orders: structuredClone(orders),
    }
    setChangeLog(current => [entry, ...current])
    setSnapshot(next)
    persistSnapshot(next)
  }

  const {
    markSick,
    acceptReplacement,
    markUnhandled,
    saveShift,
    deleteShift,
    openNew,
    openEdit,
    updatePreferences,
  } = createScheduleActions({
    snapshot,
    selectedDate,
    editing,
    isNew,
    locations,
    setEditing,
    setIsNew,
    setValidationMessage,
    commit,
  })

  function undoLast() {
    const next = undoLastChange({ snapshot, orders, log: changeLog })
    if (next.log === changeLog) return
    setSnapshot(next.snapshot)
    setOrders(next.orders)
    persistSnapshot(next.snapshot)
    persistOrders(next.orders)
    setChangeLog(next.log)
  }

  function resetDemo() {
    const resetSeed = generateExampleData(new Date())
    const next = { workers: resetSeed.workers, shifts: resetSeed.shifts }
    setSnapshot(next)
    setOrders(resetSeed.orders)
    setChangeLog([])
    setSelectedDate(resetSeed.today)
    setValidationMessage('')
    setEditing(null)
    setSicknessOpen(false)
    setSicknessWorkerId('')
    setDemoGuideOpen(true)
    setStorageNotice(clearDemoStorage()
      ? ''
      : 'Selaimen tallennustilaa ei voitu tyhjentää. Nollaus näkyy tässä välilehdessä, mutta tallennetut tiedot voivat palautua päivityksen jälkeen.')
  }

  function dismissDemoGuide() {
    setDemoGuideOpen(false)
    try {
      localStorage.setItem(DEMO_STORAGE_KEYS.guideDismissed, 'true')
    } catch {
      setStorageNotice('Ohje piilotettiin tässä välilehdessä, mutta selaimen tallennustilaan ei voitu tallentaa valintaa.')
    }
  }

  function openSicknessDialog() {
    setSicknessWorkerId('')
    setSicknessOpen(true)
  }

  function saveOrders(nextOrders: CleaningOrder[]) {
    setOrders(nextOrders)
    persistOrders(nextOrders)
  }

  function toEndTime(startTime: string, duration: number) {
    const [h, m] = startTime.split(':').map(Number)
    const total = h * 60 + m + Math.round(duration * 60)
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
  }

  const { saveOrder, deleteOrder } = createOrderActions({
    orders,
    snapshot,
    locations,
    setSnapshot,
    persistSnapshot,
    saveOrders,
    toEndTime,
    commit,
  })

  const {
    getOrderAvailability,
    createAutomaticShifts,
    createShiftFromOrder,
    openShiftFromOrder,
  } = createOrderShiftActions({
    snapshot,
    orders,
    locations,
    setSnapshot,
    persistSnapshot,
    saveOrders,
    commit,
    toEndTime,
    setSelectedDate,
    navigateToPage,
    setEditing,
  })

  const missingShifts = dayShifts.filter(shift => shift.status === 'missing')
  const sicknessWorker = snapshot.workers.find(worker => worker.id === sicknessWorkerId)
  const sicknessAffected = sicknessWorker
    ? dayShifts.filter(shift => shift.workerId === sicknessWorker.id)
    : []

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <AppChrome
        activePage={activePage}
        navigateToPage={navigateToPage}
        resetDemo={resetDemo}
        profileOpen={profileOpen}
        onProfileToggle={() => setProfileOpen(open => !open)}
        storageNotice={storageNotice}
        onDismissStorage={() => setStorageNotice('')}
        validationMessage={validationMessage}
        isEditing={Boolean(editing)}
        demoGuideOpen={demoGuideOpen}
        onShowDemoGuide={() => setDemoGuideOpen(true)}
        onDismissDemoGuide={dismissDemoGuide}
      />

      {activePage === 'preferences' ? (
        <PreferencePage workers={snapshot.workers} onChange={updatePreferences} />
      ) : activePage === 'weekly' ? (
        <WeeklyPage
          workers={snapshot.workers}
          shifts={snapshot.shifts}
          locations={locations}
          orders={orders}
          onOpenShift={(shift) => {
            setSelectedDate(shift.date)
            setEditing({ ...shift })
            navigateToPage('schedule')
          }}
          onOpenOrder={(orderId) => {
            setWeeklyOrderId(orderId)
            navigateToPage('orders')
          }}
        />
      ) : activePage === 'orders' ? (
        <OrdersPage
          orders={orders}
          workers={snapshot.workers}
          onSave={saveOrder}
          onDelete={deleteOrder}
          onCreateShift={createShiftFromOrder}
          onOpenShift={openShiftFromOrder}
          getAvailability={getOrderAvailability}
          locations={locations}
          onCreateAutomatic={createAutomaticShifts}
          initialOrderId={weeklyOrderId}
        />
      ) : (
        <SchedulePage
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onOpenSicknessDialog={openSicknessDialog}
          onCreateShift={openNew}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          showLog={showLog}
          onToggleLog={() => setShowLog(value => !value)}
          visibleShifts={visibleShifts}
          missingShifts={missingShifts}
          shifts={snapshot.shifts}
          workers={snapshot.workers}
          locations={locations}
          changeLog={changeLog}
          onEditShift={openEdit}
          onAcceptReplacement={acceptReplacement}
          onMarkUnhandled={markUnhandled}
          onUndoLast={undoLast}
        />
      )}

      <ShiftDialogs
        sicknessOpen={sicknessOpen}
        sicknessDialogRef={sicknessDialogRef}
        sicknessWorkerId={sicknessWorkerId}
        onSicknessWorkerChange={setSicknessWorkerId}
        onSicknessOpenChange={setSicknessOpen}
        workers={snapshot.workers}
        sicknessWorker={sicknessWorker}
        sicknessAffected={sicknessAffected}
        selectedDate={selectedDate}
        locations={locations}
        onMarkSick={markSick}
        editing={editing}
        shiftDialogRef={shiftDialogRef}
        isNew={isNew}
        validationMessage={validationMessage}
        onSaveShift={saveShift}
        onEditingChange={setEditing}
        onDeleteShift={deleteShift}
      />
    </div>
  )
}

export default App
