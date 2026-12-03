import type { Worker } from '../domain/types'

interface AbsenceDialogProps {
  workers: readonly Worker[]
  workerId: string
  startDate: string
  endDate: string
  onWorkerChange: (workerId: string) => void
  onStartDateChange: (date: string) => void
  onEndDateChange: (date: string) => void
  onCancel: () => void
  onSave: () => void
}

export function AbsenceDialog({
  workers,
  workerId,
  startDate,
  endDate,
  onWorkerChange,
  onStartDateChange,
  onEndDateChange,
  onCancel,
  onSave,
}: AbsenceDialogProps) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" role="dialog" aria-modal="true">
      <div className="w-[420px] rounded-xl bg-white p-5 shadow-2xl">
        <h2 className="text-lg font-black">Ilmoita poissaolo</h2>
        <label className="mt-4 block text-sm font-bold">
          Työntekijä
          <select value={workerId} onChange={event => onWorkerChange(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3">
            <option value="">Valitse työntekijä</option>
            {workers.map(worker => <option key={worker.id} value={worker.id}>{worker.name}</option>)}
          </select>
        </label>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="text-sm font-bold">Alkaa<input type="date" value={startDate} onChange={event => onStartDateChange(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3" /></label>
          <label className="text-sm font-bold">Päättyy<input type="date" value={endDate} onChange={event => onEndDateChange(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3" /></label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold">Peruuta</button>
          <button type="button" onClick={onSave} disabled={!workerId} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-black text-white disabled:opacity-40">Merkitse poissaolevaksi</button>
        </div>
      </div>
    </div>
  )
}
