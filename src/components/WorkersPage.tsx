import type { Shift, Worker } from '../domain/types'

interface WorkersPageProps {
  workers: readonly Worker[]
  rows: readonly Worker[]
  shifts: readonly Shift[]
  activeDate: string
  selectedArea: string
  areaNames: readonly string[]
  page: number
  onAreaChange: (area: string) => void
  onPageChange: (page: number) => void
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + days)
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

function shiftHours(shift: Shift) {
  const [startHour, startMinute] = shift.start.split(':').map(Number)
  const [endHour, endMinute] = shift.end.split(':').map(Number)
  return (endHour * 60 + endMinute - startHour * 60 - startMinute) / 60
}

export function WorkersPage({
  workers,
  rows,
  shifts,
  activeDate,
  selectedArea,
  areaNames,
  page,
  onAreaChange,
  onPageChange,
}: WorkersPageProps) {
  const visibleRows = rows.slice((page - 1) * 15, page * 15)

  return (
    <main className="ml-[216px] mt-[72px] p-6">
      <div className="flex items-end justify-between">
        <div><p className="text-xs font-black uppercase text-slate-500">Henkilöstö</p><h1 className="mt-1 text-2xl font-black">Työntekijät ({workers.length})</h1></div>
        <select aria-label="Työntekijöiden alue" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm" value={selectedArea} onChange={event => onAreaChange(event.target.value)}>{areaNames.map(area => <option key={area}>{area}</option>)}</select>
      </div>
      <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left"><tr>{['Työntekijä', 'Rooli', 'Alue', 'Vuoroikkuna', 'Tunnit ja vuorot viikolla', 'Poissaolo'].map(label => <th key={label} className="border-b px-4 py-3">{label}</th>)}</tr></thead>
          <tbody>{visibleRows.map(worker => {
            const workerShifts = shifts.filter(shift =>
              shift.workerId === worker.id && shift.date >= activeDate && shift.date <= addDays(activeDate, 6),
            )
            const hours = workerShifts.reduce((total, shift) => total + shiftHours(shift), 0)
            return (
              <tr key={worker.id} className="border-b last:border-0">
                <td className="px-4 py-3 font-bold">{worker.name}</td>
                <td className="px-4 py-3">{worker.role === 'kiertava_sijainen' ? 'Kiertävä sijainen' : 'Vakiosiivooja'}</td>
                <td className="px-4 py-3">{worker.homeArea}</td>
                <td className="px-4 py-3">{worker.workWindow?.start}–{worker.workWindow?.end}</td>
                <td className="px-4 py-3">{hours.toLocaleString('fi-FI')} / {worker.weeklyTarget ?? 30} h · {workerShifts.length} vuoroa</td>
                <td className="px-4 py-3"><span className={worker.sick ? 'rounded-full bg-red-100 px-2 py-1 text-xs font-bold text-red-700' : 'text-slate-500'}>{worker.sick ? 'Poissa' : 'Ei poissaoloja'}</span></td>
              </tr>
            )
          })}</tbody>
        </table>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button disabled={page === 1} onClick={() => onPageChange(page - 1)} className="rounded border px-3 py-2 text-sm disabled:opacity-40">Edellinen</button>
        <span className="px-3 py-2 text-sm">Sivu {page}</span>
        <button disabled={page * 15 >= rows.length} onClick={() => onPageChange(page + 1)} className="rounded border px-3 py-2 text-sm disabled:opacity-40">Seuraava</button>
      </div>
    </main>
  )
}
