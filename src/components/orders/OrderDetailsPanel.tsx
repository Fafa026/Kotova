import type { CleaningOrder, OrderStatus, Worker } from '../../domain/types'

const orderStatusIcons: Record<OrderStatus, string> = {
  uusi: '○',
  vahvistettu: '✓',
  vuoroitettu: '✓',
  tehty: '✓',
  peruttu: '!',
}

interface OrderDetailsPanelProps {
  selected: CleaningOrder | null
  workers: Worker[]
  getAvailability: (order: CleaningOrder) => {
    preferredStatus: string
    alternativeCount: number
    alternativeNames: string[]
  }
  createMessage: string
  createMessageRole: 'status' | 'alert'
  onCreateShift: () => void
  onOpenShift: (shiftId: string) => void
  onEditOrder: (order: CleaningOrder) => void
}

export function OrderDetailsPanel({
  selected,
  workers,
  getAvailability,
  createMessage,
  createMessageRole,
  onCreateShift,
  onOpenShift,
  onEditOrder,
}: OrderDetailsPanelProps) {
  return selected ? (
    <aside className="h-fit rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-xs font-black uppercase text-slate-500">{selected.number}</p><h2 className="mt-1 text-xl font-black">{selected.locationName}</h2></div>
        <div className="flex flex-col items-end gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
            <span aria-hidden="true">{orderStatusIcons[selected.status]}</span>
            {selected.status}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-1 text-[length:var(--font-size-tiny)] font-black text-brand">
            <span aria-hidden="true">{selected.orderType === 'sopimus' ? '↻' : '•'}</span>
            {selected.orderType === 'sopimus' ? 'Sopimus' : 'Kertatilaus'}
          </span>
        </div>
      </div>
      <section className="mt-4 rounded-lg bg-slate-50 p-3 sm:p-4" aria-labelledby="order-info-heading">
        <h3 id="order-info-heading" className="text-xs font-black text-slate-600">TILAUKSEN TIEDOT</h3>
        <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-slate-600">Asiakas</dt><dd className="mt-1 font-bold">{selected.customerName}</dd></div>
          <div><dt className="text-xs text-slate-600">Osoite</dt><dd className="mt-1 font-bold">{selected.address}</dd></div>
          <div><dt className="text-xs text-slate-600">Päivä ja aika</dt><dd className="mt-1 font-bold">{selected.date} klo {selected.startTime}</dd></div>
          <div><dt className="text-xs text-slate-600">Kesto ja pinta-ala</dt><dd className="mt-1 font-bold">{selected.duration} h · {selected.area} m²</dd></div>
        </dl>
      </section>
      <section className="mt-3 rounded-lg border border-panel-border bg-panel p-4" aria-labelledby="order-visiting-heading">
        <h3 id="order-visiting-heading" className="text-xs font-black text-brand">MILLOIN SAA KÄYDÄ</h3>
        <p className="mt-2 text-xl font-black leading-snug text-slate-900">{selected.allowedText || 'ma–pe klo 08.00–16.00'}</p>
        {selected.orderType === 'sopimus' && (
          <p className="mt-1 text-xs text-slate-600">
            {selected.contractRecurrence === 'joka_viikko' ? 'Joka viikko' : selected.contractRecurrence === 'joka_toinen_viikko' ? 'Joka toinen viikko' : 'Kuukausittain'}
            {selected.contractStart ? ` · alkaen ${selected.contractStart}` : ''}
            {selected.contractEnd ? ` · päättyy ${selected.contractEnd}` : ' · toistaiseksi'}
          </p>
        )}
      </section>
      <section className="mt-5 rounded-lg bg-slate-50 p-3">
        <h3 className="text-xs font-black text-slate-600">SIIVOUS JA TEHTÄVÄT</h3>
        <p className="mt-2 text-sm font-bold">{selected.cleaningType}</p>
        <p className="mt-1 text-sm leading-6 text-slate-600">{selected.description}</p>
        <ul className="mt-2 list-inside list-disc text-sm text-slate-600">{selected.tasks.map(task => <li key={task}>{task}</li>)}</ul>
      </section>
      <section className="mt-3 rounded-lg border border-panel-border bg-panel p-3">
        <h3 className="text-xs font-black text-brand">TOIVOTTU TYÖNTEKIJÄ</h3>
        {selected.preferredWorkerId ? <><p className="mt-2 text-sm font-bold">{workers.find(worker => worker.id === selected.preferredWorkerId)?.name}</p><p className="mt-1 text-xs text-slate-500">{selected.preferenceStrength === 'pakollinen' ? 'Pakollinen toive' : 'Vain toive'}</p></> : <p className="mt-2 text-sm text-slate-500">Ei toivottua työntekijää</p>}
      </section>
      {selected.specialInstructions && <section className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3"><h3 className="text-xs font-black text-amber-800">ERITYISOHJEET</h3><p className="mt-2 text-sm leading-6 text-amber-900">{selected.specialInstructions}</p></section>}
      {(selected.accessInstructions || selected.exceptionDays?.length) && (
        <section className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <h3 className="text-xs font-black text-slate-600">PÄÄSY JA POIKKEUSPÄIVÄT</h3>
          {selected.accessInstructions && <p className="mt-2 text-sm">{selected.accessInstructions}</p>}
          {selected.exceptionDays?.length ? <p className="mt-1 text-xs text-slate-600">Poikkeuspäivät: {selected.exceptionDays.join(', ')}</p> : null}
        </section>
      )}
      {(() => {
        const availability = getAvailability(selected)
        return (
          <section className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <h3 className="text-xs font-black text-slate-600">VUOROSUUNNITELMAN TARKISTUS</h3>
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
        {selected.status !== 'vuoroitettu' && selected.status !== 'peruttu' && <button className="rounded-lg bg-brand px-3 py-2 text-sm font-black text-white" onClick={onCreateShift}>Luo vuoro tilauksesta</button>}
        {selected.linkedShiftId && <button className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold" onClick={() => onOpenShift(selected.linkedShiftId!)}>Avaa vuoro</button>}
        <button className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold" onClick={() => onEditOrder(selected)}>Muokkaa</button>
      </div>
    </aside>
  ) : (
    <aside className="h-fit rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-700">
      Valitse tilaus listalta tai luo uusi tilaus aloittaaksesi.
    </aside>
  )
}
