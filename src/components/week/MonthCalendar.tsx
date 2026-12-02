import type { CleaningOrder, Location, Shift, Worker } from '../../domain/types'

interface MonthCalendarProps {
  monthDays: string[]
  monthStart: Date
  monthShifts: Shift[]
  workerFilter: string
  workers: Worker[]
  locations: Location[]
  orders: CleaningOrder[]
  today: string
  hours: (shift: Shift) => number
  shiftStatusLabel: (shift: Shift) => string
  onSelectShift: (shift: Shift) => void
}

export function MonthCalendar({
  monthDays,
  monthStart,
  monthShifts,
  workerFilter,
  workers,
  locations,
  orders,
  today,
  hours,
  shiftStatusLabel,
  onSelectShift,
}: MonthCalendarProps) {
  return (
    <>
      {monthShifts.length === 0 && (
        <p className="mt-5 rounded-lg border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-700" role="status">
          Kuukaudessa ei ole näytettäviä vuoroja. Kokeile toista kuukautta tai väljennä suodattimia.
        </p>
      )}
      <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <div className="min-w-[700px]">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-100">
            {['Ma','Ti','Ke','To','Pe','La','Su'].map(day => (
              <div key={day} className="border-r border-slate-200 p-2 text-center text-xs font-black text-slate-700">{day}</div>
            ))}
          </div>
          <div className="grid auto-rows-fr grid-cols-7">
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
                onClick={() => dayShifts[0] && onSelectShift(dayShifts[0])}
                aria-label={`${date}, ${dayShifts.length} vuoroa${dayShifts.length ? `: ${dayShifts.map(shift => `${shift.start}, ${locations.find(location => location.id === shift.locationId)?.name ?? 'kohde'}, ${shiftStatusLabel(shift)}`).join('; ')}` : ''}`}
                aria-current={date === today ? 'date' : undefined}
                aria-haspopup={dayShifts.length ? 'dialog' : undefined}
              >
                <div className="flex items-start justify-between gap-1 text-xs">
                  <strong>{new Date(`${date}T12:00:00`).getDate()}</strong>
                  {dayHours > 0 && <span className="whitespace-nowrap text-[length:var(--font-size-tiny)] font-bold text-slate-700">{dayHours.toLocaleString('fi-FI')} h</span>}
                </div>
                {dayHours > 8 && <span className="mt-1 block text-[length:var(--font-size-tiny)] font-bold text-amber-900">⚠ Yli 8 h</span>}
                {hasSick && <span className="mt-1 block text-xs font-bold text-red-700">Sairaana</span>}
                {dayShifts.slice(0, 3).map(shift => {
                  const location = locations.find(item => item.id === shift.locationId)
                  const order = orders.find(item => item.linkedShiftId === shift.id)
                  return (
                    <span key={shift.id} className={`mt-1 block break-words rounded border px-1 py-1 text-[length:var(--font-size-tiny)] leading-4 ${shift.status === 'missing' ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-slate-50'}`}>
                      <strong>{shift.start}</strong> · {location?.name} · {order?.orderType === 'sopimus' ? 'Sopimus' : 'Kertatilaus'} · {shiftStatusLabel(shift)}
                    </span>
                  )
                })}
                {dayShifts.length > 3 && <span className="mt-1 block text-xs font-black text-brand">+{dayShifts.length - 3} lisää</span>}
              </button>
            )
          })}
          </div>
        </div>
      </div>
    </>
  )
}
