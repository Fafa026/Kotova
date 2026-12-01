import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { locations } from './data/seed'
import { generateExampleData } from './data/exampleData'
import { DEMO_STORAGE_KEYS, clearDemoStorage, isCleaningOrderList, isDemoSnapshot, loadDemo, saveDemo } from './data/storage'
import { suggestReplacement } from './domain/replacement'
import { validateAssignment } from './domain/validation'
import type { ChangeLogEntry, DemoSnapshot, Shift, Worker } from './domain/types'
import { StatusBadge } from './components/StatusBadge'
import { PreferencePage } from './components/PreferencePage'
import type { WorkerPreferences } from './domain/types'
import type { CleaningOrder } from './domain/types'
import { OrdersPage } from './components/OrdersPage'
import { WeeklyPage } from './components/WeeklyPage'
import { scheduleOrderSave } from './domain/orderScheduling'
import { undoLastChange } from './state/demoState'
import { formatLocalDate } from './data/demoDates'
import { useModalDialog } from './hooks/useModalDialog'
import { hashForPage, pageFromHash } from './domain/routes'
import type { AppPage } from './domain/routes'

const STORAGE_KEY = DEMO_STORAGE_KEYS.workforce
const ORDERS_KEY = DEMO_STORAGE_KEYS.orders

function isStoredSnapshot(value: unknown): value is DemoSnapshot {
  return isDemoSnapshot(value) &&
    value.shifts.every(shift =>
      locations.some(location => location.id === shift.locationId) &&
      (shift.workerId === null || value.workers.some(worker => worker.id === shift.workerId)),
    )
}

interface InitialDemoState {
  snapshot: DemoSnapshot
  orders: CleaningOrder[]
  notice: string
}

function initialDemoState(seed: ReturnType<typeof generateExampleData>): InitialDemoState {
  const defaultSnapshot = { workers: seed.workers, shifts: seed.shifts }
  const snapshotResult = loadDemo(STORAGE_KEY, defaultSnapshot, isStoredSnapshot)
  const ordersResult = loadDemo(ORDERS_KEY, seed.orders, isCleaningOrderList)
  const legacyLocations: Record<string, string> = {
    kuutio: 'aino',
    pikkupolku: 'matti',
    aalto: 'laura',
    metsola: 'olli',
    ranta: 'sanna',
    portti: 'henna',
  }
  const snapshot = {
    workers: snapshotResult.data.workers.map(worker => {
      const seedWorker = seed.workers.find(seed => seed.id === worker.id)
      return { ...seedWorker, ...worker, preferences: worker.preferences ?? seedWorker?.preferences }
    }),
    shifts: snapshotResult.data.shifts.map(shift => ({
      ...shift,
      locationId: legacyLocations[shift.locationId] ?? shift.locationId,
    })),
  }
  const recovered = snapshotResult.recovered || ordersResult.recovered
  const storageAvailable = (!snapshotResult.recovered || saveDemo(STORAGE_KEY, defaultSnapshot)) &&
    (!ordersResult.recovered || saveDemo(ORDERS_KEY, seed.orders))
  const notice = recovered
    ? storageAvailable
      ? 'Tallennettu demodata oli virheellinen tai vanhentunut. Esimerkkidata palautettiin.'
      : 'Tallennettu demodata oli virheellinen tai vanhentunut. Esimerkkidata palautettiin, mutta selaintallennus ei ole käytettävissä.'
    : ''
  return { snapshot, orders: ordersResult.data, notice }
}

function copySnapshot(snapshot: DemoSnapshot): DemoSnapshot {
  return { workers: structuredClone(snapshot.workers), shifts: structuredClone(snapshot.shifts) }
}

function horizonAfter84Days(date: string) {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + 84)
  const y = value.getFullYear()
  const m = String(value.getMonth() + 1).padStart(2, '0')
  const d = String(value.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function shouldShowDemoGuide(): boolean {
  try {
    return localStorage.getItem(DEMO_STORAGE_KEYS.guideDismissed) !== 'true'
  } catch {
    return true
  }
}

function timeLabel(time: string) {
  return time
}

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
  const [activePage, setActivePage] = useState<AppPage>(() => pageFromHash(window.location.hash || '#/'))
  const [weeklyOrderId, setWeeklyOrderId] = useState<string | null>(null)
  const [sicknessWorkerId, setSicknessWorkerId] = useState('')
  const [sicknessOpen, setSicknessOpen] = useState(false)
  const [demoGuideOpen, setDemoGuideOpen] = useState(shouldShowDemoGuide)
  const sicknessDialogRef = useRef<HTMLDialogElement>(null)
  const shiftDialogRef = useRef<HTMLDialogElement>(null)
  useModalDialog(sicknessOpen, sicknessDialogRef)
  useModalDialog(Boolean(editing), shiftDialogRef)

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

  function markSick(workerId: string) {
    const worker = snapshot.workers.find(item => item.id === workerId)!
    const affected = snapshot.shifts.filter(shift => shift.workerId === workerId && shift.date === selectedDate)
    const nextWorkers = snapshot.workers.map(item => item.id === workerId ? { ...item, sick: true } : item)
    const nextShifts = snapshot.shifts.map(shift =>
      affected.some(item => item.id === shift.id) ? { ...shift, status: 'missing' as const, workerId: null } : shift,
    )
    commit(nextWorkers, nextShifts, `${worker.name} merkitty sairaaksi`, 'Sairastuminen tänään')
  }

  function openSicknessDialog() {
    setSicknessWorkerId('')
    setSicknessOpen(true)
  }

  function acceptReplacement(shift: Shift, worker: Worker) {
    const location = locations.find(item => item.id === shift.locationId)!
    const issues = validateAssignment(worker, shift, snapshot.shifts, location)
    if (issues.length) {
      setValidationMessage(issues.map(issue => issue.message).join(' '))
      return
    }
    setValidationMessage('')
    const nextShifts = snapshot.shifts.map(item =>
      item.id === shift.id ? { ...item, workerId: worker.id, status: 'resolved' as const } : item,
    )
    commit(snapshot.workers, nextShifts, `${location.name}: ${worker.name} hyväksyttiin`, 'Sairastumisen korvaus')
  }

  function markUnhandled(shift: Shift) {
    const nextShifts = snapshot.shifts.map(item => item.id === shift.id ? { ...item, status: 'unhandled' as const } : item)
    commit(snapshot.workers, nextShifts, 'Vuoro merkittiin hoitamattomaksi', 'Korvaajaa ei löytynyt')
  }

  function saveShift(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing) return
    const form = new FormData(event.currentTarget)
    const workerId = String(form.get('worker') || '') || null
    const candidate: Shift = {
      ...editing,
      date: String(form.get('date')),
      start: String(form.get('start')),
      end: String(form.get('end')),
      locationId: String(form.get('location')),
      workerId,
      status: workerId ? 'normal' : 'missing',
    }
    if (workerId) {
      const worker = snapshot.workers.find(item => item.id === workerId)!
      const location = locations.find(item => item.id === candidate.locationId)!
      const issues = validateAssignment(worker, candidate, snapshot.shifts, location)
      if (issues.length) {
        setValidationMessage(issues.map(issue => issue.message).join(' '))
        return
      }
    }
    const nextShifts = isNew
      ? [...snapshot.shifts, candidate]
      : snapshot.shifts.map(item => item.id === candidate.id ? candidate : item)
    commit(snapshot.workers, nextShifts, `${locations.find(item => item.id === candidate.locationId)?.name} päivitettiin`, 'Vuoron lisäys tai muokkaus')
    setEditing(null)
    setValidationMessage('')
  }

  function deleteShift(shift: Shift) {
    commit(snapshot.workers, snapshot.shifts.filter(item => item.id !== shift.id), 'Vuoro poistettiin', 'Kohde muutettu')
    setEditing(null)
  }

  function openNew() {
    setIsNew(true)
    setValidationMessage('')
    setEditing({
      id: crypto.randomUUID(),
      date: selectedDate,
      locationId: locations[0].id,
      start: '08:00',
      end: '11:00',
      workerId: snapshot.workers[0].id,
      status: 'normal',
    })
  }

  function openEdit(shift: Shift) {
    setIsNew(false)
    setValidationMessage('')
    setEditing({ ...shift })
  }

  function updatePreferences(workerId: string, preferences: WorkerPreferences) {
    const nextWorkers = snapshot.workers.map(worker =>
      worker.id === workerId ? { ...worker, preferences } : worker,
    )
    commit(nextWorkers, snapshot.shifts, 'Työvuorotoiveita päivitettiin', 'Työntekijän oma toive')
  }

  function saveOrders(nextOrders: CleaningOrder[]) {
    setOrders(nextOrders)
    persistOrders(nextOrders)
  }

  function saveOrder(order: CleaningOrder) {
    const oldOrder = orders.find(item => item.id === order.id)
    let nextOrders = orders.some(item => item.id === order.id)
      ? orders.map(item => item.id === order.id ? order : item)
      : [...orders, order]
    let nextShifts = snapshot.shifts
    let shouldCommit = false
    let changeMessage = ''
    let changeReason = ''

    if (oldOrder?.linkedShiftId) {
      const linkedShift = nextShifts.find(shift => shift.id === oldOrder.linkedShiftId)
      if (linkedShift && (
        oldOrder.date !== order.date ||
        oldOrder.startTime !== order.startTime ||
        oldOrder.duration !== order.duration
      ) && window.confirm('Tilaus muutettiin vuoron luomisen jälkeen. Päivitetäänkö liittyvä vuoro uusilla tiedoilla?')) {
        const end = toEndTime(order.startTime, order.duration)
        nextShifts = nextShifts.map(shift =>
          shift.id === linkedShift.id
            ? { ...shift, date: order.date, start: order.startTime, end, status: 'normal' as const }
            : shift,
        )
        shouldCommit = true
        changeMessage = `${order.number}: liittyvää vuoroa päivitettiin`
        changeReason = 'Tilauksen muokkaus'
      }
    }

    if (order.status === 'peruttu' && oldOrder?.linkedShiftId) {
      if (window.confirm('Tilaus peruutettiin. Poistetaanko myös siihen liittyvä vuoro?')) {
        nextShifts = nextShifts.filter(shift => shift.id !== oldOrder.linkedShiftId)
        shouldCommit = true
        changeMessage = `${order.number}: liittyvä vuoro poistettiin`
        changeReason = 'Tilauksen peruutus'
        nextOrders = nextOrders.map(item =>
          item.id === order.id ? { ...item, linkedShiftId: null } : item,
        )
      }
    }

    const today = formatLocalDate(new Date())
    const generated = scheduleOrderSave(
      oldOrder,
      order,
      nextShifts,
      snapshot.workers,
      locations,
      today,
      horizonAfter84Days(today),
    )
    if (generated) {
      nextShifts = generated.shifts
      const linkedShift = generated.shifts.find(shift =>
        shift.linkedOrderId === order.id && shift.date >= today,
      )
      nextOrders = nextOrders.map(item =>
        item.id === order.id ? { ...item, linkedShiftId: linkedShift?.id ?? null } : item,
      )
      shouldCommit = true
      changeMessage = `${order.number}: vuorot päivitettiin automaattisesti`
      changeReason = 'Tilauksen sopimus- tai vuoroitustila'
    }

    if (shouldCommit) commit(snapshot.workers, nextShifts, changeMessage, changeReason)
    saveOrders(nextOrders)
  }

  function deleteOrder(orderId: string) {
    const order = orders.find(item => item.id === orderId)
    if (order?.linkedShiftId && window.confirm('Tilaukseen liittyvä vuoro poistetaan myös. Jatketaanko?')) {
      const nextSnapshot = {
        workers: snapshot.workers,
        shifts: snapshot.shifts.filter(shift => shift.id !== order.linkedShiftId),
      }
      setSnapshot(nextSnapshot)
      persistSnapshot(nextSnapshot)
    }
    saveOrders(orders.filter(item => item.id !== orderId))
  }

  function toEndTime(startTime: string, duration: number) {
    const [h, m] = startTime.split(':').map(Number)
    const total = h * 60 + m + Math.round(duration * 60)
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
  }

  function getOrderAvailability(order: CleaningOrder) {
    const location = locations.find(item =>
      item.name === order.locationName || item.address === order.address,
    ) ?? {
      id: `order-location-${order.id}`,
      name: order.locationName,
      address: order.address,
      requiredSkill: order.cleaningType,
      familiarWorkerIds: order.preferredWorkerId ? [order.preferredWorkerId] : [],
      area: order.area,
      pets: '',
    }
    const candidate: Shift = {
      id: `availability-${order.id}`,
      date: order.date,
      locationId: location.id,
      start: order.startTime,
      end: toEndTime(order.startTime, order.duration),
      workerId: null,
      status: 'missing',
    }
    const alternativeNames = suggestReplacement(candidate, snapshot.workers, [...locations, location], snapshot.shifts)
      .map(suggestion => suggestion.worker.name)
    let preferredStatus = 'Ei toivottua työntekijää'
    if (order.preferredWorkerId) {
      const preferred = snapshot.workers.find(worker => worker.id === order.preferredWorkerId)
      if (!preferred) {
        preferredStatus = 'Toivottu työntekijä puuttuu demodatasta'
      } else if (preferred.sick) {
        preferredStatus = `${preferred.name} on sairaana`
      } else if (preferred.preferences?.dayOffs.includes(order.date)) {
        preferredStatus = `${preferred.name} on vapaa ${order.date}`
      } else {
        const issues = validateAssignment(preferred, candidate, snapshot.shifts, location)
        if (issues.length) {
          preferredStatus = `${preferred.name}: ${issues.map(issue => issue.message).join(' ')}`
        } else {
          preferredStatus = `${preferred.name} on vapaa ja sopii vuoroon`
        }
      }
    }
    return {
      preferredStatus,
      alternativeCount: alternativeNames.length,
      alternativeNames,
    }
  }

  function createAutomaticShifts(date: string): { created: number; skipped: number; message: string } {
    let workingShifts = snapshot.shifts.map(shift => ({ ...shift }))
    let workingOrders = orders.map(order => ({ ...order }))
    let created = 0
    let skipped = 0

    for (const order of workingOrders) {
      if (
        order.date !== date ||
        order.status === 'peruttu' ||
        order.status === 'vuoroitettu' ||
        order.status === 'tehty' ||
        order.linkedShiftId
      ) continue

      const location = locations.find(item =>
        item.name === order.locationName || item.address === order.address,
      ) ?? locations[0]

      const candidate: Shift = {
        id: crypto.randomUUID(),
        date: order.date,
        locationId: location.id,
        start: order.startTime,
        end: toEndTime(order.startTime, order.duration),
        workerId: null,
        status: 'missing',
      }

      let mandatoryPreferenceUnavailable = false
      if (order.preferredWorkerId) {
        const preferred = snapshot.workers.find(worker => worker.id === order.preferredWorkerId)
        if (preferred) {
          const dayOff = preferred.preferences?.dayOffs.includes(order.date) ?? false
          const issues = validateAssignment(preferred, candidate, workingShifts, location)
          if (!preferred.sick && !dayOff && !issues.length) {
            candidate.workerId = preferred.id
            candidate.status = 'resolved'
          } else if (order.preferenceStrength === 'pakollinen') {
            mandatoryPreferenceUnavailable = true
          }
        } else if (order.preferenceStrength === 'pakollinen') {
          mandatoryPreferenceUnavailable = true
        }
      }

      if (!candidate.workerId && !mandatoryPreferenceUnavailable) {
        const suggestions = suggestReplacement(candidate, snapshot.workers, [...locations, location], workingShifts)
        if (suggestions.length) {
          candidate.workerId = suggestions[0].worker.id
          candidate.status = 'resolved'
        }
      }

      workingShifts = [...workingShifts, candidate]
      workingOrders = workingOrders.map(item =>
        item.id === order.id
          ? { ...item, status: 'vuoroitettu' as const, linkedShiftId: candidate.id }
          : item,
      )
      created++
    }

    const nextSnapshot = { workers: snapshot.workers, shifts: workingShifts }
    setSnapshot(nextSnapshot)
    persistSnapshot(nextSnapshot)
    saveOrders(workingOrders)
    if (created) {
      commit(snapshot.workers, workingShifts, `${created} tilauksen vuoro luotiin automaattisesti`, 'Automaattinen vuoronluonti')
    }

    return {
      created,
      skipped,
      message: created
        ? `${created} vuoroa luotu${skipped ? `, ${skipped} tilauksen vuoro ohitettiin` : ''}.`
        : 'Vuoroja ei voitu luoda. Tarkista pakolliset toiveet tai työvuorot.',
    }
  }

  function createShiftFromOrder(order: CleaningOrder): { success: boolean; message: string } {
    if (order.status === 'peruttu') {
      return { success: false, message: 'Peruttua tilausta ei voi muuttaa vuoroksi.' }
    }
    const location = locations.find(item =>
      item.name === order.locationName || item.address === order.address,
    ) ?? {
      id: `order-location-${order.id}`,
      name: order.locationName,
      address: order.address,
      requiredSkill: order.cleaningType,
      familiarWorkerIds: order.preferredWorkerId ? [order.preferredWorkerId] : [],
      area: order.area,
      pets: '',
    }

    const candidate: Shift = {
      id: crypto.randomUUID(),
      date: order.date,
      locationId: location.id,
      start: order.startTime,
      end: toEndTime(order.startTime, order.duration),
      workerId: null,
      status: 'missing',
    }

    let mandatoryPreferenceUnavailable = false
    const preferred = order.preferredWorkerId
      ? snapshot.workers.find(worker => worker.id === order.preferredWorkerId)
      : undefined
    if (preferred) {
      const dayOff = preferred.preferences?.dayOffs.includes(order.date) ?? false
      const preferredIssues = validateAssignment(preferred, candidate, snapshot.shifts, location)
      if (!preferred.sick && !dayOff && !preferredIssues.length) {
        candidate.workerId = preferred.id
        candidate.status = 'resolved'
      } else if (order.preferenceStrength === 'pakollinen') {
        mandatoryPreferenceUnavailable = true
      }
    } else if (order.preferredWorkerId && order.preferenceStrength === 'pakollinen') {
      mandatoryPreferenceUnavailable = true
    }

    if (!candidate.workerId && !mandatoryPreferenceUnavailable) {
      const suggestions = suggestReplacement(candidate, snapshot.workers, [...locations, location], snapshot.shifts)
      if (suggestions.length) {
        candidate.workerId = suggestions[0].worker.id
        candidate.status = 'resolved'
      }
    }

    if (!candidate.workerId) {
      candidate.status = 'missing'
    }

    const nextShifts = [...snapshot.shifts, candidate]
    const nextSnapshot = { workers: snapshot.workers, shifts: nextShifts }
    setSnapshot(nextSnapshot)
    persistSnapshot(nextSnapshot)

    const nextOrders = orders.map(item =>
      item.id === order.id
        ? { ...item, status: 'vuoroitettu' as const, linkedShiftId: candidate.id }
        : item,
    )
    saveOrders(nextOrders)
    commit(snapshot.workers, nextShifts, `${order.number}: vuoro luotiin tilauksesta`, 'Tilauksesta vuoroksi')
    return {
      success: true,
      message: candidate.workerId
        ? `Vuoro luotiin ja osoitettiin ${snapshot.workers.find(worker => worker.id === candidate.workerId)?.name}.`
        : 'Vuoro luotiin tilaan Ei tekijää. Valitse korvaaja suoritustilanteesta.',
    }
  }

  function openShiftFromOrder(shiftId: string) {
    const shift = snapshot.shifts.find(item => item.id === shiftId)
    if (!shift) return
    setSelectedDate(shift.date)
    navigateToPage('schedule')
    setEditing(shift)
  }

  const missingShifts = dayShifts.filter(shift => shift.status === 'missing')
  const sicknessWorker = snapshot.workers.find(worker => worker.id === sicknessWorkerId)
  const sicknessAffected = sicknessWorker
    ? dayShifts.filter(shift => shift.workerId === sicknessWorker.id)
    : []

  return (
    <div className="min-h-screen bg-[#f5f8fc] text-[#202a3a]">
      <header className="sticky top-0 z-30 min-h-[72px] border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-[72px] max-w-[1280px] flex-wrap items-center justify-between gap-y-2 px-4 py-2 lg:h-full lg:flex-nowrap lg:px-8 lg:py-0">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-[#1d4b9a] text-lg font-black text-white">K</div>
            <div>
              <div className="font-extrabold leading-tight">Kotova</div>
              <div className="text-xs text-slate-500">Vuorosuunnittelu</div>
            </div>
          </div>
          <nav className="order-3 flex basis-full items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 sm:order-none sm:basis-auto" aria-label="Päänavigaatio">
            <button
              className={`rounded-md px-2 py-2 text-sm font-bold lg:px-3 ${activePage === 'schedule' ? 'bg-white text-[#1d4b9a] shadow-sm' : 'text-slate-500'}`}
              aria-current={activePage === 'schedule' ? 'page' : undefined}
              onClick={() => navigateToPage('schedule')}
            >
              Vuorot
            </button>
            <button
              className={`rounded-md px-2 py-2 text-sm font-bold lg:px-3 ${activePage === 'preferences' ? 'bg-white text-[#1d4b9a] shadow-sm' : 'text-slate-500'}`}
              aria-current={activePage === 'preferences' ? 'page' : undefined}
              onClick={() => navigateToPage('preferences')}
            >
              Työtoiveet
            </button>
            <button
              className={`rounded-md px-2 py-2 text-sm font-bold lg:px-3 ${activePage === 'orders' ? 'bg-white text-[#1d4b9a] shadow-sm' : 'text-slate-500'}`}
              aria-current={activePage === 'orders' ? 'page' : undefined}
              onClick={() => navigateToPage('orders')}
            >
              Tilaukset
            </button>
            <button
              className={`rounded-md px-2 py-2 text-sm font-bold lg:px-3 ${activePage === 'weekly' ? 'bg-white text-[#1d4b9a] shadow-sm' : 'text-slate-500'}`}
              aria-current={activePage === 'weekly' ? 'page' : undefined}
              onClick={() => navigateToPage('weekly')}
            >
              Viikkolista
            </button>
          </nav>
          <div className="flex items-center gap-3">
            <button className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600" onClick={resetDemo} aria-label="Nollaa demodata">Nollaa</button>
            <div className="relative">
              <button className="grid h-10 w-10 place-items-center rounded-full border-2 border-white bg-[#dce8f7] text-xs font-black text-[#173e7a] shadow ring-1 ring-slate-200" onClick={() => setProfileOpen(open => !open)} aria-label="Profiili Emilia Koskinen">EK</button>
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
        <div className="mx-auto mt-4 flex max-w-[1280px] items-start justify-between gap-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-950" role="alert">
          <span>{storageNotice}</span>
          <button type="button" className="shrink-0 rounded px-2 py-1 underline" onClick={() => setStorageNotice('')} aria-label="Sulje ilmoitus">Sulje</button>
        </div>
      )}
      {validationMessage && !editing && (
        <div className="mx-auto mt-3 max-w-[1280px] px-5 lg:px-8" role="alert">
          <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-red-900">
            {validationMessage} Tarkista työntekijän saatavuus tai avaa vuoron muokkaus ja korjaa osoitus.
          </p>
        </div>
      )}

      <div className="mx-auto mt-3 max-w-[1280px] px-5 lg:px-8">
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-900">
          Demoympäristö, kaikki tiedot ovat keksittyjä. Kirjautumista ei tarvita.
        </p>
        {demoGuideOpen && (
          <section className="mt-3 rounded-xl border border-blue-200 bg-white p-4 shadow-sm" aria-labelledby="demo-guide-heading">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="demo-guide-heading" className="font-black">Kolmen minuutin kokeilupolku</h2>
                <ol className="mt-2 list-inside list-decimal space-y-1 text-sm leading-6 text-slate-700">
                  <li>Merkitse päivän vuorossa oleva työntekijä sairaaksi.</li>
                  <li>Tarkista korvaajaehdotukset ja hyväksy sopiva ehdokas.</li>
                  <li>Kokeile virheellistä työntekijäosoitusta ja lue näytetty perustelu.</li>
                  <li>Avaa muutosloki ja peru viimeisin muutos.</li>
                </ol>
              </div>
              <button
                type="button"
                className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold"
                onClick={dismissDemoGuide}
                aria-label="Sulje kokeiluohje"
              >
                Sulje ohje
              </button>
            </div>
          </section>
        )}
      </div>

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
      <main className="mx-auto max-w-[1280px] px-5 py-7 lg:px-8">
        <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-slate-600">Päivän työjako</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight">Kotisiivoukset</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm" type="date" value={selectedDate} onChange={event => setSelectedDate(event.target.value)} aria-label="Valitse päivä" />
            <button
              type="button"
              className="h-11 rounded-lg border border-red-200 bg-red-50 px-4 text-sm font-extrabold text-red-700"
              onClick={openSicknessDialog}
              aria-haspopup="dialog"
            >
              Poikkeustilanne: sairaus
            </button>
            <button className="h-11 rounded-lg bg-[#1d4b9a] px-4 text-sm font-extrabold text-white" onClick={openNew}>+ Lisää vuoro</button>
          </div>
        </div>

        <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex rounded-lg border border-slate-200 bg-white p-1">
                <button aria-pressed={viewMode === 'location'} className={`rounded-md px-3 py-2 text-sm font-bold ${viewMode === 'location' ? 'bg-[#edf3fc] text-[#1d4b9a]' : 'text-slate-500'}`} onClick={() => setViewMode('location')}>Kohteittain</button>
                <button aria-pressed={viewMode === 'worker'} className={`rounded-md px-3 py-2 text-sm font-bold ${viewMode === 'worker' ? 'bg-[#edf3fc] text-[#1d4b9a]' : 'text-slate-500'}`} onClick={() => setViewMode('worker')}>Työntekijöittäin</button>
              </div>
              <button className="text-sm font-bold text-slate-600" onClick={() => setShowLog(value => !value)}>{showLog ? 'Piilota muutosloki' : 'Näytä muutosloki'}</button>
            </div>

            <div className="space-y-3">
              {visibleShifts.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-700" role="status">
                  Tälle päivälle ei ole vuoroja. Valitse toinen päivä tai lisää uusi vuoro.
                </div>
              )}
              {visibleShifts.map(shift => {
                const location = locations.find(item => item.id === shift.locationId)!
                const worker = snapshot.workers.find(item => item.id === shift.workerId)
                const statusStyle = shift.status === 'missing' ? 'border-red-300 bg-red-50' : shift.status === 'resolved' ? 'border-emerald-300 bg-emerald-50' : shift.status === 'unhandled' ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white'
                return (
                  <article key={shift.id} className={`grid gap-3 rounded-xl border p-4 md:grid-cols-[76px_minmax(0,1fr)_180px_auto] md:items-center ${statusStyle}`}>
                    <time className="text-sm font-black">{timeLabel(shift.start)}–{shift.end}</time>
                    <button className="text-left" onClick={() => openEdit(shift)}>
                      <strong className="block">{location.name}</strong>
                      <span className="text-sm text-slate-600">{location.address} · {location.requiredSkill}</span>
                    </button>
                    <div>
                      {worker && <><span className="block text-sm font-bold">{worker.name}</span><span className="text-xs text-slate-500">{worker.skills.join(', ')}</span></>}
                      <StatusBadge status={shift.status} />
                    </div>
                    <button className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold" onClick={() => openEdit(shift)}>Muokkaa</button>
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
                  const suggestions = suggestReplacement(shift, snapshot.workers, locations, snapshot.shifts)
                  return (
                    <div key={shift.id} className="mt-4 border-t border-slate-100 pt-4">
                      <strong className="block text-sm">{location.name}</strong>
                      {suggestions.length ? suggestions.slice(0, 3).map(suggestion => (
                        <div key={suggestion.worker.id} className="mt-2 rounded-lg bg-slate-50 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <strong className="text-sm">{suggestion.worker.name}</strong>
                            <button className="rounded-md bg-emerald-700 px-2 py-1 text-xs font-black text-white" onClick={() => acceptReplacement(shift, suggestion.worker)}>Hyväksy</button>
                          </div>
                          <p className="mt-1 text-xs leading-5 text-slate-600">{suggestion.reason}</p>
                        </div>
                      )) : (
                        <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
                          <p className="text-sm font-bold text-amber-900">Sopivaa tekijää ei löytynyt.</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <button className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-bold" onClick={() => openEdit(shift)}>Siirrä vuoro</button>
                            <button className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-bold" onClick={() => markUnhandled(shift)}>Merkitse hoitamattomaksi</button>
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
                  <button className="text-xs font-black text-[#1d4b9a] disabled:text-slate-500" onClick={undoLast} disabled={!changeLog.length}>Peru viimeisin muutos</button>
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
      )}

      {sicknessOpen && (
        <dialog ref={sicknessDialogRef} className="fixed inset-0 z-50 m-auto max-h-[90vh] w-[min(620px,calc(100vw-32px))] overflow-y-auto rounded-2xl border-0 p-0 shadow-2xl" aria-labelledby="sickness-dialog-heading" onCancel={event => { event.preventDefault(); setSicknessOpen(false) }}>
          <div className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-red-800">Poikkeustilanne</p>
                <h2 id="sickness-dialog-heading" className="mt-1 text-xl font-black">Merkkaa työntekijä sairaaksi</h2>
              </div>
              <button type="button" className="grid h-8 w-8 place-items-center rounded-full bg-slate-100" onClick={() => setSicknessOpen(false)} aria-label="Sulje">×</button>
            </div>

            <label className="mt-5 grid gap-2 text-sm font-bold">
              Työntekijä
              <select
                className="h-11 rounded-lg border border-slate-200 px-3"
                value={sicknessWorkerId}
                onChange={event => setSicknessWorkerId(event.target.value)}
              >
                <option value="">Valitse työntekijä</option>
                {snapshot.workers.filter(worker => !worker.sick).map(worker => (
                  <option key={worker.id} value={worker.id}>{worker.name}</option>
                ))}
              </select>
            </label>

            {sicknessWorker && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
                <strong className="block text-sm text-red-800">{sicknessWorker.name}</strong>
                {sicknessAffected.length ? (
                  <>
                    <p className="mt-1 text-sm text-red-700">
                      Tästä päivämäärästä ({selectedDate}) siirretään {sicknessAffected.length} vuoroa korvaajaehdotuksiin.
                    </p>
                    <ul className="mt-3 space-y-2">
                      {sicknessAffected.map(shift => {
                        const location = locations.find(item => item.id === shift.locationId)!
                        return (
                          <li key={shift.id} className="rounded-lg bg-white px-3 py-2 text-sm">
                            <strong>{location.name}</strong>
                            <span className="ml-2 text-slate-500">{shift.start}–{shift.end}</span>
                          </li>
                        )
                      })}
                    </ul>
                  </>
                ) : (
                  <p className="mt-1 text-sm text-red-700">Tälle työntekijälle ei ole vuoroja valittuna päivänä. Valitse toinen päivä tai työntekijä.</p>
                )}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold" onClick={() => setSicknessOpen(false)}>Peruuta</button>
              <button
                type="button"
                disabled={!sicknessWorker}
                className="rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                onClick={() => {
                  markSick(sicknessWorkerId)
                  setSicknessOpen(false)
                  setSicknessWorkerId('')
                }}
              >
                Vahvista poissaolo
              </button>
            </div>
          </div>
        </dialog>
      )}

      {editing && (
        <dialog ref={shiftDialogRef} className="fixed inset-0 z-50 m-auto max-h-[90vh] w-[min(620px,calc(100vw-32px))] rounded-2xl border-0 p-0 shadow-2xl" aria-labelledby="shift-dialog-heading" onCancel={event => { event.preventDefault(); setEditing(null) }}>
          <form className="p-6" onSubmit={saveShift}>
            <div className="flex items-start justify-between">
              <div><p className="text-xs font-black uppercase text-slate-500">{isNew ? 'Uusi vuoro' : 'Muokkaa vuoroa'}</p><h2 id="shift-dialog-heading" className="mt-1 text-xl font-black">Vuoron tiedot</h2></div>
              <button type="button" className="grid h-8 w-8 place-items-center rounded-full bg-slate-100" onClick={() => setEditing(null)} aria-label="Sulje">×</button>
            </div>
            {validationMessage && <div id="shift-validation-error" className="mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-bold text-red-900" role="alert">{validationMessage} Valitse toinen työntekijä tai muuta vuoron aikaa.</div>}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-bold">Päivä<input name="date" type="date" defaultValue={editing.date} className="h-11 rounded-lg border border-slate-200 px-3" required /></label>
              <label className="grid gap-1 text-sm font-bold">Kohde<select name="location" defaultValue={editing.locationId} className="h-11 rounded-lg border border-slate-200 px-3">{locations.map(location => <option key={location.id} value={location.id}>{location.name}</option>)}</select></label>
              <label className="grid gap-1 text-sm font-bold">Alkaa<input name="start" type="time" defaultValue={editing.start} className="h-11 rounded-lg border border-slate-200 px-3" required /></label>
              <label className="grid gap-1 text-sm font-bold">Päättyy<input name="end" type="time" defaultValue={editing.end} className="h-11 rounded-lg border border-slate-200 px-3" required /></label>
              <label className="grid gap-1 text-sm font-bold sm:col-span-2">Työntekijä<select name="worker" defaultValue={editing.workerId ?? ''} aria-invalid={Boolean(validationMessage)} aria-describedby={validationMessage ? 'shift-validation-error' : undefined} className="h-11 rounded-lg border border-slate-200 px-3"><option value="">Ei tekijää</option>{snapshot.workers.map(worker => <option key={worker.id} value={worker.id}>{worker.name}</option>)}</select></label>
            </div>
            <div className="mt-6 flex justify-between">
              {!isNew ? <button type="button" className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700" onClick={() => deleteShift(editing)}>Poista vuoro</button> : <span />}
              <div className="flex gap-2"><button type="button" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold" onClick={() => setEditing(null)}>Peruuta</button><button type="submit" className="rounded-lg bg-[#1d4b9a] px-4 py-2 text-sm font-bold text-white">Tallenna</button></div>
            </div>
          </form>
        </dialog>
      )}
    </div>
  )
}

export default App
