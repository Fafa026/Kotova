import { useEffect, useMemo, useRef, useState } from 'react'
import type { CleaningOrder, CleaningType, Location, OrderStatus, Recurrence, Worker } from '../domain/types'
import { today } from '../data/shifts'
import { useModalDialog } from '../hooks/useModalDialog'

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

  function fieldErrorProps(field: string) {
    return errors[field]
      ? { 'aria-invalid': true, 'aria-describedby': `order-error-${field}` }
      : {}
  }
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

  return (
    <main className="mx-auto max-w-[1280px] px-5 py-7 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-black uppercase tracking-widest text-slate-600">Asiakaspalvelu</p><h1 className="mt-1 text-3xl font-black tracking-tight">Tilaukset</h1></div>
        <button className="h-11 rounded-lg bg-[#1d4b9a] px-4 text-sm font-extrabold text-white" onClick={openNew}>+ Uusi tilaus</button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Uudet', orders.filter(order => order.status === 'uusi').length, 'bg-slate-50 text-slate-700'],
          ['Sopimukset', orders.filter(order => order.orderType === 'sopimus').length, 'bg-[#edf3fc] text-[#1d4b9a]'],
          ['Vuoroitetut', orders.filter(order => order.status === 'vuoroitettu').length, 'bg-emerald-50 text-emerald-700'],
          ['Ongelmat', orders.filter(order => order.status === 'peruttu').length + orders.filter(order => order.preferenceStrength === 'pakollinen' && order.status !== 'vuoroitettu').length, 'bg-red-50 text-red-700'],
        ].map(([label, count, classes]) => (
          <article key={String(label)} className={`rounded-xl border border-slate-200 p-4 ${classes}`}>
            <strong className="block text-2xl">{count}</strong>
            <span className="text-xs font-black uppercase">{label}</span>
          </article>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3">
        <input className="h-10 min-w-[220px] flex-1 rounded-lg border border-slate-200 px-3 text-sm" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Hae asiakkaalla, kohteella tai osoitteella" aria-label="Hae tilauksia" />
        <input className="h-10 rounded-lg border border-slate-200 px-3 text-sm" type="date" value={dateFilter} onChange={event => setDateFilter(event.target.value)} aria-label="Suodata päivämäärä" />
        <select className="h-10 rounded-lg border border-slate-200 px-3 text-sm" value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Suodata tila"><option value="">Kaikki tilat</option>{statuses.map(status => <option key={status}>{status}</option>)}</select>
        <select className="h-10 rounded-lg border border-slate-200 px-3 text-sm" value={typeFilter} onChange={event => setTypeFilter(event.target.value)} aria-label="Suodata siivoustyyppi"><option value="">Kaikki siivoustyypit</option>{cleaningTypes.map(type => <option key={type}>{type}</option>)}</select>
      </div>

      <section className="mt-4 flex flex-col gap-3 rounded-xl border border-[#dbe7f7] bg-[#f7f9fd] p-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase text-[#1d4b9a]">Automaattiset vuorot</p>
          <h2 className="mt-1 text-base font-black">Luo vuorot vahvistetuista tilauksista</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">Tarkistaa nykyiset vuorot, osaamisen, 8 tunnin ja 11 tunnin rajat sekä työtoiveet.</p>
        </div>
        <div className="flex items-end gap-2">
          <label className="grid gap-1 text-xs font-bold text-slate-600">Päivä
            <input className="h-10 rounded-lg border border-slate-200 bg-white px-3" type="date" value={automaticDate} onChange={event => setAutomaticDate(event.target.value)} />
          </label>
          <button
            type="button"
            className="h-10 rounded-lg bg-[#1d4b9a] px-4 text-sm font-black text-white"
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
              <button key={order.id} type="button" onClick={() => { setSelectedId(order.id); setCreateMessage('') }} className={`grid w-full gap-2 border-b border-slate-100 px-4 py-4 text-left text-sm hover:bg-slate-50 md:grid-cols-[95px_1.3fr_1fr_72px_110px_105px] md:items-center md:gap-3 ${selected?.id === order.id ? 'bg-[#edf3fc]' : 'bg-white'}`}>
                <span className="font-bold">{order.date}<span className="block text-xs text-slate-600">{order.startTime}</span></span>
                <span><strong className="block">{order.customerName}</strong><span className="block text-xs text-slate-600">{order.locationName}</span><span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-black ${order.orderType === 'sopimus' ? 'bg-[#edf3fc] text-[#1d4b9a]' : 'bg-slate-100 text-slate-600'}`}>{order.orderType === 'sopimus' ? '↻ Sopimus' : '• Kertatilaus'}</span></span>
                <span>{order.cleaningType}</span><span>{order.duration} h</span>
                <span className="text-xs">{worker?.name ?? 'Ei toivottua'}</span>
                <span className={`w-fit rounded-full px-2 py-1 text-xs font-black ${order.status === 'vuoroitettu' ? 'bg-emerald-100 text-emerald-700' : order.status === 'peruttu' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>{order.status}</span>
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

        {selected ? (
          <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs font-black uppercase text-slate-500">{selected.number}</p><h2 className="mt-1 text-xl font-black">{selected.locationName}</h2></div>
              <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-black">{selected.status}</span>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-xs text-slate-500">Asiakas</dt><dd className="mt-1 font-bold">{selected.customerName}</dd></div>
              <div><dt className="text-xs text-slate-500">Osoite</dt><dd className="mt-1 font-bold">{selected.address}</dd></div>
              <div><dt className="text-xs text-slate-500">Päivä ja aika</dt><dd className="mt-1 font-bold">{selected.date} klo {selected.startTime}</dd></div>
              <div><dt className="text-xs text-slate-500">Kesto ja pinta-ala</dt><dd className="mt-1 font-bold">{selected.duration} h · {selected.area} m²</dd></div>
            </dl>
            <section className="mt-4 rounded-lg border border-[#dbe7f7] bg-[#f7f9fd] p-3">
              <p className="text-xs font-black text-[#1d4b9a]">MILLOIN SAA KÄYDÄ</p>
              <p className="mt-2 text-base font-black">{selected.allowedText || 'ma–pe klo 08.00–16.00'}</p>
              {selected.orderType === 'sopimus' && (
                <p className="mt-1 text-xs text-slate-600">
                  {selected.contractRecurrence === 'joka_viikko' ? 'Joka viikko' : selected.contractRecurrence === 'joka_toinen_viikko' ? 'Joka toinen viikko' : 'Kuukausittain'}
                  {selected.contractStart ? ` · alkaen ${selected.contractStart}` : ''}
                  {selected.contractEnd ? ` · päättyy ${selected.contractEnd}` : ' · toistaiseksi'}
                </p>
              )}
            </section>
            <section className="mt-5 rounded-lg bg-slate-50 p-3">
              <p className="text-xs font-black text-slate-500">SIIVOUS JA TEHTÄVÄT</p>
              <p className="mt-2 text-sm font-bold">{selected.cleaningType}</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">{selected.description}</p>
              <ul className="mt-2 list-inside list-disc text-sm text-slate-600">{selected.tasks.map(task => <li key={task}>{task}</li>)}</ul>
            </section>
            <section className="mt-3 rounded-lg border border-[#dbe7f7] bg-[#f7f9fd] p-3">
              <p className="text-xs font-black text-[#1d4b9a]">TOIVOTTU TYÖNTEKIJÄ</p>
              {selected.preferredWorkerId ? <><p className="mt-2 text-sm font-bold">{workers.find(worker => worker.id === selected.preferredWorkerId)?.name}</p><p className="mt-1 text-xs text-slate-500">{selected.preferenceStrength === 'pakollinen' ? 'Pakollinen toive' : 'Vain toive'}</p></> : <p className="mt-2 text-sm text-slate-500">Ei toivottua työntekijää</p>}
            </section>
            {selected.specialInstructions && <section className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3"><p className="text-xs font-black text-amber-800">ERITYISOHJEET</p><p className="mt-2 text-sm leading-6 text-amber-900">{selected.specialInstructions}</p></section>}
            {(selected.accessInstructions || selected.exceptionDays?.length) && (
              <section className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-black text-slate-600">PÄÄSY JA POIKKEUSPÄIVÄT</p>
                {selected.accessInstructions && <p className="mt-2 text-sm">{selected.accessInstructions}</p>}
                {selected.exceptionDays?.length ? <p className="mt-1 text-xs text-slate-600">Poikkeuspäivät: {selected.exceptionDays.join(', ')}</p> : null}
              </section>
            )}
            {(() => {
              const availability = getAvailability(selected)
              return (
                <section className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-black text-slate-600">VUOROSUUNNITELMAN TARKISTUS</p>
                  <p className="mt-2 text-sm font-bold">{availability.preferredStatus}</p>
                  {availability.alternativeCount > 0 ? (
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Muut sopivat tekijät: {availability.alternativeNames.join(', ')}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs font-bold text-red-700">Muita sopivia tekijöitä ei löydy tällä hetkellä.</p>
                  )}
                </section>
              )
            })()}
            {createMessage && <p className="mt-4 rounded-lg border border-slate-200 p-3 text-sm font-bold" role={createMessageRole}>{createMessage}</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              {selected.status !== 'vuoroitettu' && selected.status !== 'peruttu' && <button className="rounded-lg bg-[#1d4b9a] px-3 py-2 text-sm font-black text-white" onClick={createShift}>Luo vuoro tilauksesta</button>}
              {selected.linkedShiftId && <button className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold" onClick={() => onOpenShift(selected.linkedShiftId!)}>Avaa vuoro</button>}
              <button className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold" onClick={() => { setEditing(selected); setErrors({}) }}>Muokkaa</button>
            </div>
          </aside>
        ) : (
          <aside className="h-fit rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-700">
            Valitse tilaus listalta tai luo uusi tilaus aloittaaksesi.
          </aside>
        )}
      </div>

      {editing && (
        <dialog ref={orderDialogRef} className="fixed inset-0 z-50 m-auto max-h-[92vh] w-[min(760px,calc(100vw-32px))] overflow-y-auto rounded-2xl border-0 p-0 shadow-2xl" aria-labelledby="order-dialog-heading" onCancel={event => { event.preventDefault(); setEditing(null) }}>
          <form className="p-6" onSubmit={saveForm}>
            <div className="flex items-start justify-between"><div><p className="text-xs font-black uppercase text-slate-500">{orders.some(order => order.id === editing.id) ? 'Muokkaa tilausta' : 'Uusi tilaus'}</p><h2 id="order-dialog-heading" className="mt-1 text-xl font-black">{editing.number}</h2></div><button type="button" className="grid h-8 w-8 place-items-center rounded-full bg-slate-100" onClick={() => setEditing(null)} aria-label="Sulje">×</button></div>
            {Object.keys(errors).length > 0 && (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-800" role="alert">
                Tarkista lomake. Virheelliset kentät on merkitty ja ensimmäinen niistä on kohdistettu.
              </p>
            )}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {([
                ['customerName','Asiakkaan nimi *','text',editing.customerName],
              ] as const).map(([name,label,type,value]) => <label key={name} className="grid gap-1 text-sm font-bold">{label}<input id={`order-field-${name}`} name={name} type={type} defaultValue={value} {...fieldErrorProps(name)} className="h-11 rounded-lg border border-slate-200 px-3" />{errors[name] && <span id={`order-error-${name}`} className="text-xs font-bold text-red-800">{errors[name]}</span>}</label>)}
              <label className="grid gap-1 text-sm font-bold">Kotiasunnon kohde *
                <select
                  id="order-field-locationName"
                  name="location"
                  defaultValue={locations.find(location => location.name === editing.locationName || location.address === editing.address)?.id ?? locations[0]?.id}
                  {...fieldErrorProps('locationName')}
                  className="h-11 rounded-lg border border-slate-200 px-3"
                >
                  {locations.map(location => (
                    <option key={location.id} value={location.id}>{location.name} — {location.address}</option>
                  ))}
                </select>
                {errors.locationName && <span id="order-error-locationName" className="text-xs font-bold text-red-800">{errors.locationName}</span>}
              </label>
              <label className="grid gap-1 text-sm font-bold">Siivouksen tyyppi *<select name="cleaningType" defaultValue={editing.cleaningType} className="h-11 rounded-lg border border-slate-200 px-3">{cleaningTypes.map(type => <option key={type}>{type}</option>)}</select></label>
              <label className="grid gap-1 text-sm font-bold">Tila<select name="status" defaultValue={editing.status} className="h-11 rounded-lg border border-slate-200 px-3">{statuses.map(status => <option key={status}>{status}</option>)}</select></label>
              <label className="grid gap-1 text-sm font-bold">Tilaustyyppi *
                <select name="orderType" defaultValue={editing.orderType ?? 'kertatilaus'} className="h-11 rounded-lg border border-slate-200 px-3">
                  <option value="kertatilaus">Kertatilaus</option>
                  <option value="sopimus">Sopimus</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-bold">Sopimuksen toistuvuus
                <select name="contractRecurrence" defaultValue={editing.contractRecurrence ?? 'joka_viikko'} className="h-11 rounded-lg border border-slate-200 px-3">
                  <option value="joka_viikko">Joka viikko</option>
                  <option value="joka_toinen_viikko">Joka toinen viikko</option>
                  <option value="kuukausittain">Kerran kuukaudessa</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-bold">Viikonpäivä
                <select name="weekday" defaultValue={editing.weekday ?? 1} className="h-11 rounded-lg border border-slate-200 px-3">
                  <option value="1">Maanantai</option><option value="2">Tiistai</option><option value="3">Keskiviikko</option><option value="4">Torstai</option><option value="5">Perjantai</option><option value="6">Lauantai</option><option value="0">Sunnuntai</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-bold">Kuukauden päivä
                <input name="monthlyDay" type="number" min="1" max="31" defaultValue={editing.monthlyDay ?? 15} className="h-11 rounded-lg border border-slate-200 px-3" />
              </label>
              <label className="grid gap-1 text-sm font-bold">Kuukausisääntö
                <select name="monthlyRule" defaultValue={editing.monthlyRule ?? 'paiva'} className="h-11 rounded-lg border border-slate-200 px-3">
                  <option value="paiva">Tietty päivä</option>
                  <option value="ensimmainen_maanantai">Kuukauden ensimmäinen maanantai</option>
                  <option value="viimeinen_paiva">Kuukauden viimeinen päivä</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-bold">Sopimuksen alkamispäivä
                <input name="contractStart" type="date" defaultValue={editing.contractStart ?? editing.date} className="h-11 rounded-lg border border-slate-200 px-3" />
              </label>
              <label className="grid gap-1 text-sm font-bold">Sopimuksen päättymispäivä
                <input id="order-field-contractEnd" name="contractEnd" type="date" defaultValue={editing.contractEnd ?? ''} {...fieldErrorProps('contractEnd')} className="h-11 rounded-lg border border-slate-200 px-3" />
                {errors.contractEnd && <span id="order-error-contractEnd" className="text-xs font-bold text-red-800">{errors.contractEnd}</span>}
              </label>
              <label className="grid gap-1 text-sm font-bold sm:col-span-2">Tarkempi kuvaus *<textarea id="order-field-description" name="description" defaultValue={editing.description} {...fieldErrorProps('description')} className="min-h-20 rounded-lg border border-slate-200 px-3 py-2" />{errors.description && <span id="order-error-description" className="text-xs font-bold text-red-800">{errors.description}</span>}</label>
              <label className="grid gap-1 text-sm font-bold sm:col-span-2">Tehtävälista *<textarea id="order-field-tasks" name="tasks" defaultValue={editing.tasks.join('\n')} {...fieldErrorProps('tasks')} className="min-h-24 rounded-lg border border-slate-200 px-3 py-2" placeholder={'Yksi tehtävä per rivi\nImurointi\nWc-tilat'} />{errors.tasks && <span id="order-error-tasks" className="text-xs font-bold text-red-800">{errors.tasks}</span>}</label>
              <label className="grid gap-1 text-sm font-bold">Pinta-ala m² *<input id="order-field-area" name="area" type="number" min="1" defaultValue={editing.area} {...fieldErrorProps('area')} className="h-11 rounded-lg border border-slate-200 px-3" />{errors.area && <span id="order-error-area" className="text-xs font-bold text-red-800">{errors.area}</span>}</label>
              <label className="grid gap-1 text-sm font-bold">Arvioitu kesto h *<input id="order-field-duration" name="duration" type="number" min="0.5" step="0.5" defaultValue={editing.duration} {...fieldErrorProps('duration')} className="h-11 rounded-lg border border-slate-200 px-3" />{errors.duration && <span id="order-error-duration" className="text-xs font-bold text-red-800">{errors.duration}</span>}</label>
              <label className="grid gap-1 text-sm font-bold">Päivämäärä *<input id="order-field-date" name="date" type="date" defaultValue={editing.date} {...fieldErrorProps('date')} className="h-11 rounded-lg border border-slate-200 px-3" />{errors.date && <span id="order-error-date" className="text-xs font-bold text-red-800">{errors.date}</span>}</label>
              <label className="grid gap-1 text-sm font-bold">Alkamisaika *<input id="order-field-startTime" name="startTime" type="time" defaultValue={editing.startTime} {...fieldErrorProps('startTime')} className="h-11 rounded-lg border border-slate-200 px-3" />{errors.startTime && <span id="order-error-startTime" className="text-xs font-bold text-red-800">{errors.startTime}</span>}</label>
              <label className="grid gap-1 text-sm font-bold">Sallittu käynnin alku
                <input name="allowedStartTime" type="time" defaultValue={editing.allowedStartTime ?? '08:00'} className="h-11 rounded-lg border border-slate-200 px-3" />
              </label>
              <label className="grid gap-1 text-sm font-bold">Sallittu käynnin loppu
                <input name="allowedEndTime" type="time" defaultValue={editing.allowedEndTime ?? '16:00'} className="h-11 rounded-lg border border-slate-200 px-3" />
              </label>
              <label className="grid gap-1 text-sm font-bold sm:col-span-2">Sallitut käyntipäivät
                <div className="flex flex-wrap gap-2">{[[1,'Ma'],[2,'Ti'],[3,'Ke'],[4,'To'],[5,'Pe'],[6,'La'],[0,'Su']].map(([value,label]) => (
                  <label key={Number(value)} className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs">
                    <input type="checkbox" name="allowedWeekdays" value={Number(value)} defaultChecked={(editing.allowedWeekdays ?? [1,2,3,4,5]).includes(Number(value))} /> {String(label)}
                  </label>
                ))}</div>
              </label>
              <label className="grid gap-1 text-sm font-bold sm:col-span-2">Sallittu käyntiaika kuvaus
                <input name="allowedText" defaultValue={editing.allowedText ?? 'ma–pe klo 08.00–16.00'} className="h-11 rounded-lg border border-slate-200 px-3" />
              </label>
              <label className="grid gap-1 text-sm font-bold sm:col-span-2">Poikkeuspäivät (yksi päivämäärä per rivi)
                <textarea name="exceptionDays" defaultValue={(editing.exceptionDays ?? []).join('\n')} className="min-h-16 rounded-lg border border-slate-200 px-3 py-2" placeholder="vvvv-kk-pp" />
              </label>
              <label className="grid gap-1 text-sm font-bold sm:col-span-2">Pääsy- ja avainohjeet
                <textarea name="accessInstructions" defaultValue={editing.accessInstructions ?? editing.specialInstructions} className="min-h-16 rounded-lg border border-slate-200 px-3 py-2" />
              </label>
              <label className="grid gap-1 text-sm font-bold">Toistuvuus<select name="recurrence" defaultValue={editing.recurrence} className="h-11 rounded-lg border border-slate-200 px-3"><option value="kertaluonteinen">Kertaluonteinen</option><option value="viikoittain">Viikoittain</option><option value="kuukausittain">Kerran kuukaudessa</option></select></label>
              <label className="grid gap-1 text-sm font-bold">Toivottu työntekijä<select name="preferredWorker" defaultValue={editing.preferredWorkerId ?? ''} className="h-11 rounded-lg border border-slate-200 px-3"><option value="">Ei toivottua työntekijää</option>{workers.map(worker => <option key={worker.id} value={worker.id}>{worker.name}</option>)}</select></label>
              <label className="grid gap-1 text-sm font-bold sm:col-span-2">Toiveen vahvuus<select name="preferenceStrength" defaultValue={editing.preferenceStrength} className="h-11 rounded-lg border border-slate-200 px-3"><option value="toive">Vain toive</option><option value="pakollinen">Pakollinen</option></select></label>
              <label className="grid gap-1 text-sm font-bold sm:col-span-2">Erityisohjeet<textarea name="specialInstructions" defaultValue={editing.specialInstructions} className="min-h-20 rounded-lg border border-slate-200 px-3 py-2" /></label>
            </div>
            <div className="mt-6 flex items-center justify-between">
              {orders.some(order => order.id === editing.id) ? (deleteConfirm ? <div className="flex items-center gap-2"><span className="text-xs font-bold text-red-700">Poistetaanko tilaus?</span><button type="button" className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700" onClick={() => { onDelete(editing.id); setDeleteConfirm(false); setEditing(null); setSelectedId(null) }}>Kyllä, poista</button></div> : <button type="button" className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700" onClick={() => setDeleteConfirm(true)}>Poista tilaus</button>) : <span />}
              <div className="flex gap-2"><button type="button" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold" onClick={() => { setEditing(null); setDeleteConfirm(false) }}>Peruuta</button><button type="submit" className="rounded-lg bg-[#1d4b9a] px-4 py-2 text-sm font-bold text-white">Tallenna tilaus</button></div>
            </div>
          </form>
        </dialog>
      )}
    </main>
  )
}
