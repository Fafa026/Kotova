import type { Location, ReplacementModel, Shift, Worker } from './types'

export interface ReplacementScoreBreakdown {
  travel: number
  role: number
  familiarity: number
  language: number
  loadBalance: number
  total: number
}

export interface ReplacementCandidate {
  worker: Worker
  score: ReplacementScoreBreakdown
  issues: readonly string[]
}

export function estimatedTravelMinutes(worker: Worker, location: Location) {
  if (worker.postalCode === location.postalCode) return 12
  return worker.nearbyAreas?.includes(location.regionName ?? '') ? 24 : 60
}

export function scoreReplacementCandidate(
  worker: Worker,
  shift: Shift,
  location: Location,
  shifts: readonly Shift[],
  model: ReplacementModel,
): ReplacementScoreBreakdown {
  const travelBase = Math.max(0, 10 - (estimatedTravelMinutes(worker, location) / model.maxTravelMinutes) * 10)
  const role = worker.role === 'kiertava_sijainen' ? 10 : 0
  const familiarity = location.familiarWorkerIds.includes(worker.id) ? 10 * model.weights.familiarity : 0
  const language = location.language && worker.languages?.includes(location.language) ? 10 : 0
  const dailyLoad = shifts.filter(item => item.workerId === worker.id && item.date === shift.date).length
  const loadBase = Math.max(0, 10 - dailyLoad * 2)
  const breakdown = {
    travel: travelBase * model.weights.travel,
    role,
    familiarity,
    language,
    loadBalance: loadBase * model.weights.loadBalance,
  }

  return {
    ...breakdown,
    total: Object.values(breakdown).reduce((total, points) => total + points, 0),
  }
}

export function rankReplacementCandidates(candidates: readonly ReplacementCandidate[]) {
  return [...candidates].sort((left, right) => {
    const leftEligible = left.issues.length === 0
    const rightEligible = right.issues.length === 0
    if (leftEligible !== rightEligible) return leftEligible ? -1 : 1
    return right.score.total - left.score.total
  })
}
