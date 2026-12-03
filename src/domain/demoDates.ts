export function addDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + days)
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

export function weekLabel(date: string) {
  const value = new Date(`${date}T12:00:00`)
  const end = addDays(date, 6)
  return `${value.toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric' })}–${new Date(`${end}T12:00:00`).toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric' })}`
}
