import { describe, expect, it } from 'vitest'
import { areas, locations, replacementModels, workers } from '../data/seed'
import { seedShifts, today } from '../data/shifts'

describe('sijaishakujen pohjadata', () => {
  it('sisältää 40 työntekijää, joista 12 sijaista, sekä 30 asiakasta ja kohdetta', () => {
    expect(workers).toHaveLength(40)
    expect(workers.filter(worker => worker.role === 'kiertava_sijainen')).toHaveLength(12)
    expect(locations).toHaveLength(30)
    expect(new Set(locations.map(location => location.id)).size).toBe(30)
    expect(new Set(locations.map(location => location.customerName)).size).toBe(30)
    expect(areas.every(area => area.postalCode && area.area && area.municipality)).toBe(true)
  })

  it('sisältää kaksi valmista asetusmallia', () => {
    expect(replacementModels.map(model => model.name)).toEqual(['Perusmalli', 'Ruuhkamalli'])
    expect(replacementModels[0].maxTravelMinutes).toBe(30)
    expect(Object.keys(replacementModels[0].weights)).toEqual(['travel', 'familiarity', 'loadBalance'])
    expect(Object.keys(replacementModels[1].weights)).toEqual(['travel', 'familiarity', 'loadBalance'])
  })

  it('pohjadatan nimissä ei ole numeroituja mallinimiä', () => {
    expect(workers.some(worker => / \d+$/.test(worker.name))).toBe(false)
    expect(locations.some(location => /(?:Katu|tie|polku) \d+$/.test(location.address))).toBe(true)
  })

  it('käyttää luontevia nimiä eikä toista koko nimeä tai sukunimeä', () => {
    const allNames = [
      ...workers.map(worker => worker.name),
      ...locations.map(location => location.customerName ?? location.name),
    ]
    const surnames = allNames.map(name => name.trim().split(/\s+/).slice(-1)[0].toLocaleLowerCase('fi'))
    expect(new Set(allNames).size).toBe(allNames.length)
    expect(new Set(surnames).size).toBe(surnames.length)
    expect(workers.some(worker => ['Aada', 'Aapo', 'Aino', 'Elias'].includes(worker.name.split(' ')[0]))).toBe(true)
    expect(locations.every(location => /^[A-ZÄÖÅ][a-zäöå-]+ [A-ZÄÖÅ][a-zäöå]+$/.test(location.customerName ?? ''))).toBe(true)
  })

  it('jakaa työntekijöille vapaapäiviä ja järkevät vuoroikkunat', () => {
    expect(new Set(workers.map(worker => worker.workDays?.join(','))).size).toBeGreaterThan(5)
    expect(workers.every(worker => worker.workDays?.length === 5)).toBe(true)
    expect(workers.every(worker => Number(worker.workWindow?.start.slice(0, 2)) >= 8)).toBe(true)
    expect(new Set(workers.map(worker => `${worker.workWindow?.start}-${worker.workWindow?.end}`))).toEqual(
      new Set(['08:00-16:00', '09:00-17:00', '10:00-18:00']),
    )
  })

  it('sijoittaa avoimia vuoroja kaikille alueille valitun viikon ajalle', () => {
    const end = new Date(`${today}T12:00:00`)
    end.setDate(end.getDate() + 6)
    const lastDay = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`
    const openShifts = seedShifts
      .filter(shift => shift.status === 'missing' && shift.date >= today && shift.date <= lastDay)
    const openAreas = new Set(openShifts
      .map(shift => locations.find(location => location.id === shift.locationId)?.regionName))
    expect(openAreas.size).toBe(areas.length)
    expect(openShifts.length - 1).toBeGreaterThanOrEqual(7)
  })

  it('jättää jokaiseen tulevaan avoimeen vuoroon vähintään kolme kelvollista sijaista', () => {
    const shiftsInDemo = seedShifts.filter(shift =>
      shift.status === 'missing' &&
      shift.date >= today &&
      shift.date <= addDays(today, 13),
    )
    expect(shiftsInDemo.length).toBeGreaterThan(0)

    for (const shift of shiftsInDemo) {
      const location = locations.find(item => item.id === shift.locationId)!
      const weekday = new Date(`${shift.date}T12:00:00`).getDay() || 7
      const availableSubstitutes = workers.filter(worker =>
        worker.role === 'kiertava_sijainen' &&
        worker.reserveWeekday === weekday &&
        !worker.sick &&
        worker.workDays?.includes(weekday) &&
        worker.nearbyAreas?.includes(location.regionName ?? '') &&
        shift.start >= worker.workWindow!.start &&
        shift.end <= worker.workWindow!.end &&
        !seedShifts.some(other =>
          other.workerId === worker.id &&
          other.date === shift.date &&
          other.start < shift.end &&
          shift.start < other.end,
        ),
      )
      expect(
        availableSubstitutes,
        `${shift.id} on ${shift.date} (weekday ${weekday}); reserve weekdays: ${workers.filter(worker => worker.role === 'kiertava_sijainen').map(worker => `${worker.id}:${worker.reserveWeekday}`).join(', ')}`,
      ).toHaveLength(3)
    }
  })

  it('käyttää oikeita aluekohtaisia postinumeroita ja useita katuja', () => {
    for (const location of locations) {
      const area = areas.find(item => item.area === location.regionName)
      expect(area?.postalCodes).toContain(location.postalCode)
    }
    expect(areas.every(area => (area.postalCodes?.length ?? 0) > 1)).toBe(true)
    for (const area of areas) {
      const streets = new Set(locations
        .filter(location => location.regionName === area.area)
        .map(location => location.address.replace(/\s+\d+.*$/, '')))
      expect(streets.size).toBeGreaterThan(1)
    }
    const confirmedMunicipalities = new Map([
      ['Kauniainen', ['02700', '02701']],
      ['Kerava', ['04200', '04250', '04260']],
      ['Tuusula', ['04310', '04320', '04360']],
      ['Nurmijärvi', ['01900', '01860', '01920']],
    ])
    for (const [municipality, postalCodes] of confirmedMunicipalities) {
      expect(areas.find(area => area.municipality === municipality)).toMatchObject({
        area: municipality,
        municipality,
        postalCodes,
      })
    }
    expect(locations.find(location => location.id === 'olli')).toMatchObject({
      address: 'Tikkurilantie 41 As 7',
      postalCode: '01300',
    })
  })

  it('täyttää noin 30 viikkotuntia useilla 2–4 tunnin käynneillä ilman päällekkäisyyksiä', () => {
    for (const shift of seedShifts) {
      const [startHour, startMinute] = shift.start.split(':').map(Number)
      const [endHour, endMinute] = shift.end.split(':').map(Number)
      const hours = (endHour * 60 + endMinute - startHour * 60 - startMinute) / 60
      expect(hours).toBeGreaterThanOrEqual(2)
      expect(hours).toBeLessThanOrEqual(4)
    }

    const assigned = seedShifts.filter(shift => shift.workerId)
    for (const shift of assigned) {
      const worker = workers.find(item => item.id === shift.workerId)!
      const weekday = new Date(`${shift.date}T12:00:00`).getDay() || 7
      expect(worker.workDays).toContain(weekday)
      expect(shift.start >= worker.workWindow!.start).toBe(true)
      expect(shift.end <= worker.workWindow!.end).toBe(true)
      const overlap = assigned.some(other =>
        other.id !== shift.id &&
        other.workerId === shift.workerId &&
        other.date === shift.date &&
        other.start < shift.end &&
        shift.start < other.end,
      )
      expect(overlap).toBe(false)
    }

    for (let week = 0; week < 2; week++) {
      const weekStart = addDays(today, week * 7)
      const weekEnd = addDays(weekStart, 6)
      for (const worker of workers) {
        const workerWeekShifts = seedShifts.filter(shift =>
          shift.workerId === worker.id && shift.date >= weekStart && shift.date <= weekEnd,
        )
        const weeklyHours = workerWeekShifts.reduce((hours, shift) => {
          const [startHour, startMinute] = shift.start.split(':').map(Number)
          const [endHour, endMinute] = shift.end.split(':').map(Number)
          return hours + (endHour * 60 + endMinute - startHour * 60 - startMinute) / 60
        }, 0)
        expect(worker.weeklyTarget).toBe(30)
        expect(weeklyHours, `${worker.id} week ${week + 1}`).toBeGreaterThanOrEqual(27)
        expect(weeklyHours).toBeLessThanOrEqual(30)
        expect(workerWeekShifts.length, `${worker.id} week ${week + 1}`).toBeGreaterThanOrEqual(8)
        expect(workerWeekShifts.length).toBeLessThanOrEqual(15)
        expect(new Set(workerWeekShifts.map(shift => shift.date)).size).toBeLessThan(worker.workDays?.length ?? 5)
      }
    }
  })
})

function addDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + days)
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}
