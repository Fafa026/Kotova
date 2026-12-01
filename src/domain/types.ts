export type Skill = 'perussiivous' | 'ikkunanpesu' | 'lattiahoito' | 'rakennussiivous' | 'hygieniasiivous'

export interface Worker {
  id: string
  name: string
  initials: string
  skills: Skill[]
  sick: boolean
  preferences?: WorkerPreferences
}

export interface WorkerPreferences {
  preferredTime: 'aamu' | 'ilta' | 'joustava'
  dayOffs: string[]
  note: string
}

export type CleaningType = 'perussiivous' | 'ikkunanpesu' | 'lattiahoito' | 'rakennussiivous' | 'hygieniasiivous'
export type OrderStatus = 'uusi' | 'vahvistettu' | 'vuoroitettu' | 'tehty' | 'peruttu'
export type Recurrence = 'kertaluonteinen' | 'viikoittain' | 'kuukausittain'
export type ContractRecurrence = 'joka_viikko' | 'joka_toinen_viikko' | 'kuukausittain'
export type ContractMonthlyRule = 'paiva' | 'ensimmainen_maanantai' | 'viimeinen_paiva'
export type PreferenceStrength = 'toive' | 'pakollinen'

export interface CleaningOrder {
  id: string
  number: string
  customerName: string
  locationName: string
  address: string
  cleaningType: CleaningType
  description: string
  tasks: string[]
  area: number
  duration: number
  date: string
  startTime: string
  recurrence: Recurrence
  preferredWorkerId: string | null
  preferenceStrength: PreferenceStrength
  specialInstructions: string
  status: OrderStatus
  linkedShiftId: string | null
  orderType?: 'kertatilaus' | 'sopimus'
  contractRecurrence?: ContractRecurrence
  weekday?: number
  monthlyDay?: number
  monthlyRule?: ContractMonthlyRule
  contractStart?: string
  contractEnd?: string
  allowedWeekdays?: number[]
  allowedStartTime?: string
  allowedEndTime?: string
  allowedText?: string
  accessInstructions?: string
  exceptionDays?: string[]
  seriesId?: string
}

export interface Location {
  id: string
  name: string
  address: string
  requiredSkill: Skill
  familiarWorkerIds: string[]
  area: number
  pets: string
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
  linkedOrderId?: string
  seriesId?: string
}

export interface ChangeLogEntry {
  id: string
  at: string
  message: string
  reason: string
  snapshot: DemoSnapshot
  orders: CleaningOrder[]
}

export interface DemoSnapshot {
  workers: Worker[]
  shifts: Shift[]
}
