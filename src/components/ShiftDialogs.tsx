import type { FormEvent, RefObject } from 'react'
import type { Location, Shift, Worker } from '../domain/types'

interface ShiftDialogsProps {
  sicknessOpen: boolean
  sicknessDialogRef: RefObject<HTMLDialogElement | null>
  sicknessWorkerId: string
  onSicknessWorkerChange: (workerId: string) => void
  onSicknessOpenChange: (open: boolean) => void
  workers: Worker[]
  sicknessWorker: Worker | undefined
  sicknessAffected: Shift[]
  selectedDate: string
  locations: Location[]
  onMarkSick: (workerId: string) => void
  editing: Shift | null
  shiftDialogRef: RefObject<HTMLDialogElement | null>
  isNew: boolean
  validationMessage: string
  onSaveShift: (event: FormEvent<HTMLFormElement>) => void
  onEditingChange: (shift: Shift | null) => void
  onDeleteShift: (shift: Shift) => void
}

export function ShiftDialogs({
  sicknessOpen,
  sicknessDialogRef,
  sicknessWorkerId,
  onSicknessWorkerChange,
  onSicknessOpenChange,
  workers,
  sicknessWorker,
  sicknessAffected,
  selectedDate,
  locations,
  onMarkSick,
  editing,
  shiftDialogRef,
  isNew,
  validationMessage,
  onSaveShift,
  onEditingChange,
  onDeleteShift,
}: ShiftDialogsProps) {
  return (
    <>
      {sicknessOpen && (
        <dialog ref={sicknessDialogRef} className="fixed inset-0 z-50 m-auto max-h-[90vh] w-[min(620px,calc(100vw-32px))] overflow-y-auto rounded-2xl border-0 p-0 shadow-2xl" aria-labelledby="sickness-dialog-heading" onCancel={event => { event.preventDefault(); onSicknessOpenChange(false) }}>
          <div className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-red-800">Poikkeustilanne</p>
                <h2 id="sickness-dialog-heading" className="mt-1 text-xl font-black">Merkkaa työntekijä sairaaksi</h2>
              </div>
              <button type="button" className="grid h-8 w-8 place-items-center rounded-full bg-slate-100" onClick={() => onSicknessOpenChange(false)} aria-label="Sulje">×</button>
            </div>

            <label className="mt-5 grid gap-2 text-sm font-bold">
              Työntekijä
              <select
                className="h-11 rounded-lg border border-slate-200 px-3"
                value={sicknessWorkerId}
                onChange={event => onSicknessWorkerChange(event.target.value)}
              >
                <option value="">Valitse työntekijä</option>
                {workers.filter(worker => !worker.sick).map(worker => (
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
              <button type="button" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold" onClick={() => onSicknessOpenChange(false)}>Peruuta</button>
              <button
                type="button"
                disabled={!sicknessWorker}
                className="rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                onClick={() => {
                  onMarkSick(sicknessWorkerId)
                  onSicknessOpenChange(false)
                  onSicknessWorkerChange('')
                }}
              >
                Vahvista poissaolo
              </button>
            </div>
          </div>
        </dialog>
      )}

      {editing && (
        <dialog ref={shiftDialogRef} className="fixed inset-0 z-50 m-auto max-h-[90vh] w-[min(620px,calc(100vw-32px))] rounded-2xl border-0 p-0 shadow-2xl" aria-labelledby="shift-dialog-heading" onCancel={event => { event.preventDefault(); onEditingChange(null) }}>
          <form className="p-6" onSubmit={onSaveShift}>
            <div className="flex items-start justify-between">
              <div><p className="text-xs font-black uppercase text-slate-500">{isNew ? 'Uusi vuoro' : 'Muokkaa vuoroa'}</p><h2 id="shift-dialog-heading" className="mt-1 text-xl font-black">Vuoron tiedot</h2></div>
              <button type="button" className="grid h-8 w-8 place-items-center rounded-full bg-slate-100" onClick={() => onEditingChange(null)} aria-label="Sulje">×</button>
            </div>
            {validationMessage && <div id="shift-validation-error" className="mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-bold text-red-900" role="alert">{validationMessage} Valitse toinen työntekijä tai muuta vuoron aikaa.</div>}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-bold">Päivä<input name="date" type="date" defaultValue={editing.date} className="h-11 rounded-lg border border-slate-200 px-3" required /></label>
              <label className="grid gap-1 text-sm font-bold">Kohde<select name="location" defaultValue={editing.locationId} className="h-11 rounded-lg border border-slate-200 px-3">{locations.map(location => <option key={location.id} value={location.id}>{location.name}</option>)}</select></label>
              <label className="grid gap-1 text-sm font-bold">Alkaa<input name="start" type="time" defaultValue={editing.start} className="h-11 rounded-lg border border-slate-200 px-3" required /></label>
              <label className="grid gap-1 text-sm font-bold">Päättyy<input name="end" type="time" defaultValue={editing.end} className="h-11 rounded-lg border border-slate-200 px-3" required /></label>
              <label className="grid gap-1 text-sm font-bold sm:col-span-2">Työntekijä<select name="worker" defaultValue={editing.workerId ?? ''} aria-invalid={Boolean(validationMessage)} aria-describedby={validationMessage ? 'shift-validation-error' : undefined} className="h-11 rounded-lg border border-slate-200 px-3"><option value="">Ei tekijää</option>{workers.map(worker => <option key={worker.id} value={worker.id}>{worker.name}</option>)}</select></label>
            </div>
            <div className="mt-6 flex justify-between">
              {!isNew ? <button type="button" className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700" onClick={() => onDeleteShift(editing)}>Poista vuoro</button> : <span />}
              <div className="flex gap-2"><button type="button" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold" onClick={() => onEditingChange(null)}>Peruuta</button><button type="submit" className="rounded-lg bg-[#1d4b9a] px-4 py-2 text-sm font-bold text-white">Tallenna</button></div>
            </div>
          </form>
        </dialog>
      )}
    </>
  )
}
