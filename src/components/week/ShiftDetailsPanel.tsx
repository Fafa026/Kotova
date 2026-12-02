import { useRef } from 'react'
import type { CleaningOrder, Location, Shift, Worker } from '../../domain/types'
import { useModalDialog } from '../../hooks/useModalDialog'

interface ShiftDetailsPanelProps {
  shift: Shift
  locations: Location[]
  orders: CleaningOrder[]
  workers: Worker[]
  worker?: Worker
  onClose: () => void
  onOpenOrder: (orderId: string) => void
  onOpenShift: (shift: Shift) => void
}

export function ShiftDetailsPanel({ shift, locations, orders, workers, worker, onClose, onOpenOrder, onOpenShift }: ShiftDetailsPanelProps) {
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
