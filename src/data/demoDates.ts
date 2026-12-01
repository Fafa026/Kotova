export function getCurrentWeekMonday(referenceDate: Date): string {
  const monday = new Date(referenceDate)
  monday.setHours(12, 0, 0, 0)
  const day = monday.getDay()
  monday.setDate(monday.getDate() + (day === 0 ? -6 : 1 - day))
  return formatLocalDate(monday)
}

export function rebaseSampleDate(sampleDate: string, referenceDate: Date): string {
  const sampleAnchor = new Date('2026-11-29T12:00:00')
  const sampleValue = new Date(`${sampleDate}T12:00:00`)
  const referenceMonday = new Date(`${getCurrentWeekMonday(referenceDate)}T12:00:00`)
  const dayOffset = Math.round((sampleValue.getTime() - sampleAnchor.getTime()) / 86400000)
  referenceMonday.setDate(referenceMonday.getDate() + dayOffset)
  return formatLocalDate(referenceMonday)
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
