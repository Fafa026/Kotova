import type { FormEvent, RefObject } from 'react'
import type { CleaningOrder, CleaningType, Location, OrderStatus, Worker } from '../../domain/types'

interface OrderEditorDialogProps {
  editing: CleaningOrder | null
  orderDialogRef: RefObject<HTMLDialogElement | null>
  onSaveForm: (event: FormEvent<HTMLFormElement>) => void
  orders: CleaningOrder[]
  errors: Record<string, string>
  workers: Worker[]
  locations: Location[]
  cleaningTypes: CleaningType[]
  statuses: OrderStatus[]
  deleteConfirm: boolean
  onClose: () => void
  onDeleteConfirmChange: (confirm: boolean) => void
  onDelete: (orderId: string) => void
  onSelectedIdChange: (id: string | null) => void
}

export function OrderEditorDialog({
  editing,
  orderDialogRef,
  onSaveForm,
  orders,
  errors,
  workers,
  locations,
  cleaningTypes,
  statuses,
  deleteConfirm,
  onClose,
  onDeleteConfirmChange,
  onDelete,
  onSelectedIdChange,
}: OrderEditorDialogProps) {
  function fieldErrorProps(field: string) {
    return errors[field]
      ? { 'aria-invalid': true, 'aria-describedby': `order-error-${field}` }
      : {}
  }

  return (
    editing && (
      <dialog ref={orderDialogRef} className="fixed inset-0 z-50 m-auto max-h-[92vh] w-[min(760px,calc(100vw-32px))] overflow-y-auto rounded-2xl border-0 p-0 shadow-2xl" aria-labelledby="order-dialog-heading" onCancel={event => { event.preventDefault(); onClose() }}>
        <form className="p-6" onSubmit={onSaveForm}>
          <div className="flex items-start justify-between"><div><p className="text-xs font-black uppercase text-slate-500">{orders.some(order => order.id === editing.id) ? 'Muokkaa tilausta' : 'Uusi tilaus'}</p><h2 id="order-dialog-heading" className="mt-1 text-xl font-black">{editing.number}</h2></div><button type="button" className="grid h-8 w-8 place-items-center rounded-full bg-slate-100" onClick={onClose} aria-label="Sulje">×</button></div>
          {Object.keys(errors).length > 0 && (
            <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-800" role="alert">
              Tarkista lomake. Virheelliset kentät on merkitty ja ensimmäinen niistä on kohdistettu.
            </p>
          )}
          <div className="order-editor-fields mt-5 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
            {([
              ['customerName','Asiakkaan nimi *','text',editing.customerName],
            ] as const).map(([name,label,type,value]) => <label key={name} className="grid gap-1 text-sm font-bold text-slate-800">{label}<input id={`order-field-${name}`} name={name} type={type} defaultValue={value} {...fieldErrorProps(name)} className="h-11 rounded-lg border border-slate-200 px-3" />{errors[name] && <span id={`order-error-${name}`} className="text-xs font-bold text-red-800">{errors[name]}</span>}</label>)}
            <label className="grid gap-1 text-sm font-bold text-slate-800">Kotiasunnon kohde *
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
            <label className="grid gap-1 text-sm font-bold text-slate-800">Siivouksen tyyppi *<select name="cleaningType" defaultValue={editing.cleaningType} className="h-11 rounded-lg border border-slate-200 px-3">{cleaningTypes.map(type => <option key={type}>{type}</option>)}</select></label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">Tila<select name="status" defaultValue={editing.status} className="h-11 rounded-lg border border-slate-200 px-3">{statuses.map(status => <option key={status}>{status}</option>)}</select></label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">Tilaustyyppi *
              <select name="orderType" defaultValue={editing.orderType ?? 'kertatilaus'} className="h-11 rounded-lg border border-slate-200 px-3">
                <option value="kertatilaus">Kertatilaus</option>
                <option value="sopimus">Sopimus</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">Sopimuksen toistuvuus
              <select name="contractRecurrence" defaultValue={editing.contractRecurrence ?? 'joka_viikko'} className="h-11 rounded-lg border border-slate-200 px-3">
                <option value="joka_viikko">Joka viikko</option>
                <option value="joka_toinen_viikko">Joka toinen viikko</option>
                <option value="kuukausittain">Kerran kuukaudessa</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">Viikonpäivä
              <select name="weekday" defaultValue={editing.weekday ?? 1} className="h-11 rounded-lg border border-slate-200 px-3">
                <option value="1">Maanantai</option><option value="2">Tiistai</option><option value="3">Keskiviikko</option><option value="4">Torstai</option><option value="5">Perjantai</option><option value="6">Lauantai</option><option value="0">Sunnuntai</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">Kuukauden päivä
              <input name="monthlyDay" type="number" min="1" max="31" defaultValue={editing.monthlyDay ?? 15} className="h-11 rounded-lg border border-slate-200 px-3" />
            </label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">Kuukausisääntö
              <select name="monthlyRule" defaultValue={editing.monthlyRule ?? 'paiva'} className="h-11 rounded-lg border border-slate-200 px-3">
                <option value="paiva">Tietty päivä</option>
                <option value="ensimmainen_maanantai">Kuukauden ensimmäinen maanantai</option>
                <option value="viimeinen_paiva">Kuukauden viimeinen päivä</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">Sopimuksen alkamispäivä
              <input name="contractStart" type="date" defaultValue={editing.contractStart ?? editing.date} className="h-11 rounded-lg border border-slate-200 px-3" />
            </label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">Sopimuksen päättymispäivä
              <input id="order-field-contractEnd" name="contractEnd" type="date" defaultValue={editing.contractEnd ?? ''} {...fieldErrorProps('contractEnd')} className="h-11 rounded-lg border border-slate-200 px-3" />
              {errors.contractEnd && <span id="order-error-contractEnd" className="text-xs font-bold text-red-800">{errors.contractEnd}</span>}
            </label>
            <label className="grid gap-1 text-sm font-bold text-slate-800 sm:col-span-2">Tarkempi kuvaus *<textarea id="order-field-description" name="description" defaultValue={editing.description} {...fieldErrorProps('description')} className="min-h-20 rounded-lg border border-slate-200 px-3 py-2" />{errors.description && <span id="order-error-description" className="text-xs font-bold text-red-800">{errors.description}</span>}</label>
            <label className="grid gap-1 text-sm font-bold text-slate-800 sm:col-span-2">Tehtävälista *<textarea id="order-field-tasks" name="tasks" defaultValue={editing.tasks.join('\n')} {...fieldErrorProps('tasks')} className="min-h-24 rounded-lg border border-slate-200 px-3 py-2" placeholder={'Yksi tehtävä per rivi\nImurointi\nWc-tilat'} />{errors.tasks && <span id="order-error-tasks" className="text-xs font-bold text-red-800">{errors.tasks}</span>}</label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">Pinta-ala m² *<input id="order-field-area" name="area" type="number" min="1" defaultValue={editing.area} {...fieldErrorProps('area')} className="h-11 rounded-lg border border-slate-200 px-3" />{errors.area && <span id="order-error-area" className="text-xs font-bold text-red-800">{errors.area}</span>}</label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">Arvioitu kesto h *<input id="order-field-duration" name="duration" type="number" min="0.5" step="0.5" defaultValue={editing.duration} {...fieldErrorProps('duration')} className="h-11 rounded-lg border border-slate-200 px-3" />{errors.duration && <span id="order-error-duration" className="text-xs font-bold text-red-800">{errors.duration}</span>}</label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">Päivämäärä *<input id="order-field-date" name="date" type="date" defaultValue={editing.date} {...fieldErrorProps('date')} className="h-11 rounded-lg border border-slate-200 px-3" />{errors.date && <span id="order-error-date" className="text-xs font-bold text-red-800">{errors.date}</span>}</label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">Alkamisaika *<input id="order-field-startTime" name="startTime" type="time" defaultValue={editing.startTime} {...fieldErrorProps('startTime')} className="h-11 rounded-lg border border-slate-200 px-3" />{errors.startTime && <span id="order-error-startTime" className="text-xs font-bold text-red-800">{errors.startTime}</span>}</label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">Sallittu käynnin alku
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
            {orders.some(order => order.id === editing.id) ? (deleteConfirm ? <div className="flex items-center gap-2"><span className="text-xs font-bold text-red-700">Poistetaanko tilaus?</span><button type="button" className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700" onClick={() => { onDelete(editing.id); onDeleteConfirmChange(false); onClose(); onSelectedIdChange(null) }}>Kyllä, poista</button></div> : <button type="button" className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700" onClick={() => onDeleteConfirmChange(true)}>Poista tilaus</button>) : <span />}
            <div className="flex gap-2"><button type="button" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold" onClick={() => { onClose(); onDeleteConfirmChange(false) }}>Peruuta</button><button type="submit" className="rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white">Tallenna tilaus</button></div>
          </div>
        </form>
      </dialog>
    )
  )
}
