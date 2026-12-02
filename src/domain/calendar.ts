// Muodostaa maanantaista alkavan kalenteriruudukon ja laskee ISO-viikkonumeron.
export function startOfMondayWeek(date: string): Date {
  const value = new Date(`${date}T12:00:00`)
  const day = value.getDay()
  value.setDate(value.getDate() + (day === 0 ? -6 : 1 - day))
  return value
}

export function monthGridDays(year: number, monthIndex: number): string[] {
  const start = startOfMondayWeek(`${year}-${String(monthIndex + 1).padStart(2, '0')}-01`)
  const days: string[] = []
  for (let index = 0; index < 42; index++) {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    days.push(`${y}-${m}-${d}`)
  }
  return days
}

export function isoWeekNumber(date: Date): number {
  const value = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const day = value.getUTCDay() || 7
  value.setUTCDate(value.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(value.getUTCFullYear(), 0, 1))
  return Math.ceil((((value.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
}
