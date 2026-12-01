import { useRef, useState } from 'react'
import type { CleaningOrder, Location, Shift, Worker } from '../domain/types'
import { isoWeekNumber, monthGridDays } from '../domain/calendar'
import { today } from '../data/shifts'
import { useModalDialog } from '../hooks/useModalDialog'

interface WeeklyPageProps {
  workers: Worker[]
  shifts: Shift[]
  locations: Location[]
  orders: CleaningOrder[]
  onOpenShift: (shift: Shift) => void
  onOpenOrder: (orderId: string) => void
}

function startOfWeek(date: string) {
  const value = new Date(`${date}T12:00:00`)
  const day = value.getDay()
  const diff = day === 0 ? -6 : 1 - day
  value.setDate(value.getDate() + diff)
  return value
}

function isoDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function hours(shift: Shift) {
  const [sh, sm] = shift.start.split(':').map(Number)
  const [eh, em] = shift.end.split(':').map(Number)
  return ((eh * 60 + em) - (sh * 60 + sm)) / 60
}

function shiftStatusLabel(shift: Shift) {
  return {
    normal: 'Suunniteltu',
    missing: 'Ei tekijää',
    resolved: 'Ratkaistu',
    unhandled: 'Hoitamaton',
  }[shift.status]
}

export function WeeklyPage({ workers, shifts, locations, orders, onOpenShift, onOpenOrder }: WeeklyPageProps) {
  const [weekDate, setWeekDate] = useState(today)
  const [workerFilter, setWorkerFilter] = useState('')
  const [locationFilter, setLocationFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [warningsOnly, setWarningsOnly] = useState(false)
  const [selectedShift, setSelectedShift] = useState<Shift | null>(null)
  const [periodMode, setPeriodMode] = useState<'week' | 'month'>('week')
  const [monthDate, setMonthDate] = useState(`${today.slice(0, 7)}-01`)

  const weekStart = startOfWeek(weekDate)
  const dates = Array.from({ length: 7 }, (_, index) => {
    const value = new Date(weekStart)
    value.setDate(value.getDate() + index)
    return isoDate(value)
  })

  const weekShifts = shifts.filter(shift => dates.includes(shift.date))
  const visibleWeekShifts = weekShifts.filter(matchesFilters)

  function changeWeek(days: number) {
    const next = new Date(weekStart)
    next.setDate(next.getDate() + days)
    setWeekDate(isoDate(next))
  }

  function matchesFilters(shift: Shift) {
    const location = locations.find(item => item.id === shift.locationId)
    if (locationFilter && shift.locationId !== locationFilter) return false
    if (typeFilter && location?.requiredSkill !== typeFilter) return false
    if (warningsOnly && shift.status !== 'missing' && shift.status !== 'unhandled') {
      if (hours(shift) <= 8) return false
    }
    return true
  }

  function workerWeekShifts(workerId: string) {
    return weekShifts.filter(shift =>
      shift.workerId === workerId &&
      matchesFilters(shift),
    )
  }

  function dayShifts(workerId: string, date: string) {
    return workerWeekShifts(workerId).filter(shift => shift.date === date)
  }

  const visibleWorkers = workers
    .filter(worker => !workerFilter || worker.id === workerFilter)

  const missingByDay = (date: string) => weekShifts
    .filter(shift => shift.date === date && shift.status === 'missing')
    .filter(matchesFilters)

  const startLabel = weekStart.toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric', year: 'numeric' })
  const endDate = new Date(weekStart)
  endDate.setDate(endDate.getDate() + 6)
  const endLabel = endDate.toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric', year: 'numeric' })
  const noShifts = weekShifts.length === 0

  const monthStart = new Date(`${monthDate}T12:00:00`)
  const monthDays = monthGridDays(monthStart.getFullYear(), monthStart.getMonth())
  const monthShifts = shifts.filter(shift =>
    monthDays.includes(shift.date) &&
    (!workerFilter || shift.workerId === workerFilter) &&
    matchesFilters(shift)
  )
  const monthHours = monthShifts.reduce((sum, shift) => sum + hours(shift), 0)

  return (
    <main className="mx-auto max-w-[1280px] px-5 py-7 lg:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-slate-600">Työvuorokalenteri</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight">Viikkolista</h1>
          <p className="mt-1 text-sm font-bold text-slate-600">
            {periodMode === 'week'
              ? `Viikko ${isoWeekNumber(weekStart)}, ${startLabel}–${endLabel}`
              : `${monthStart.toLocaleDateString('fi-FI', { month: 'long', year: 'numeric' })} · ${monthShifts.length} vuoroa · ${monthHours} tuntia`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button aria-pressed={periodMode === 'week'} className={`rounded-md px-3 py-2 text-sm font-bold ${periodMode === 'week' ? 'bg-white text-[#1d4b9a] shadow-sm' : 'text-slate-500'}`} onClick={() => setPeriodMode('week')}>Viikko</button>
            <button aria-pressed={periodMode === 'month'} className={`rounded-md px-3 py-2 text-sm font-bold ${periodMode === 'month' ? 'bg-white text-[#1d4b9a] shadow-sm' : 'text-slate-500'}`} onClick={() => setPeriodMode('month')}>Kuukausi</button>
          </div>
          {periodMode === 'week' ? (
            <>
              <button className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold" onClick={() => changeWeek(-7)}>‹ Edellinen viikko</button>
              <button className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold" onClick={() => setWeekDate(today)}>Tämä viikko</button>
              <button className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold" onClick={() => changeWeek(7)}>Seuraava viikko ›</button>
              <input className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm" type="date" value={weekDate} onChange={event => setWeekDate(event.target.value)} aria-label="Siirry viikkoon" />
            </>
          ) : (
            <>
              <button className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold" onClick={() => setMonthDate(isoDate(new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1, 12)))}>‹ Edellinen kuukausi</button>
              <button className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold" onClick={() => setMonthDate(`${today.slice(0, 7)}-01`)}>Tämä kuukausi</button>
              <button className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold" onClick={() => setMonthDate(isoDate(new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1, 12)))}>Seuraava kuukausi ›</button>
              <input className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm" type="month" value={`${monthStart.getFullYear()}-${String(monthStart.getMonth() + 1).padStart(2, '0')}`} onChange={event => setMonthDate(`${event.target.value}-01`)} aria-label="Siirry kuukauteen" />
            </>
          )}
          <button className="h-10 rounded-lg bg-[#1d4b9a] px-3 text-sm font-black text-white" onClick={() => window.print()}>{periodMode === 'week' ? 'Tulosta viikkolista' : 'Tulosta kuukausi'}</button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3">
        <select aria-label="Suodata työntekijän mukaan" className="h-10 rounded-lg border border-slate-200 px-3 text-sm" value={workerFilter} onChange={event => setWorkerFilter(event.target.value)}>
          <option value="">Kaikki työntekijät</option>
          {workers.map(worker => <option key={worker.id} value={worker.id}>{worker.name}</option>)}
        </select>
        <select aria-label="Suodata kohteen mukaan" className="h-10 rounded-lg border border-slate-200 px-3 text-sm" value={locationFilter} onChange={event => setLocationFilter(event.target.value)}>
          <option value="">Kaikki kohteet</option>
          {locations.map(location => <option key={location.id} value={location.id}>{location.name}</option>)}
        </select>
        <select aria-label="Suodata siivoustyypin mukaan" className="h-10 rounded-lg border border-slate-200 px-3 text-sm" value={typeFilter} onChange={event => setTypeFilter(event.target.value)}>
          <option value="">Kaikki siivoustyypit</option>
          {['perussiivous', 'ikkunanpesu', 'lattiahoito', 'rakennussiivous', 'hygieniasiivous'].map(type => <option key={type}>{type}</option>)}
        </select>
        <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-bold">
          <input type="checkbox" checked={warningsOnly} onChange={event => setWarningsOnly(event.target.checked)} />
          Näytä vain varoitukset ja ilman tekijää
        </label>
        <button type="button" className="h-10 rounded-lg border border-slate-200 px-3 text-sm font-bold" onClick={() => { setWorkerFilter(''); setLocationFilter(''); setTypeFilter(''); setWarningsOnly(false) }}>Nollaa suodattimet</button>
      </div>

      {periodMode === 'month' ? (
        <>
        {monthShifts.length === 0 && (
          <p className="mt-5 rounded-lg border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-700" role="status">
            Kuukaudessa ei ole näytettäviä vuoroja. Kokeile toista kuukautta tai väljennä suodattimia.
          </p>
        )}
        <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
            {['Ma','Ti','Ke','To','Pe','La','Su'].map(day => (
              <div key={day} className="border-r border-slate-200 p-2 text-center text-xs font-black">{day}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthDays.map(date => {
              const inMonth = new Date(`${date}T12:00:00`).getMonth() === monthStart.getMonth()
              const dayShifts = monthShifts.filter(shift => shift.date === date)
              const dayHours = dayShifts.reduce((sum, shift) => sum + hours(shift), 0)
              const hasSick = workerFilter
                ? workers.find(worker => worker.id === workerFilter)?.sick
                : false
              return (
                <button
                  key={date}
                  type="button"
                  disabled={!dayShifts.length}
                  className={`min-h-[125px] min-w-0 border-b border-r border-slate-200 p-2 text-left disabled:cursor-default ${inMonth ? 'bg-white' : 'bg-slate-50 text-slate-500'} ${dayHours > 8 ? 'ring-1 ring-inset ring-amber-300' : ''}`}
                  onClick={() => dayShifts[0] && setSelectedShift(dayShifts[0])}
                  aria-label={`${date}, ${dayShifts.length} vuoroa${dayShifts.length ? `: ${dayShifts.map(shift => `${shift.start}, ${locations.find(location => location.id === shift.locationId)?.name ?? 'kohde'}, ${shiftStatusLabel(shift)}`).join('; ')}` : ''}`}
                  aria-current={date === today ? 'date' : undefined}
                  aria-haspopup={dayShifts.length ? 'dialog' : undefined}
                >
                  <div className="flex justify-between text-xs"><strong>{new Date(`${date}T12:00:00`).getDate()}</strong>{dayHours > 8 && <span className="font-black text-amber-900">⚠ Yli 8 h</span>}</div>
                  {hasSick && <span className="mt-1 block text-xs font-bold text-red-700">Sairaana</span>}
                  {dayShifts.slice(0, 3).map(shift => {
                    const location = locations.find(item => item.id === shift.locationId)
                    const order = orders.find(item => item.linkedShiftId === shift.id)
                    return (
                      <span key={shift.id} className={`mt-1 block break-words rounded border px-1 py-1 text-[10px] leading-4 ${shift.status === 'missing' ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-slate-50'}`}>
                        <strong>{shift.start}</strong> · {location?.name} · {order?.orderType === 'sopimus' ? 'Sopimus' : 'Kertatilaus'} · {shiftStatusLabel(shift)}
                      </span>
                    )
                  })}
                  {dayShifts.length > 3 && <span className="mt-1 block text-xs font-black text-[#1d4b9a]">+{dayShifts.length - 3} lisää</span>}
                </button>
              )
            })}
          </div>
        </div>
        </>
      ) : noShifts || visibleWeekShifts.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-700" role="status">
          {noShifts
            ? 'Viikolla ei ole vuoroja. Valitse toinen viikko tai tarkista tilaukset.'
            : 'Suodattimilla ei löytynyt vuoroja. Tyhjennä suodattimet tai valitse toinen työntekijä.'}
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="weekly-table w-full border-collapse">
            <thead>
              <tr>
                <th className="min-w-[180px] border-b border-r border-slate-200 bg-slate-50 p-3 text-left text-xs font-black">Työntekijä</th>
                {dates.map(date => (
                  <th key={date} className="min-w-[150px] border-b border-r border-slate-200 bg-slate-50 p-3 text-left text-xs">
                    <strong className="block">{new Date(`${date}T12:00:00`).toLocaleDateString('fi-FI', { weekday: 'short' })}</strong>
                    <span className="text-slate-500">{new Date(`${date}T12:00:00`).toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric' })}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border-b border-r border-red-200 bg-red-50 p-3 font-black text-red-800">Ei tekijää</td>
                {dates.map(date => (
                  <td key={date} className="align-top border-b border-r border-slate-200 p-2">
                    {missingByDay(date).map(shift => (
                      <button key={shift.id} type="button" onClick={() => setSelectedShift(shift)} className="mb-2 block w-full rounded-lg border border-red-300 bg-red-50 p-2 text-left">
                        <WeeklyShiftContent shift={shift} locations={locations} orders={orders} />
                      </button>
                    ))}
                  </td>
                ))}
              </tr>
              {visibleWorkers.map(worker => {
                const allWeek = workerWeekShifts(worker.id)
                const weeklyHours = allWeek.reduce((sum, shift) => sum + hours(shift), 0)
                const weeklyWarning = weeklyHours > 40
                return (
                  <tr key={worker.id}>
                    <td className="border-b border-r border-slate-200 p-3 align-top">
                      <strong className="block text-sm">{worker.name}</strong>
                      <span className={`mt-1 inline-flex rounded-full px-2 py-1 text-xs font-black ${weeklyWarning ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
                        {weeklyWarning ? '⚠ ' : ''}{weeklyHours} h / viikko
                      </span>
                      {worker.sick && <span className="mt-1 block text-xs font-bold text-red-700">Sairaana</span>}
                    </td>
                    {dates.map(date => {
                      const day = dayShifts(worker.id, date)
                      const dayHours = day.reduce((sum, shift) => sum + hours(shift), 0)
                      const dayWarning = dayHours > 8
                      if (worker.sick) return <td key={date} className="border-b border-r border-slate-200 bg-red-50 p-3 text-sm font-bold text-red-700">Sairaana</td>
                      if (!day.length) return <td key={date} className="border-b border-r border-slate-200 p-3 text-sm text-slate-600">Vapaa</td>
                      return (
                        <td key={date} className="align-top border-b border-r border-slate-200 p-2">
                          {dayWarning && <div className="mb-1 text-xs font-black text-amber-800">⚠ Yli 8 h</div>}
                          {day.map(shift => (
                            <button key={shift.id} type="button" onClick={() => setSelectedShift(shift)} className={`mb-2 block w-full rounded-lg border p-2 text-left ${shift.status === 'missing' ? 'border-red-300 bg-red-50' : shift.status === 'unhandled' ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-slate-50'}`}>
                              <WeeklyShiftContent shift={shift} locations={locations} orders={orders} />
                            </button>
                          ))}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedShift && (
        <WeeklyShiftPanel
          shift={selectedShift}
          locations={locations}
          orders={orders}
          workers={workers}
          worker={workers.find(worker => worker.id === selectedShift.workerId)}
          onClose={() => setSelectedShift(null)}
          onOpenOrder={onOpenOrder}
          onOpenShift={onOpenShift}
        />
      )}
    </main>
  )
}

function WeeklyShiftContent({ shift, locations, orders }: { shift: Shift; locations: Location[]; orders: CleaningOrder[] }) {
  const location = locations.find(item => item.id === shift.locationId)
  const order = orders.find(item => item.linkedShiftId === shift.id)
  return (
    <div>
      <strong className="block text-xs">{shift.start}–{shift.end}</strong>
      <span className="mt-1 block text-sm font-black">{location?.name ?? 'Kohde'}</span>
      <span className="block text-xs text-slate-600">{location?.address}</span>
      <span className="mt-1 block text-xs">{location?.requiredSkill}</span>
      {order && <span className="mt-1 block text-xs font-bold">{order.number} · {order.customerName}</span>}
      {order?.specialInstructions && <span className="mt-1 block line-clamp-2 text-xs text-amber-800">{order.specialInstructions}</span>}
      <span className="mt-1 block text-xs font-black">{shiftStatusLabel(shift)}</span>
    </div>
  )
}

function WeeklyShiftPanel({ shift, locations, orders, workers, worker, onClose, onOpenOrder, onOpenShift }: {
  shift: Shift
  locations: Location[]
  orders: CleaningOrder[]
  workers: Worker[]
  worker?: Worker
  onClose: () => void
  onOpenOrder: (orderId: string) => void
  onOpenShift: (shift: Shift) => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  useModalDialog(true, dialogRef)
  const location = locations.find(item => item.id === shift.locationId)
  const order = orders.find(item => item.linkedShiftId === shift.id)
  return (
    <dialog ref={dialogRef} className="fixed inset-y-0 right-0 z-50 m-0 h-full w-[min(420px,100vw)] border-0 p-0 shadow-2xl" aria-labelledby="weekly-shift-heading" onCancel={event => { event.preventDefault(); onClose() }}>
      <div className="h-full overflow-y-auto p-5">
        <div className="flex items-start justify-between">
        <div><p className="text-xs font-black uppercase text-slate-500">Vuoron tiedot</p><h2 id="weekly-shift-heading" className="mt-1 text-xl font-black">{location?.name}</h2></div>
          <button type="button" className="grid h-8 w-8 place-items-center rounded-full bg-slate-100" onClick={onClose} aria-label="Sulje">×</button>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-sm">
          <div><span className="text-xs text-slate-500">Aika</span><strong className="block">{shift.start}–{shift.end}</strong></div>
          <div><span className="text-xs text-slate-500">Työntekijä</span><strong className="block">{worker?.name ?? 'Ei tekijää'}</strong></div>
        </div>
        <dl className="mt-5 space-y-4 text-sm">
          <div><dt className="text-xs font-black text-slate-500">KOHDE</dt><dd className="mt-1 font-bold">{location?.name}</dd><dd className="text-slate-600">{location?.address}</dd></div>
          <div><dt className="text-xs font-black text-slate-500">SIIVOUS</dt><dd className="mt-1 font-bold">{location?.requiredSkill}</dd></div>
          {order ? (
            <>
              <div><dt className="text-xs font-black text-slate-500">TILAUS</dt><dd className="mt-1 font-bold">{order.number} · {order.customerName}</dd></div>
              <div><dt className="text-xs font-black text-slate-500">KUVAUS</dt><dd className="mt-1 leading-6">{order.description}</dd></div>
              <div><dt className="text-xs font-black text-slate-500">TEHTÄVÄLISTA</dt><dd className="mt-1"><ul className="list-inside list-disc">{order.tasks.map(task => <li key={task}>{task}</li>)}</ul></dd></div>
              <div><dt className="text-xs font-black text-slate-500">ERITYISOHJEET</dt><dd className="mt-1 rounded-lg border border-amber-200 bg-amber-50 p-3 leading-6">{order.specialInstructions || 'Ei erityisohjeita'}</dd></div>
              <div><dt className="text-xs font-black text-slate-500">TOIVOTTU TYÖNTEKIJÄ</dt><dd className="mt-1 font-bold">{workersName(order, workers)}</dd><dd className="text-slate-600">{order.preferenceStrength === 'pakollinen' ? 'Pakollinen toive' : 'Vain toive'}</dd></div>
              <button className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold" onClick={() => onOpenOrder(order.id)}>Avaa tilaus</button>
            </>
          ) : <div><dt className="text-xs font-black text-slate-500">TILAUS</dt><dd className="mt-1 text-slate-500">Ei liitettyä tilausta</dd></div>}
        </dl>
        <button className="mt-5 w-full rounded-lg bg-[#1d4b9a] px-3 py-2 text-sm font-black text-white" onClick={() => onOpenShift(shift)}>Muokkaa vuoroa</button>
      </div>
    </dialog>
  )
}

function workersName(order: CleaningOrder, workers: Worker[]) {
  return workers.find(worker => worker.id === order.preferredWorkerId)?.name ?? 'Ei toivottua työntekijää'
}
