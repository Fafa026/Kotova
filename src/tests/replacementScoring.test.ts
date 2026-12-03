import { describe, expect, it } from 'vitest'
import type { Location, ReplacementModel, Shift, Worker } from '../domain/types'
import { rankReplacementCandidates, scoreReplacementCandidate } from '../domain/replacementScoring'

const location: Location = {
  id: 'target',
  name: 'Kohde',
  address: 'Esimerkkitie 1',
  requiredSkill: 'perussiivous',
  familiarWorkerIds: [],
  postalCode: '00100',
  regionName: 'Helsinki',
  language: 'fi',
}

const shift: Shift = {
  id: 'open-shift',
  date: '2027-01-05',
  locationId: location.id,
  start: '09:00',
  end: '11:00',
  workerId: null,
  status: 'missing',
}

const workers: Worker[] = [
  {
    id: 'nearby',
    name: 'Aino Esimerkki',
    skills: ['perussiivous'],
    sick: false,
    role: 'kiertava_sijainen',
    postalCode: '00100',
    languages: ['fi'],
  },
  {
    id: 'reserve',
    name: 'Bertta Esimerkki',
    skills: ['perussiivous'],
    sick: false,
    role: 'kiertava_sijainen',
    postalCode: '00200',
    nearbyAreas: ['Helsinki'],
    languages: ['fi'],
  },
]

const shifts: Shift[] = [
  ...Array.from({ length: 4 }, (_, index): Shift => ({
    ...shift,
    id: `assigned-${index}`,
    workerId: workers[0].id,
    status: 'normal',
  })),
]

function rankedWithTravelWeight(travel: number) {
  const model: ReplacementModel = {
    id: 'test',
    name: 'Testimalli',
    description: '',
    maxTravelMinutes: 60,
    weights: { travel, familiarity: 0, loadBalance: 1 },
  }
  return rankReplacementCandidates(workers.map(worker => ({
    worker,
    score: scoreReplacementCandidate(worker, shift, location, shifts, model),
    issues: [],
  })))
}

describe('sijaisehdokkaiden pisteytys', () => {
  it('vaihtaa ehdokkaiden järjestyksen, kun liukusäädin muuttaa siirtymän painoa', () => {
    expect(rankedWithTravelWeight(0).map(candidate => candidate.worker.id)).toEqual(['reserve', 'nearby'])
    expect(rankedWithTravelWeight(10).map(candidate => candidate.worker.id)).toEqual(['nearby', 'reserve'])
  })

  it('erittelee viisi tekijää ja laskee kokonaispisteet niiden summana', () => {
    const score = rankedWithTravelWeight(10)[0].score
    expect(score).toMatchObject({
      travel: 80,
      role: 10,
      familiarity: 0,
      language: 10,
      loadBalance: 2,
      total: 102,
    })
  })
})
