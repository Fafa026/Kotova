// Laskee sopimusvuorojen toistuvat päivät ja jättää asiakkaan poikkeuspäivät väliin.
export interface ContractOccurrenceOptions {
  startDate: string
  endDate?: string
  recurrence: 'joka_viikko' | 'joka_toinen_viikko' | 'kuukausittain'
  weekday?: number
  monthlyDay?: number
  monthlyRule?: 'paiva' | 'ensimmainen_maanantai' | 'viimeinen_paiva'
  exceptionDays?: string[]
}

function iso(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function parseIso(value: string): Date {
  return new Date(`${value}T12:00:00`)
}

function firstWeekdayOfMonth(year: number, month: number, weekday: number): Date {
  const date = new Date(year, month, 1, 12)
  date.setDate(1 + ((weekday - date.getDay() + 7) % 7))
  return date
}

function lastDayOfMonth(year: number, month: number): Date {
  return new Date(year, month + 1, 0, 12)
}

function matchesMonthlyRule(date: Date, options: ContractOccurrenceOptions): boolean {
  if (options.monthlyRule === 'ensimmainen_maanantai') {
    return iso(date) === iso(firstWeekdayOfMonth(date.getFullYear(), date.getMonth(), 1))
  }
  if (options.monthlyRule === 'viimeinen_paiva') {
    return iso(date) === iso(lastDayOfMonth(date.getFullYear(), date.getMonth()))
  }
  const day = options.monthlyDay ?? parseIso(options.startDate).getDate()
  const last = lastDayOfMonth(date.getFullYear(), date.getMonth()).getDate()
  return date.getDate() === Math.min(day, last)
}

export function getContractOccurrences(options: ContractOccurrenceOptions, horizonEnd: string): string[] {
  const start = parseIso(options.startDate)
  const end = options.endDate ? parseIso(options.endDate) : parseIso(horizonEnd)
  const horizon = parseIso(horizonEnd)
  const actualEnd = end < horizon ? end : horizon
  const exceptions = new Set(options.exceptionDays ?? [])
  const occurrences: string[] = []

  if (options.recurrence === 'joka_viikko' || options.recurrence === 'joka_toinen_viikko') {
    const first = new Date(start)
    const weekday = options.weekday ?? first.getDay()
    const delta = (weekday - first.getDay() + 7) % 7
    first.setDate(first.getDate() + delta)
    const interval = options.recurrence === 'joka_toinen_viikko' ? 14 : 7
    for (let date = new Date(first); date <= actualEnd;) {
      if (date >= start) {
        const value = iso(date)
        if (!exceptions.has(value)) occurrences.push(value)
      }
      date = new Date(date)
      date.setDate(date.getDate() + interval)
    }
  } else {
    let date = new Date(start)
    const monthCursor = new Date(date.getFullYear(), date.getMonth(), 1, 12)
    while (monthCursor <= actualEnd) {
      if (matchesMonthlyRule(monthCursor, options) || monthCursor <= actualEnd) {
        let candidate: Date
        if (options.monthlyRule === 'ensimmainen_maanantai') {
          candidate = firstWeekdayOfMonth(monthCursor.getFullYear(), monthCursor.getMonth(), 1)
        } else if (options.monthlyRule === 'viimeinen_paiva') {
          candidate = lastDayOfMonth(monthCursor.getFullYear(), monthCursor.getMonth())
        } else {
          const day = options.monthlyDay ?? start.getDate()
          const last = lastDayOfMonth(monthCursor.getFullYear(), monthCursor.getMonth()).getDate()
          candidate = new Date(monthCursor.getFullYear(), monthCursor.getMonth(), Math.min(day, last), 12)
        }
        if (candidate >= start && candidate <= actualEnd) {
          const value = iso(candidate)
          if (!exceptions.has(value)) occurrences.push(value)
        }
      }
      monthCursor.setMonth(monthCursor.getMonth() + 1)
    }
  }
  return occurrences
}

export function fitsAllowedVisitTime(
  date: string,
  startTime: string,
  durationHours: number,
  allowedWeekdays: number[],
  allowedStartTime: string,
  allowedEndTime: string,
  exceptions: string[] = [],
): { valid: boolean; message: string } {
  if (exceptions.includes(date)) {
    return { valid: false, message: 'Asiakas on merkinnyt tämän päivän poikkeuspäiväksi.' }
  }
  const dateObject = parseIso(date)
  const weekday = dateObject.getDay()
  if (!allowedWeekdays.includes(weekday)) {
    return { valid: false, message: 'Päivä ei kuulu asiakkaan sallittuihin käyntipäiviin.' }
  }
  const toMinutes = (value: string) => {
    const [h, m] = value.split(':').map(Number)
    return h * 60 + m
  }
  const start = toMinutes(startTime)
  const end = start + Math.round(durationHours * 60)
  if (start < toMinutes(allowedStartTime) || end > toMinutes(allowedEndTime)) {
    return { valid: false, message: `Käynti ei mahdu sallittuun aikaan ${allowedStartTime}–${allowedEndTime}.` }
  }
  return { valid: true, message: '' }
}

export function addMonthsIso(date: string, months: number): string {
  const value = parseIso(date)
  return iso(new Date(value.getFullYear(), value.getMonth() + months, value.getDate(), 12))
}
