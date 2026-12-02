import { useEffect, useMemo, useRef, useState } from 'react'
import type { CleaningOrder, CleaningType, Location, OrderStatus, Recurrence, Worker } from '../domain/types'
import { today } from '../data/shifts'
import { useModalDialog } from '../hooks/useModalDialog'
import { OrderEditorDialog } from './orders/OrderEditorDialog'
import { OrderDetailsPanel } from './orders/OrderDetailsPanel'

interface OrdersPageProps {
  orders: CleaningOrder[]
  workers: Worker[]
  onSave: (order: CleaningOrder) => void
  onDelete: (orderId: string) => void
  onCreateShift: (order: CleaningOrder) => { success: boolean; message: string }
  onOpenShift: (shiftId: string) => void
  getAvailability: (order: CleaningOrder) => {
    preferredStatus: string
    alternativeCount: number
    alternativeNames: string[]
  }
  locations: Location[]
  onCreateAutomatic: (date: string) => { created: number; skipped: number; message: string }
  initialOrderId?: string | null
}

const cleaningTypes: CleaningType[] = ['perussiivous', 'ikkunanpesu', 'lattiahoito', 'rakennussiivous', 'hygieniasiivous']
const statuses: OrderStatus[] = ['uusi', 'vahvistettu', 'vuoroitettu', 'tehty', 'peruttu']
const orderStatusIcons: Record<OrderStatus, string> = {
  uusi: '○',
  vahvistettu: '✓',
  vuoroitettu: '✓',
  tehty: '✓',
  peruttu: '!',
}

function toMinutes(time: string) {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

function emptyOrder(number: string): CleaningOrder {
  return {
    id: crypto.randomUUID(), number, customerName: '', locationName: '', address: '',
    cleaningType: 'perussiivous', description: '', tasks: [], area: 0, duration: 2,
    date: today, startTime: '08:00', recurrence: 'kertaluonteinen',
    preferredWorkerId: null, preferenceStrength: 'toive', specialInstructions: '',
    status: 'uusi', linkedShiftId: null,
    orderType: 'kertatilaus',
    contractRecurrence: 'joka_viikko',
    weekday: 1,
    monthlyDay: 15,
    monthlyRule: 'paiva',
    contractStart: today,
    contractEnd: '',
    allowedWeekdays: [1, 2, 3, 4, 5],
    allowedStartTime: '08:00',
    allowedEndTime: '16:00',
    allowedText: 'ma–pe klo 08.00–16.00',
    accessInstructions: '',
    exceptionDays: [],
    seriesId: crypto.randomUUID(),
  }
}

export function OrdersPage({ orders, workers, onSave, onDelete, onCreateShift, onOpenShift, getAvailability, locations, onCreateAutomatic, initialOrderId }: OrdersPageProps) {
  const [search, setSearch] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(initialOrderId ?? orders[0]?.id ?? null)
  const [editing, setEditing] = useState<CleaningOrder | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [createMessage, setCreateMessage] = useState('')
  const [createMessageRole, setCreateMessageRole] = useState<'status' | 'alert'>('status')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [automaticDate, setAutomaticDate] = useState(dateFilter || today)
  const [automaticMessage, setAutomaticMessage] = useState('')
  const [automaticMessageRole, setAutomaticMessageRole] = useState<'status' | 'alert'>('status')
  const orderDialogRef = useRef<HTMLDialogElement>(null)
  useModalDialog(Boolean(editing), orderDialogRef)

  useEffect(() => {
    const firstError = Object.keys(errors)[0]
    if (firstError) document.getElementById(`order-field-${firstError}`)?.focus()
  }, [errors])

  const filtered = useMemo(() => orders
    .filter(order => {
      const haystack = `${order.customerName} ${order.locationName} ${order.address}`.toLowerCase()
      return !search || haystack.includes(search.toLowerCase())
    })
    .filter(order => !dateFilter || order.date === dateFilter)
    .filter(order => !statusFilter || order.status === statusFilter)
    .filter(order => !typeFilter || order.cleaningType === typeFilter)
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)),
  [orders, search, dateFilter, statusFilter, typeFilter])

  const selected = orders.find(order => order.id === selectedId) ?? filtered[0] ?? null

  function openNew() {
    setEditing(emptyOrder(`TILAUS-${1001 + orders.length}`))
    setErrors({})
  }

  function validate(order: CleaningOrder) {
    const next: Record<string, string> = {}
    if (!order.customerName.trim()) next.customerName = 'Anna asiakkaan nimi.'
    if (!order.locationName.trim()) next.locationName = 'Anna kohteen nimi.'
    if (!order.address.trim()) next.address = 'Anna kohdeosoite.'
    if (!order.description.trim()) next.description = 'Anna lyhyt kuvaus siivouksesta.'
    if (!order.date) next.date = 'Valitse päivämäärä.'
    if (!order.startTime) next.startTime = 'Valitse alkamisaika.'
    if (order.area <= 0) next.area = 'Pinta-alan on oltava suurempi kuin 0.'
    if (order.duration <= 0) next.duration = 'Keston on oltava suurempi kuin 0.'
    if (!order.tasks.length) next.tasks = 'Lisää vähintään yksi tehtävä.'
    if (order.contractEnd && order.contractStart && order.contractEnd < order.contractStart) {
      next.contractEnd = 'Päättymispäivä ei saa olla ennen alkamispäivää.'
    }
    if (order.allowedStartTime && order.allowedEndTime) {
      if (order.startTime < order.allowedStartTime || toMinutes(order.startTime) + order.duration * 60 > toMinutes(order.allowedEndTime)) {
        next.startTime = `Käynti ei mahdu sallittuun aikaan ${order.allowedStartTime}–${order.allowedEndTime}.`
      }
    }
    return next
  }

  function saveForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing) return
    const form = new FormData(event.currentTarget)
    const locationId = String(form.get('location'))
    const location = locations.find(item => item.id === locationId)
    const next: CleaningOrder = {
      ...editing,
      customerName: String(form.get('customerName')).trim(),
      locationName: location?.name ?? editing.locationName,
      address: location?.address ?? editing.address,
      cleaningType: String(form.get('cleaningType')) as CleaningType,
      description: String(form.get('description')).trim(),
      tasks: String(form.get('tasks')).split('\n').map(task => task.trim()).filter(Boolean),
      area: Number(form.get('area')),
      duration: Number(form.get('duration')),
      date: String(form.get('date')),
      startTime: String(form.get('startTime')),
      recurrence: String(form.get('recurrence')) as Recurrence,
      preferredWorkerId: String(form.get('preferredWorker')) || null,
      preferenceStrength: String(form.get('preferenceStrength')) as CleaningOrder['preferenceStrength'],
      specialInstructions: String(form.get('specialInstructions')).trim(),
      status: String(form.get('status')) as OrderStatus,
      orderType: String(form.get('orderType')) as CleaningOrder['orderType'],
      contractRecurrence: String(form.get('contractRecurrence')) as CleaningOrder['contractRecurrence'],
      weekday: Number(form.get('weekday')),
      monthlyDay: Number(form.get('monthlyDay')),
      monthlyRule: String(form.get('monthlyRule')) as CleaningOrder['monthlyRule'],
      contractStart: String(form.get('contractStart')),
      contractEnd: String(form.get('contractEnd')) || undefined,
      allowedStartTime: String(form.get('allowedStartTime')),
      allowedEndTime: String(form.get('allowedEndTime')),
      allowedText: String(form.get('allowedText')).trim(),
      allowedWeekdays: form.getAll('allowedWeekdays').map(value => Number(value)).filter(Number.isFinite),
      accessInstructions: String(form.get('accessInstructions')).trim(),
      exceptionDays: String(form.get('exceptionDays')).split('\n').map(value => value.trim()).filter(Boolean),
      seriesId: editing.seriesId ?? crypto.randomUUID(),
    }
    const nextErrors = validate(next)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    onSave(next)
    setEditing(null)
    setSelectedId(next.id)
  }

  function createShift() {
    if (!selected) return
    const result = onCreateShift(selected)
    setCreateMessage(result.message)
    setCreateMessageRole(result.success ? 'status' : 'alert')
  }

  const summaryItems = [
    { label: 'Uudet', count: orders.filter(order => order.status === 'uusi').length, icon: '○', classes: 'bg-slate-50 text-slate-700' },
    { label: 'Sopimukset', count: orders.filter(order => order.orderType === 'sopimus').length, icon: '↻', classes: 'bg-brand-soft text-brand' },
    { label: 'Vuoroitetut', count: orders.filter(order => order.status === 'vuoroitettu').length, icon: '✓', classes: 'bg-emerald-50 text-emerald-700' },
    { label: 'Ongelmat', count: orders.filter(order => order.status === 'peruttu').length + orders.filter(order => order.preferenceStrength === 'pakollinen' && order.status !== 'vuoroitettu').length, icon: '!', classes: 'bg-red-50 text-red-700' },
  ]

  return (
    <main className="mx-auto max-w-[1280px] px-5 py-7 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-black uppercase tracking-widest text-slate-600">Asiakaspalvelu</p><h1 className="mt-1 text-3xl font-black tracking-tight">Tilaukset</h1></div>
        <button className="h-11 rounded-lg bg-brand px-4 text-sm font-extrabold text-white" onClick={openNew}>+ Uusi tilaus</button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summaryItems.map(({ label, count, icon, classes }) => (
          <article key={label} className={`flex min-h-24 items-center justify-between rounded-xl border border-slate-200 p-4 ${classes}`}>
            <div>
              <strong className="block text-2xl">{count}</strong>
              <span className="text-xs font-black uppercase">{label}</span>
            </div>
            <span className="text-xl font-black" aria-hidden="true">{icon}</span>
          </article>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
        <input className="h-11 min-w-0 rounded-lg border border-slate-200 px-3 text-sm" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Hae asiakkaalla, kohteella tai osoitteella" aria-label="Hae tilauksia" />
        <input className="h-11 min-w-0 rounded-lg border border-slate-200 px-3 text-sm" type="date" value={dateFilter} onChange={event => setDateFilter(event.target.value)} aria-label="Suodata päivämäärä" />
        <select className="h-11 min-w-0 rounded-lg border border-slate-200 px-3 text-sm" value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Suodata tila"><option value="">Kaikki tilat</option>{statuses.map(status => <option key={status}>{status}</option>)}</select>
        <select className="h-11 min-w-0 rounded-lg border border-slate-200 px-3 text-sm" value={typeFilter} onChange={event => setTypeFilter(event.target.value)} aria-label="Suodata siivoustyyppi"><option value="">Kaikki siivoustyypit</option>{cleaningTypes.map(type => <option key={type}>{type}</option>)}</select>
      </div>

      <section className="mt-4 flex flex-col gap-3 rounded-xl border border-panel-border bg-panel p-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase text-brand">Automaattiset vuorot</p>
          <h2 className="mt-1 text-base font-black">Luo vuorot vahvistetuista tilauksista</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">Tarkistaa nykyiset vuorot, osaamisen, 8 tunnin ja 11 tunnin rajat sekä työtoiveet.</p>
        </div>
        <div className="flex items-end gap-2">
          <label className="grid gap-1 text-xs font-bold text-slate-600">Päivä
            <input className="h-10 rounded-lg border border-slate-200 bg-white px-3" type="date" value={automaticDate} onChange={event => setAutomaticDate(event.target.value)} />
          </label>
          <button
            type="button"
            className="h-10 shrink-0 whitespace-nowrap rounded-lg bg-brand px-4 text-sm font-black text-white"
            onClick={() => {
              const result = onCreateAutomatic(automaticDate)
              setAutomaticMessage(result.message)
              setAutomaticMessageRole(result.created ? 'status' : 'alert')
            }}
          >
            Luo vuorot
          </button>
        </div>
        {automaticMessage && <p className="w-full text-sm font-bold text-slate-700" role={automaticMessageRole}>{automaticMessage}</p>}
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="hidden grid-cols-[95px_1.3fr_1fr_72px_110px_105px] gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-black uppercase text-slate-500 md:grid">
            <span>Päivä</span><span>Asiakas</span><span>Siivoustyyppi</span><span>Kesto</span><span>Toivottu</span><span>Tila</span>
          </div>
          {filtered.length ? filtered.map(order => {
            const worker = workers.find(item => item.id === order.preferredWorkerId)
            return (
              <button key={order.id} type="button" onClick={() => { setSelectedId(order.id); setCreateMessage('') }} className={`grid w-full gap-3 border-b border-l-4 border-slate-100 px-4 py-4 text-left text-sm hover:bg-slate-50 md:grid-cols-[95px_1.3fr_1fr_72px_110px_105px] md:items-center md:gap-3 ${selected?.id === order.id ? 'border-l-brand bg-brand-soft' : order.status === 'peruttu' ? 'border-l-red-300 bg-white' : order.status === 'vuoroitettu' || order.status === 'tehty' ? 'border-l-emerald-300 bg-white' : 'border-l-slate-300 bg-white'}`}>
                <span className="font-bold text-slate-900">{order.date}<span className="block text-xs font-medium text-slate-600">{order.startTime}</span></span>
                <span><strong className="block text-base font-bold text-slate-900">{order.customerName}</strong><span className="block text-xs text-slate-600">{order.locationName}</span><span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[length:var(--font-size-tiny)] font-black ${order.orderType === 'sopimus' ? 'bg-brand-soft text-brand' : 'bg-slate-100 text-slate-600'}`}>{order.orderType === 'sopimus' ? '↻ Sopimus' : '• Kertatilaus'}</span></span>
                <span className="text-slate-600">{order.cleaningType}</span><span className="font-semibold text-slate-800">{order.duration} h</span>
                <span className="text-xs text-slate-700">{worker?.name ?? 'Ei toivottua'}</span>
                <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${order.status === 'vuoroitettu' || order.status === 'tehty' ? 'bg-emerald-100 text-emerald-700' : order.status === 'peruttu' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>
                  <span aria-hidden="true">{orderStatusIcons[order.status]}</span>
                  {order.status}
                </span>
              </button>
            )
          }) : (
            <div className="p-8 text-center text-sm text-slate-700" role="status">
              <p>Ei hakuehtoja vastaavia tilauksia. Tyhjennä haku tai suodattimet, tai luo uusi tilaus.</p>
              <button
                type="button"
                className="mt-3 rounded-lg border border-slate-300 px-3 py-2 font-bold"
                onClick={() => { setSearch(''); setDateFilter(''); setStatusFilter(''); setTypeFilter('') }}
              >
                Tyhjennä haku ja suodattimet
              </button>
            </div>
          )}
        </section>

        <OrderDetailsPanel
          selected={selected}
          workers={workers}
          getAvailability={getAvailability}
          createMessage={createMessage}
          createMessageRole={createMessageRole}
          onCreateShift={createShift}
          onOpenShift={onOpenShift}
          onEditOrder={order => { setEditing(order); setErrors({}) }}
        />
      </div>

      <OrderEditorDialog
        editing={editing}
        orderDialogRef={orderDialogRef}
        onSaveForm={saveForm}
        orders={orders}
        errors={errors}
        workers={workers}
        locations={locations}
        cleaningTypes={cleaningTypes}
        statuses={statuses}
        deleteConfirm={deleteConfirm}
        onClose={() => setEditing(null)}
        onDeleteConfirmChange={setDeleteConfirm}
        onDelete={onDelete}
        onSelectedIdChange={setSelectedId}
      />
    </main>
  )
}
