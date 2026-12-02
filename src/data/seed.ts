import type { AreaDefinition, Location, ReplacementModel, Worker } from '../domain/types'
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

export const areas: AreaDefinition[] = [
  { postalCode: '00940', area: 'Helsinki Itä', municipality: 'Helsinki' },
  { postalCode: '00240', area: 'Helsinki Keski', municipality: 'Helsinki' },
  { postalCode: '02600', area: 'Espoo Itä', municipality: 'Espoo' },
  { postalCode: '01300', area: 'Vantaa Itä', municipality: 'Vantaa' },
  { postalCode: '02700', area: 'Espoo Keski', municipality: 'Espoo' },
  { postalCode: '01600', area: 'Vantaa Länsi', municipality: 'Vantaa' },
  { postalCode: '04400', area: 'Tuusula', municipality: 'Tuusula' },
  { postalCode: '05200', area: 'Kerava', municipality: 'Kerava' },
  { postalCode: '01900', area: 'Nurmijärvi', municipality: 'Nurmijärvi' },
]

function areaForPostal(postalCode: string): AreaDefinition {
  return areas.find(area => area.postalCode === postalCode) ?? areas[0]
}

export function createSeedWorkers(referenceDate: Date): Worker[] {
  const extras: Worker[] = []
  const firstNames = ['Anna', 'Laura', 'Maria', 'Katja', 'Sanna', 'Minna', 'Tiina', 'Elina', 'Noora', 'Venla', 'Mikko', 'Janne', 'Antti', 'Petri', 'Juha', 'Tuomas', 'Sami', 'Henri', 'Ari', 'Ville']
  const lastNames = ['Korhonen', 'Virtanen', 'Nieminen', 'Mäkinen', 'Lahtinen', 'Hämäläinen', 'Heikkinen', 'Koskinen', 'Lehtonen', 'Järvinen', 'Salminen', 'Rantanen']
  const postalCodes = ['00940', '00240', '02600', '01300', '02700', '01600', '04400', '05200', '01900']
  for (let i = 0; i < 92; i++) {
    const role = i < 9 ? 'kiertava_sijainen' : 'vakiosiivooja'
    const postalCode = postalCodes[(i * 7) % postalCodes.length]
    const name = `${firstNames[(i * 5) % firstNames.length]} ${lastNames[(i * 7) % lastNames.length]}`
    extras.push({
      id: `worker-${i + 9}`,
      name,
      initials: name.split(' ').map(part => part[0]).join(''),
      skills: i % 3 === 0 ? ['perussiivous', 'ikkunanpesu'] : i % 3 === 1 ? ['perussiivous', 'lattiahoito'] : ['perussiivous', 'hygieniasiivous'],
      sick: i === 27,
      role,
      postalCode,
      homeArea: areaForPostal(postalCode).area,
      nearbyAreas: [areaForPostal(postalCode).area],
      languages: i % 5 === 0 ? ['fi', 'sv'] : i % 7 === 0 ? ['fi', 'en'] : ['fi'],
      workDays: i % 4 === 0 ? [1, 2, 3, 4] : [1, 2, 3, 4, 5],
      workWindow: i % 3 === 0 ? { start: '07:00', end: '15:00' } : i % 3 === 1 ? { start: '08:00', end: '16:00' } : { start: '10:00', end: '18:00' },
      weeklyTarget: 40,
      allergies: i % 11 === 0 ? ['Kissojen allergia'] : [],
      preferences: { preferredTime: i % 2 === 0 ? 'aamu' : 'joustava', dayOffs: [], note: '' },
    })
  }
  return [...workerTemplates.map(worker => ({
    ...worker,
    role: 'vakiosiivooja' as const,
    postalCode: postalCodes[workerTemplates.indexOf(worker) % postalCodes.length],
    homeArea: areaForPostal(postalCodes[workerTemplates.indexOf(worker) % postalCodes.length]).area,
    nearbyAreas: ['Helsinki Itä', 'Helsinki Keski'],
    languages: ['fi', 'en'] as ('fi' | 'en')[],
    workDays: [1, 2, 3, 4, 5],
    workWindow: { start: '07:00', end: '15:00' },
    weeklyTarget: 40,
    allergies: [],
    preferences: worker.preferences ? {
      ...worker.preferences,
      dayOffs: worker.preferences.dayOffs.map(date => rebaseSampleDate(date, referenceDate)),
    } : undefined,
  })), ...extras]
}

export const workers = createSeedWorkers(new Date())

const baseLocations: Location[] = [
  { id: 'aino', name: 'Aino Lehdon koti', address: 'Esimerkkitie 12 A 4', requiredSkill: 'ikkunanpesu', familiarWorkerIds: ['liisa', 'oona'], area: 68, pets: '1 rauhallinen kissa' },
  { id: 'matti', name: 'Matti Niemen koti', address: 'Koivukatu 8 B 12', requiredSkill: 'hygieniasiivous', familiarWorkerIds: ['aisha', 'venla'], area: 54, pets: 'Ei lemmikkejä' },
  { id: 'laura', name: 'Laura Mäkisen koti', address: 'Näytepolku 5 C 2', requiredSkill: 'lattiahoito', familiarWorkerIds: ['mikko', 'jani'], area: 92, pets: 'Pieni koira' },
  { id: 'olli', name: 'Olli Virtasen koti', address: 'Mallitie 21 As 7', requiredSkill: 'perussiivous', familiarWorkerIds: ['emma', 'sami'], area: 76, pets: 'Kaksi marsua' },
  { id: 'sanna', name: 'Sanna Rautiainen koti', address: 'Rantakatu 14 A 8', requiredSkill: 'hygieniasiivous', familiarWorkerIds: ['venla', 'aisha'], area: 61, pets: 'Ei lemmikkejä' },
  { id: 'henna', name: 'Henna Salosen koti', address: 'Satamakatu 3 C 15', requiredSkill: 'rakennussiivous', familiarWorkerIds: ['mikko', 'emma'], area: 83, pets: 'Ei lemmikkejä' },
]

const streets = ['Merenkulkijankatu', 'Kivimiehenkatu', 'Koskelantie', 'Leppävaarankatu', 'Vantaankoskentie', 'Koivukylänväylä', 'Tuusulantie', 'Keravan kauppatie', 'Rajatie']
const customerFirst = ['Aino', 'Elina', 'Laura', 'Sanna', 'Marja', 'Heli', 'Kristiina', 'Päivi', 'Anna', 'Riikka']
const customerLast = ['Lehtonen', 'Nieminen', 'Virtanen', 'Korhonen', 'Laine', 'Mäkinen', 'Heikkinen', 'Salminen', 'Järvinen', 'Rantanen']

export const locations: Location[] = [
  ...baseLocations,
  ...Array.from({ length: 1994 }, (_, i) => {
    const postal = areas[(i * 5) % areas.length]
    const requiredSkill: Location['requiredSkill'] = i % 4 === 0 ? 'ikkunanpesu' : i % 5 === 0 ? 'lattiahoito' : i % 7 === 0 ? 'hygieniasiivous' : 'perussiivous'
    const contractType: NonNullable<Location['contractType']> = i % 10 === 0 ? 'kertatyö' : i % 3 === 0 ? 'joka_toinen_viikko' : i % 7 === 0 ? 'kuukausittain' : 'viikoittain'
    const language: NonNullable<Location['language']> = i % 8 === 0 ? 'sv' : i % 11 === 0 ? 'en' : 'fi'
    const regularWorker = i % 100
    const backupWorker = (i * 3 + 17) % 100
    const customerName = `${customerFirst[i % customerFirst.length]} ${customerLast[(i * 7) % customerLast.length]}`
    return {
      id: `kohde-${i + 7}`,
      name: `${customerName} koti`,
      customerName,
      address: `${streets[i % streets.length]} ${(i % 145) + 1}`,
      postalCode: postal.postalCode,
      municipality: postal.municipality,
      regionName: postal.area,
      requiredSkill,
      familiarWorkerIds: [`worker-${regularWorker}`, `worker-${backupWorker}`],
      regularWorkerId: `worker-${regularWorker}`,
      backupWorkerId: `worker-${backupWorker}`,
      area: 40 + (i * 13) % 80,
      duration: 2 + (i % 3),
      contractType,
      language,
      pets: i % 5 === 0 ? 'Yksi rauhallinen kissa' : i % 9 === 0 ? 'Lemmikkieläin, omistaja varoittaa allergiasta' : 'Ei lemmikkejä',
      petInfo: i % 5 === 0 ? 'Yksi rauhallinen kissa' : i % 9 === 0 ? 'Kissa; allergiarajoite' : 'Ei lemmikkejä',
      accessInfo: i % 4 === 0 ? 'Avain avainkodissa' : i % 4 === 1 ? 'Asukas avaa oven' : 'Numerokoodi toimitettu',
      instructions: i % 3 === 0 ? 'Keskity keittiön pintojen ja kylpyhuoneen siivoukseen.' : 'Pölytys, lattiat ja kylpyhuone.',
    }
  }),
]

export const replacementModels: ReplacementModel[] = [
  {
    id: 'perus',
    name: 'Perusmalli',
    description: 'Tiukka siirtoaikaraja ja ilman ylityötä.',
    maxTravelMinutes: 30,
    allowOvertime: false,
    overtimeExtraHours: 0,
    weights: { travel: 2.5, substituteRole: 2, familiarity: 2.5, language: 1.5, loadBalance: 1.5 },
    isDefault: true,
  },
  {
    id: 'ruuhka',
    name: 'Ruuhkamalli',
    description: 'Joustavampi siirtoraja ja enintään kaksi lisätuntia.',
    maxTravelMinutes: 60,
    allowOvertime: true,
    overtimeExtraHours: 2,
    weights: { travel: 1.5, substituteRole: 2.5, familiarity: 2, language: 1.5, loadBalance: 2.5 },
  },
]
