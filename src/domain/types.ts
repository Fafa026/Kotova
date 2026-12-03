export type Skill = 'perussiivous' | 'ikkunanpesu' | 'lattiahoito' | 'rakennussiivous' | 'hygieniasiivous'

export interface Worker {
  id: string
  name: string
  skills: Skill[]
  sick: boolean
  role?: 'vakiosiivooja' | 'kiertava_sijainen'
  postalCode?: string
  homeArea?: string
  nearbyAreas?: string[]
  languages?: ('fi' | 'sv' | 'en')[]
  workDays?: number[]
  reserveWeekday?: number
  workWindow?: { start: string; end: string }
  weeklyTarget?: number
  allergies?: string[]
}

export interface Absence {
  id: string
  workerId: string
  startDate: string
  endDate: string
  reason: 'sairaus' | 'loma' | 'muu'
}

export interface Location {
  id: string
  name: string
  address: string
  requiredSkill: Skill
  familiarWorkerIds: string[]
  postalCode?: string
  municipality?: string
  regionName?: string
  customerName?: string
  regularWorkerId?: string
  duration?: number
  contractType?: 'viikoittain' | 'joka_toinen_viikko' | 'kuukausittain' | 'kertatyö'
  contractTerm?: 'vuoden_maaraaikainen' | 'toistaiseksi'
  language?: 'fi' | 'sv' | 'en'
  petInfo?: string
  accessInfo?: string
  instructions?: string
}

export interface Shift {
  id: string
  date: string
  locationId: string
  start: string
  end: string
  workerId: string | null
  status: 'normal' | 'missing' | 'resolved' | 'unhandled'
  note?: string
}

export interface AreaDefinition {
  postalCode: string
  postalCodes?: string[]
  area: string
  municipality: string
}

export interface ReplacementModel {
  id: string
  name: string
  description: string
  maxTravelMinutes: number
  weights: {
    travel: number
    familiarity: number
    loadBalance: number
  }
}
