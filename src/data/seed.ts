import type { AreaDefinition, Location, ReplacementModel, Worker } from '../domain/types'

const workerTemplates: Worker[] = [
  { id: 'liisa', name: 'Liisa Koskinen', skills: ['perussiivous', 'ikkunanpesu', 'lattiahoito'], sick: false },
  { id: 'mikko', name: 'Mikko Laine', skills: ['perussiivous', 'lattiahoito', 'rakennussiivous'], sick: true },
  { id: 'aisha', name: 'Aisha Nurmi', skills: ['perussiivous', 'hygieniasiivous', 'ikkunanpesu'], sick: false },
  { id: 'jani', name: 'Jani Virtanen', skills: ['perussiivous', 'lattiahoito', 'ikkunanpesu'], sick: true },
  { id: 'emma', name: 'Emma Lehtinen', skills: ['perussiivous', 'rakennussiivous', 'hygieniasiivous'], sick: false },
  { id: 'oona', name: 'Oona Mäki', skills: ['perussiivous', 'ikkunanpesu', 'hygieniasiivous'], sick: false },
  { id: 'sami', name: 'Sami Rautiainen', skills: ['perussiivous', 'lattiahoito'], sick: false },
  { id: 'venla', name: 'Venla Hämäläinen', skills: ['perussiivous', 'hygieniasiivous', 'ikkunanpesu'], sick: false },
]

const givenNames = [
  'Aada', 'Aapo', 'Aarne', 'Aino', 'Akseli', 'Aleksi', 'Alisa', 'Amanda', 'Anni', 'Arttu',
  'Asta', 'Eemil', 'Eero', 'Eetu', 'Eeva', 'Ella', 'Elli', 'Emilia', 'Emil', 'Enni',
  'Hanna', 'Helmi', 'Hilla', 'Iida', 'Iiris', 'Ilari', 'Ilona', 'Inka', 'Jere', 'Joona',
  'Joonas', 'Julius', 'Kaisa', 'Kalle', 'Kasper', 'Lauri', 'Leevi', 'Lotta', 'Lumi', 'Maija',
  'Matias', 'Meri', 'Mikko', 'Mila', 'Mira', 'Nella', 'Noora', 'Oskari', 'Onni', 'Paavo',
  'Pinja', 'Rasmus', 'Riina', 'Ronja', 'Saara', 'Salla', 'Sanni', 'Selma', 'Siiri', 'Sofia',
  'Toivo', 'Tuuli', 'Veera', 'Venla', 'Vilho', 'Vilma', 'Aisha', 'Amir', 'Daniel', 'Elias',
  'Farah', 'Idris', 'Leila', 'Luka', 'Mariam', 'Niko', 'Omar', 'Sara', 'Samir', 'Yasmin',
]
const surnameRoots = [
  'Aalto', 'Aho', 'Ahtola', 'Aikio', 'Alatalo', 'Anttila', 'Haapala', 'Hakala', 'Halla',
  'Hietala', 'Hirvonen', 'Honka', 'Hovi', 'Hämälä', 'Jokela', 'Järvinen', 'Kallio',
  'Kangas', 'Karhu', 'Keskinen', 'Kivi', 'Koivu', 'Korhonen', 'Korpi', 'Koski', 'Kuusela',
  'Laakso', 'Lahti', 'Laine', 'Lampi', 'Lehto', 'Lehtinen', 'Leppänen', 'Lindholm',
  'Manninen', 'Mattila', 'Mikkola', 'Mäkelä', 'Niemi', 'Nieminen', 'Nurmi', 'Ojala',
  'Palo', 'Peltonen', 'Ranta', 'Rantala', 'Saari', 'Salmi', 'Salo', 'Seppälä',
]
const surnameEndings = [
  'aho', 'harju', 'joki', 'järvi', 'kallio', 'kangas', 'karhu', 'keto', 'kivi', 'koivu',
  'koski', 'korpi', 'kuusi', 'lahti', 'lampi', 'lehto', 'linna', 'luoto', 'metsä', 'mäki',
  'niemi', 'niitty', 'nummi', 'oja', 'paasi', 'palo', 'pelto', 'puro', 'ranta', 'rinne',
  'saari', 'salo', 'salmi', 'suo', 'taival', 'talo', 'tuomi', 'vaara', 'vainio', 'virta',
  'vuori', 'ylitalo',
]

function fictionalName(index: number) {
  const first = givenNames[index % givenNames.length]
  const last = `${surnameRoots[index % surnameRoots.length]}${surnameEndings[Math.floor(index / surnameRoots.length) % surnameEndings.length]}`
  return `${first} ${last}`
}

function workDaysFor(index: number) {
  const days = [1, 2, 3, 4, 5, 6, 7]
  const firstDayOff = index % days.length
  let secondDayOff = (index * 3 + 2) % days.length
  if (secondDayOff === firstDayOff) secondDayOff = (secondDayOff + 1) % days.length
  return days.filter((_, dayIndex) => dayIndex !== firstDayOff && dayIndex !== secondDayOff)
}

const workWindows = [
  { start: '08:00', end: '16:00' },
  { start: '09:00', end: '17:00' },
  { start: '10:00', end: '18:00' },
]

export const areas: AreaDefinition[] = [
  { postalCode: '00940', postalCodes: ['00940', '00950', '00980'], area: 'Helsinki Itä', municipality: 'Helsinki' },
  { postalCode: '00240', postalCodes: ['00240', '00250', '00320'], area: 'Helsinki Keski', municipality: 'Helsinki' },
  { postalCode: '02600', postalCodes: ['02600', '02620', '02650'], area: 'Espoo Itä', municipality: 'Espoo' },
  { postalCode: '02710', postalCodes: ['02710', '02720', '02730'], area: 'Espoo Keski', municipality: 'Espoo' },
  { postalCode: '02700', postalCodes: ['02700', '02701'], area: 'Kauniainen', municipality: 'Kauniainen' },
  { postalCode: '01300', postalCodes: ['01300', '01350', '01360'], area: 'Vantaa Itä', municipality: 'Vantaa' },
  { postalCode: '01600', postalCodes: ['01600', '01610', '01620'], area: 'Vantaa Länsi', municipality: 'Vantaa' },
  { postalCode: '04310', postalCodes: ['04310', '04320', '04360'], area: 'Tuusula', municipality: 'Tuusula' },
  { postalCode: '04200', postalCodes: ['04200', '04250', '04260'], area: 'Kerava', municipality: 'Kerava' },
  { postalCode: '01900', postalCodes: ['01900', '01860', '01920'], area: 'Nurmijärvi', municipality: 'Nurmijärvi' },
]

export function createSeedWorkers(): Worker[] {
  const extras: Worker[] = []
  const allAreas = [...new Set(areas.map(item => item.area))]
  for (let i = 0; i < 32; i++) {
    const role = i < 12 ? 'kiertava_sijainen' : 'vakiosiivooja'
    const area = areas[(i + 3) % areas.length]
    const postalCode = area.postalCodes?.[i % (area.postalCodes?.length ?? 1)] ?? area.postalCode
    const name = fictionalName(i + workerTemplates.length)
    extras.push({
      id: `worker-${i + 9}`,
      name,
      skills: i % 3 === 0 ? ['perussiivous', 'ikkunanpesu'] : i % 3 === 1 ? ['perussiivous', 'lattiahoito'] : ['perussiivous', 'hygieniasiivous'],
      sick: i === 27,
      role,
      postalCode,
      homeArea: area.area,
      nearbyAreas: role === 'kiertava_sijainen' ? allAreas : [area.area],
      languages: i % 5 === 0 ? ['fi', 'sv'] : i % 7 === 0 ? ['fi', 'en'] : ['fi'],
      workDays: role === 'kiertava_sijainen' ? [1, 2, 3, 4, 5] : workDaysFor(i + workerTemplates.length),
      reserveWeekday: role === 'kiertava_sijainen' ? (i % 4) + 1 : undefined,
      workWindow: workWindows[i % workWindows.length],
      weeklyTarget: 30,
      allergies: i % 11 === 0 ? ['Kissojen allergia'] : [],
    })
  }
  return [...workerTemplates.map((worker, index) => ({
    ...worker,
    name: fictionalName(index),
    role: 'vakiosiivooja' as const,
    postalCode: areas[index % areas.length].postalCode,
    homeArea: areas[index % areas.length].area,
    nearbyAreas: [areas[index % areas.length].area],
    languages: ['fi', 'en'] as ('fi' | 'en')[],
    workDays: [1, 2, 3, 4, 5],
    workWindow: workWindows[index % workWindows.length],
    weeklyTarget: 30,
    allergies: [],
  })), ...extras]
}

export const workers = createSeedWorkers()

const baseLocations: Location[] = [
  { id: 'aino', name: `${fictionalName(100)} koti`, customerName: fictionalName(100), address: 'Kontulantie 12 A 4', postalCode: '00940', municipality: 'Helsinki', regionName: 'Helsinki Itä', requiredSkill: 'ikkunanpesu', familiarWorkerIds: ['liisa', 'oona'], petInfo: 'Kissa, joka viihtyy omassa huoneessaan siivouksen ajan.', language: 'fi', accessInfo: 'Avain avainsäilössä ulko-oven vieressä.', instructions: 'Imuroi matot ja lattiat. Pyyhi keittiön tasot ja ikkunalaudat. Pese ikkunat sisältä; ulkopuoli vain parvekkeelta käsin.' },
  { id: 'matti', name: `${fictionalName(101)} koti`, customerName: fictionalName(101), address: 'Pasilanraitio 8 B 12', postalCode: '00240', municipality: 'Helsinki', regionName: 'Helsinki Keski', requiredSkill: 'hygieniasiivous', familiarWorkerIds: ['aisha', 'venla'], petInfo: 'Ei lemmikkejä.', language: 'fi', accessInfo: 'Ovikoodi annetaan työntekijälle erikseen.', instructions: 'Pese kylpyhuoneen allas, hana ja suihkuseinä. Puhdista wc-istuin ja pyyhi peili. Käytä kylpyhuoneen siivouskaapissa olevia aineita.' },
  { id: 'laura', name: `${fictionalName(102)} koti`, customerName: fictionalName(102), address: 'Leppävaarankatu 5 C 2', postalCode: '02600', municipality: 'Espoo', regionName: 'Espoo Itä', requiredSkill: 'lattiahoito', familiarWorkerIds: ['mikko', 'jani'], petInfo: 'Koira on siivouksen ajan eteisen portin takana.', language: 'sv', accessInfo: 'Asukas avaa oven sovittuna aikana.', instructions: 'Imuroi olohuoneen ja makuuhuoneiden lattiat. Pyyhi pölyt vapailta pinnoilta. Älä siirrä olohuoneen kirjahyllyä.' },
  { id: 'olli', name: `${fictionalName(103)} koti`, customerName: fictionalName(103), address: 'Tikkurilantie 41 As 7', postalCode: '01300', municipality: 'Vantaa', regionName: 'Vantaa Itä', requiredSkill: 'perussiivous', familiarWorkerIds: ['emma', 'sami'], petInfo: 'Marsut ovat häkissä olohuoneessa.', language: 'fi', accessInfo: 'Avain noudetaan toimistolta ennen käyntiä.', instructions: 'Pyyhi keittiön tasot ja ruokapöytä. Imuroi lattiat ja pese eteisen kuramaton alusta. Jätä keittiön pöydällä olevat paperit paikoilleen.' },
  { id: 'sanna', name: `${fictionalName(104)} koti`, customerName: fictionalName(104), address: 'Rajatorpantie 14 A 8', postalCode: '01600', municipality: 'Vantaa', regionName: 'Vantaa Länsi', requiredSkill: 'hygieniasiivous', familiarWorkerIds: ['venla', 'aisha'], petInfo: 'Ei lemmikkejä.', language: 'fi', accessInfo: 'Ovikoodi annetaan työntekijälle erikseen.', instructions: 'Pese wc-istuin ja käsienpesuallas. Pyyhi kylpyhuoneen lattia ja peili. Ota käytetyt siivousliinat mukaan.' },
  { id: 'henna', name: `${fictionalName(105)} koti`, customerName: fictionalName(105), address: 'Keskikatu 3 C 15', postalCode: '04200', municipality: 'Kerava', regionName: 'Kerava', requiredSkill: 'rakennussiivous', familiarWorkerIds: ['mikko', 'emma'], petInfo: 'Ei lemmikkejä.', language: 'fi', accessInfo: 'Avain noudetaan toimistolta ennen käyntiä.', instructions: 'Poista remonttipöly tasoilta ja listojen päältä. Imuroi lattiat huolellisesti. Älä käytä hankaavaa sientä uusille pinnoille.' },
]

const streetsByArea: Record<string, string[]> = {
  'Helsinki Itä': ['Kontulantie', 'Mellunmäentie', 'Myllykivenkuja', 'Puotinharju', 'Pornaistenmetsä', 'Kivikonlaita'],
  'Helsinki Keski': ['Pasilanraitio', 'Vauhtitie', 'Vähäntuvantie', 'Hämeentie', 'Ratapihantie', 'Läntinen Pitkäkatu'],
  'Espoo Itä': ['Leppävaarankatu', 'Vallikatu', 'Jupperintie', 'Karakalliontie', 'Mankkaantie', 'Sepänkatu'],
  'Espoo Keski': ['Piispansilta', 'Kauklahdentie', 'Suomenlahdentie', 'Koivuviita', 'Lintulahdentie', 'Meriturva'],
  'Kauniainen': ['Kauniaistentie', 'Torpinkuja', 'Kasarmikatu', 'Kauppiaankatu', 'Graniittitie', 'Vuorimäentie'],
  'Vantaa Itä': ['Tikkurilantie', 'Valkoisenlähteentie', 'Koivukylänväylä', 'Simonsilta', 'Kirkkotie', 'Pähkinärinteentie'],
  'Vantaa Länsi': ['Rajatorpantie', 'Martinlaaksontie', 'Vantaanlaaksontie', 'Hämeenkyläntie', 'Veräjäpellonkatu', 'Kuusikkotie'],
  'Tuusula': ['Tuusulantie', 'Jokelanraitti', 'Hyryläntie', 'Rykimäniementie', 'Kankaantie', 'Heinäkuja'],
  'Kerava': ['Kauppakartanonkuja', 'Keskikatu', 'Sommarontie', 'Kytömaantie', 'Papintie', 'Valkjärventie'],
  'Nurmijärvi': ['Rajatie', 'Klaukkalantie', 'Perttulantie', 'Lukkarinkaari', 'Taivalkuja', 'Nummela'],
}
const cleaningInstructions = [
  'Imuroi lattiat ja matot. Pyyhi pölyt vapailta pinnoilta ja pese keittiön tasot.',
  'Pese kylpyhuoneen allas, hana ja suihkuseinä. Pyyhi peili ja lattia.',
  'Pyyhi keittiön tasot ja ruokapöytä. Puhdista liesi ja altaan ympäristö.',
  'Imuroi sohvan alta, jos sinne pääsee helposti. Pyyhi olohuoneen pölyt.',
  'Pese wc-istuin ja käsienpesuallas. Tyhjennä kylpyhuoneen roskakori.',
  'Imuroi eteinen ja makuuhuoneet. Pyyhi näkyvät sormenjäljet ovista.',
  'Pyyhi ikkunalaudat ja peilit. Älä siirrä hyllyille tai pöydille jääneitä tavaroita.',
  'Imuroi lattiat ja pyyhi keittiön kaappien ovet näkyviltä tahroilta.',
  'Pyyhi pölyt makuuhuoneista ja imuroi sängyn reunat. Jätä vuodevaatteet paikoilleen.',
  'Pese lattia kostealla mopilla. Käytä siivouskaapissa olevia pesuaineita.',
]
export const locations: Location[] = [
  ...baseLocations.map((location, index) => ({
    ...location,
    contractTerm: index % 4 === 0 ? 'vuoden_maaraaikainen' as const : 'toistaiseksi' as const,
  })),
  ...Array.from({ length: 24 }, (_, i) => {
    const areaIndex = (i * 7 + 4) % areas.length
    const postal = areas[areaIndex]
    const postalCode = postal.postalCodes?.[(i * 5) % (postal.postalCodes?.length ?? 1)] ?? postal.postalCode
    const requiredSkill: Location['requiredSkill'] = i % 4 === 0 ? 'ikkunanpesu' : i % 5 === 0 ? 'lattiahoito' : i % 7 === 0 ? 'hygieniasiivous' : 'perussiivous'
    const contractType: NonNullable<Location['contractType']> = i % 10 === 0 ? 'kertatyö' : i % 3 === 0 ? 'joka_toinen_viikko' : i % 7 === 0 ? 'kuukausittain' : 'viikoittain'
    const language: NonNullable<Location['language']> = i % 8 === 0 ? 'sv' : i % 11 === 0 ? 'en' : 'fi'
    const regularWorker = workers[i % workers.length]
    const familiarWorker = workers[(i * 3 + 17) % workers.length]
    const customerName = fictionalName(i + 106)
    const streets = streetsByArea[postal.area]
    const street = streets[(i * 5 + areaIndex) % streets.length]
    const petInfo = i % 5 === 0 ? 'Kissa, joka viihtyy omassa huoneessaan siivouksen ajan.' : i % 9 === 0 ? 'Koira on siivouksen ajan eteisen portin takana.' : 'Ei lemmikkejä.'
    const accessInfo = i % 4 === 0 ? 'Avain noudetaan toimistolta ennen käyntiä.' : i % 4 === 1 ? 'Asukas avaa oven sovittuna aikana.' : i % 4 === 2 ? 'Ovikoodi annetaan työntekijälle erikseen.' : 'Avain on nimetyssä avainsäilössä.'
    const instructions = cleaningInstructions[i % cleaningInstructions.length]
    return {
      id: `kohde-${i + 7}`,
      name: `${customerName} koti`,
      customerName,
      address: `${street} ${(i % 240) + 1}${i % 7 === 0 ? ' A' : i % 7 === 1 ? ' B' : ''}`,
      postalCode,
      municipality: postal.municipality,
      regionName: postal.area,
      requiredSkill,
      familiarWorkerIds: [regularWorker.id, familiarWorker.id],
      regularWorkerId: regularWorker.id,
      duration: 2 + (i % 3),
      contractType,
      contractTerm: i % 4 === 0 ? 'vuoden_maaraaikainen' as const : 'toistaiseksi' as const,
      language,
      petInfo,
      accessInfo,
      instructions,
    }
  }),
]

export const replacementModels: ReplacementModel[] = [
  {
    id: 'perus',
    name: 'Perusmalli',
    description: 'Lyhyempi siirtymäraja ja tasapainoinen pisteytys.',
    maxTravelMinutes: 30,
    weights: { travel: 3, familiarity: 3, loadBalance: 4 },
  },
  {
    id: 'ruuhka',
    name: 'Ruuhkamalli',
    description: 'Sallii pidemmän siirtymän, kun sijaisia on vähän.',
    maxTravelMinutes: 60,
    weights: { travel: 2, familiarity: 2, loadBalance: 6 },
  },
]
