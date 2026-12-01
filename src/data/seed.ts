import type { Location, Worker } from '../domain/types'
import { rebaseSampleDate } from './demoDates'

export const skills = ['perussiivous', 'ikkunanpesu', 'lattiahoito', 'rakennussiivous', 'hygieniasiivous'] as const

const workerTemplates: Worker[] = [
  { id: 'liisa', name: 'Liisa Koskinen', initials: 'LK', skills: ['perussiivous', 'ikkunanpesu', 'lattiahoito'], sick: false, preferences: { preferredTime: 'aamu', dayOffs: ['2026-12-06'], note: 'Pyrkii ajoittain aikaiseen aamuvuoroon.' } },
  { id: 'mikko', name: 'Mikko Laine', initials: 'ML', skills: ['perussiivous', 'lattiahoito', 'rakennussiivous'], sick: true, preferences: { preferredTime: 'ilta', dayOffs: ['2026-12-02'], note: 'Toivoo iltapäivän ja iltavuoroja.' } },
  { id: 'aisha', name: 'Aisha Nurmi', initials: 'AN', skills: ['perussiivous', 'hygieniasiivous', 'ikkunanpesu'], sick: false, preferences: { preferredTime: 'aamu', dayOffs: ['2026-12-05'], note: 'Ei mielellään myöhäisiä vuoroja.' } },
  { id: 'jani', name: 'Jani Virtanen', initials: 'JV', skills: ['perussiivous', 'lattiahoito', 'ikkunanpesu'], sick: true, preferences: { preferredTime: 'joustava', dayOffs: ['2026-12-07'], note: 'Joustaa, mutta toivoo vapaita maanantaina.' } },
  { id: 'emma', name: 'Emma Lehtinen', initials: 'EL', skills: ['perussiivous', 'rakennussiivous', 'hygieniasiivous'], sick: false, preferences: { preferredTime: 'ilta', dayOffs: ['2026-12-03'], note: 'Toivoo rakennussiivouksia.' } },
  { id: 'oona', name: 'Oona Mäki', initials: 'OM', skills: ['perussiivous', 'ikkunanpesu', 'hygieniasiivous'], sick: false, preferences: { preferredTime: 'aamu', dayOffs: ['2026-12-08'], note: 'Pyrkii päättämään vuoron aikaisin.' } },
  { id: 'sami', name: 'Sami Rautiainen', initials: 'SR', skills: ['perussiivous', 'lattiahoito'], sick: false, preferences: { preferredTime: 'joustava', dayOffs: ['2026-11-30'], note: 'Joustava ja valmis vaihdoksiin.' } },
  { id: 'venla', name: 'Venla Hämäläinen', initials: 'VH', skills: ['perussiivous', 'hygieniasiivous', 'ikkunanpesu'], sick: false, preferences: { preferredTime: 'ilta', dayOffs: ['2026-12-06'], note: 'Ei vuoroja viikonlopun aamuna.' } },
]

export function createSeedWorkers(referenceDate: Date): Worker[] {
  return workerTemplates.map(worker => ({
    ...worker,
    preferences: worker.preferences ? {
      ...worker.preferences,
      dayOffs: worker.preferences.dayOffs.map(date => rebaseSampleDate(date, referenceDate)),
    } : undefined,
  }))
}

export const workers = createSeedWorkers(new Date())

export const locations: Location[] = [
  { id: 'aino', name: 'Aino Lehdon koti', address: 'Esimerkkitie 12 A 4', requiredSkill: 'ikkunanpesu', familiarWorkerIds: ['liisa', 'oona'], area: 68, pets: '1 rauhallinen kissa' },
  { id: 'matti', name: 'Matti Niemen koti', address: 'Koivukatu 8 B 12', requiredSkill: 'hygieniasiivous', familiarWorkerIds: ['aisha', 'venla'], area: 54, pets: 'Ei lemmikkejä' },
  { id: 'laura', name: 'Laura Mäkisen koti', address: 'Näytepolku 5 C 2', requiredSkill: 'lattiahoito', familiarWorkerIds: ['mikko', 'jani'], area: 92, pets: 'Pieni koira' },
  { id: 'olli', name: 'Olli Virtasen koti', address: 'Mallitie 21 As 7', requiredSkill: 'perussiivous', familiarWorkerIds: ['emma', 'sami'], area: 76, pets: 'Kaksi marsua' },
  { id: 'sanna', name: 'Sanna Rautiainen koti', address: 'Rantakatu 14 A 8', requiredSkill: 'hygieniasiivous', familiarWorkerIds: ['venla', 'aisha'], area: 61, pets: 'Ei lemmikkejä' },
  { id: 'henna', name: 'Henna Salosen koti', address: 'Satamakatu 3 C 15', requiredSkill: 'rakennussiivous', familiarWorkerIds: ['mikko', 'emma'], area: 83, pets: 'Ei lemmikkejä' },
]
