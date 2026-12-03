import { areas } from '../data/seed'
import type { DemoSearchResults } from '../domain/demoSearch'
import { estimatedTravelMinutes, rankReplacementCandidates, scoreReplacementCandidate } from '../domain/replacementScoring'
import type { Absence, Location, ReplacementModel, Shift, Worker } from '../domain/types'

interface UseSchedulingDataParams {
  activeDate: string
  selectedArea: string
  selectedShift: Shift | null
  workers: Worker[]
  shifts: Shift[]
  absences: Absence[]
  locations: Location[]
  seedShifts: Shift[]
  activeModel: ReplacementModel
  searchResults: DemoSearchResults | null
  isSearching: boolean
}

export function useSchedulingData({
  activeDate,
  selectedArea,
  selectedShift,
  workers,
  shifts,
  absences,
  locations,
  seedShifts,
  activeModel,
  searchResults,
  isSearching,
}: UseSchedulingDataParams) {
  const areaNames = [...new Set(areas.map(area => area.area))]
  const weekShifts = shifts.filter(shift => shift.date >= activeDate && shift.date <= addDays(activeDate, 6))
  const openShifts = weekShifts.filter(shift => shift.status === 'missing' || shift.status === 'unhandled')
  const areaLocationIds = new Set(locations.filter(location => location.regionName === selectedArea).map(location => location.id))
  const visibleOpenShifts = openShifts.filter(shift => areaLocationIds.has(shift.locationId))
  const workerRows = isSearching
    ? searchResults?.workers ?? []
    : workers.filter(worker => worker.homeArea === selectedArea)
  const customerRows = isSearching
    ? searchResults?.locations ?? []
    : locations.filter(location => location.regionName === selectedArea)

  function getAreaWorkers(area: string) {
    const areaSubstitutes = workers
      .filter(worker => worker.role === 'kiertava_sijainen' && worker.nearbyAreas?.includes(area))
      .slice(0, 12)
    return [
      ...areaSubstitutes,
      ...workers.filter(worker => worker.homeArea === area && worker.role !== 'kiertava_sijainen').slice(0, 2),
    ]
  }

  function candidateIssues(worker: Worker, shift: Shift) {
    const issues: string[] = []
    if (worker.sick || absences.some(item => item.workerId === worker.id && shift.date >= item.startDate && shift.date <= item.endDate)) {
      issues.push('Työntekijä on poissa')
    }
    const weekday = new Date(`${shift.date}T12:00:00`).getDay()
    if (worker.workDays && !worker.workDays.includes(weekday === 0 ? 7 : weekday)) issues.push('Ei työpäivä')
    if (worker.workWindow && (shift.start < worker.workWindow.start || shift.end > worker.workWindow.end)) {
      issues.push('Käynti ylittää vuoroikkunan')
    }
    if (shifts.some(item => item.id !== shift.id && item.workerId === worker.id && item.date === shift.date &&
      item.start < shift.end && shift.start < item.end)) issues.push('Päällekkäinen vuoro')
    const location = locations.find(item => item.id === shift.locationId)
    if (location?.petInfo?.toLocaleLowerCase('fi').includes('allerg') && worker.allergies?.length) {
      issues.push('Lemmikki- tai allergiarajoite')
    }
    const travel = location ? estimatedTravelMinutes(worker, location) : Number.POSITIVE_INFINITY
    if (travel > activeModel.maxTravelMinutes) issues.push(`Siirtymäaika ${travel} min ylittää rajan`)
    return issues
  }

  const areaWorkers = getAreaWorkers(selectedArea)
  const settingsPreviewShift = openShifts.find(shift => {
    const location = locations.find(item => item.id === shift.locationId)
    if (!location) return false
    const eligibleWorkers = getAreaWorkers(location.regionName ?? '')
      .filter(worker => candidateIssues(worker, shift).length === 0)
    return new Set(eligibleWorkers.map(worker => estimatedTravelMinutes(worker, location))).size > 1
  }) ?? openShifts.find(shift => {
    const location = locations.find(item => item.id === shift.locationId)
    return location && getAreaWorkers(location.regionName ?? '').some(worker => candidateIssues(worker, shift).length === 0)
  }) ?? seedShifts.find(shift => locations.some(location => location.id === shift.locationId)) ?? seedShifts[0]
  const settingsPreviewLocation = locations.find(location => location.id === settingsPreviewShift.locationId)
  const settingsPreviewCandidates = settingsPreviewLocation
    ? rankReplacementCandidates(getAreaWorkers(settingsPreviewLocation.regionName ?? '')
      .filter(worker => candidateIssues(worker, settingsPreviewShift).length === 0)
      .map(worker => ({
        worker,
        score: scoreReplacementCandidate(worker, settingsPreviewShift, settingsPreviewLocation, shifts, activeModel),
        issues: [],
      })))
    : []
  const rankedAreaCandidates = selectedShift
    ? (() => {
      const location = locations.find(item => item.id === selectedShift.locationId)
      if (!location) return areaWorkers.map(worker => ({ worker, issues: [], score: null }))
      return rankReplacementCandidates(areaWorkers.map(worker => ({
        worker,
        issues: candidateIssues(worker, selectedShift),
        score: scoreReplacementCandidate(worker, selectedShift, location, shifts, activeModel),
      })))
    })()
    : areaWorkers.map(worker => ({ worker, issues: [], score: null }))

  return {
    areaNames,
    weekShifts,
    openShifts,
    visibleOpenShifts,
    workerRows,
    customerRows,
    candidateIssues,
    rankedAreaCandidates,
    settingsPreviewShift,
    settingsPreviewLocation,
    settingsPreviewCandidates,
  }
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + days)
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}
