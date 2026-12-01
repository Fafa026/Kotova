import type { CleaningOrder } from '../domain/types'
import { getContractOccurrences } from '../domain/contracts'
import { rebaseSampleDate } from './demoDates'

const orderTemplates: CleaningOrder[] = [
  {
    id: 'order-1', number: 'TILAUS-1001', customerName: 'Aino Lehto', locationName: 'Aino Lehdon koti',
    address: 'Esimerkkitie 12 A 4', cleaningType: 'ikkunanpesu',
    description: 'Säännöllinen kotisiivous. Ikkunoiden sisäpuolen pyyhkiminen kuuluu sopimukseen.', tasks: ['Pölyjen pyyhintä', 'Kylpyhuone', 'Keittiön tasot', 'Ikkunoiden sisäpinnat'],
    area: 68, duration: 2.5, date: '2026-11-29', startTime: '08:00', recurrence: 'viikoittain',
    preferredWorkerId: 'liisa', preferenceStrength: 'toive', specialInstructions: 'Avain naapurin lokerikossa. Ei siivota parvekkeelta.',
    status: 'vahvistettu', linkedShiftId: 's1',
    orderType: 'sopimus', contractRecurrence: 'joka_viikko', weekday: 1,
    monthlyDay: 15, monthlyRule: 'paiva', contractStart: '2026-11-29',
    allowedWeekdays: [1,2,3,4,5], allowedStartTime: '07:30', allowedEndTime: '16:00',
    allowedText: 'ma–pe klo 07.30–16.00', accessInstructions: 'Avain naapurin lokerikossa.',
    exceptionDays: ['2026-12-24', '2026-12-25'], seriesId: 'series-aino',
  },
  {
    id: 'order-2', number: 'TILAUS-1002', customerName: 'Matti Niemi', locationName: 'Matti Niemen koti',
    address: 'Koivukatu 8 B 12', cleaningType: 'hygieniasiivous',
    description: 'Perusteellinen hygieniasiivous. WC ja kylpyhuone painopisteinä.', tasks: ['WC-tilat', 'Suihkutila', 'Lattioiden pyyhintä', 'Tason desinfiointi'],
    area: 54, duration: 2, date: '2026-11-29', startTime: '07:00', recurrence: 'kertaluonteinen',
    preferredWorkerId: 'jani', preferenceStrength: 'pakollinen', specialInstructions: 'Ei saa siivota ennen klo 07:00. Hälytysjärjestelmä pois päältä.',
    status: 'vahvistettu', linkedShiftId: null,
    orderType: 'sopimus', contractRecurrence: 'joka_toinen_viikko', weekday: 1,
    monthlyDay: 15, monthlyRule: 'paiva', contractStart: '2026-11-29',
    allowedWeekdays: [1,2,3,4,5], allowedStartTime: '07:00', allowedEndTime: '12:00',
    allowedText: 'ma–pe klo 07.00–12.00', accessInstructions: 'Hälytys pois päältä ennen siivousta.',
    exceptionDays: ['2026-12-08'], seriesId: 'series-matti',
  },
  {
    id: 'order-3', number: 'TILAUS-1003', customerName: 'Laura Mäkinen', locationName: 'Laura Mäkisen koti',
    address: 'Näytepolku 5 C 2', cleaningType: 'lattiahoito',
    description: 'Parkettien pölytys, mattojen imurointi ja lattioiden kosteapyyhintä.', tasks: ['Imurointi', 'Parkettien kosteapyyhintä', 'Matot', 'Olohuoneen tasot'],
    area: 92, duration: 3, date: '2026-11-29', startTime: '08:00', recurrence: 'kertaluonteinen',
    preferredWorkerId: 'jani', preferenceStrength: 'toive', specialInstructions: 'Pieni koira suljetaan makuuhuoneeseen.',
    status: 'uusi', linkedShiftId: null,
    orderType: 'kertatilaus',
  },
  {
    id: 'order-4', number: 'TILAUS-1004', customerName: 'Olli Virtanen', locationName: 'Olli Virtasen koti',
    address: 'Mallitie 21 As 7', cleaningType: 'perussiivous',
    description: 'Tavallinen kuukausisiivous koko asunnon yleisistä tiloista.', tasks: ['Imurointi', 'Lattioiden pyyhintä', 'Pölyjen pyyhintä', 'Keittiön tasot'],
    area: 76, duration: 2.5, date: '2026-11-29', startTime: '11:00', recurrence: 'kuukausittain',
    preferredWorkerId: 'sami', preferenceStrength: 'toive', specialInstructions: 'Marsujen häkkejä ei siirretä.',
    status: 'vuoroitettu', linkedShiftId: 's4',
    orderType: 'sopimus', contractRecurrence: 'kuukausittain', weekday: 1,
    monthlyDay: 15, monthlyRule: 'paiva', contractStart: '2026-11-29',
    allowedWeekdays: [1,2,3,4,5], allowedStartTime: '08:00', allowedEndTime: '17:00',
    allowedText: 'arkisin klo 08.00–17.00', accessInstructions: 'Marsujen häkkejä ei siirretä.',
    exceptionDays: [], seriesId: 'series-olli',
  },
  {
    id: 'order-5', number: 'TILAUS-1005', customerName: 'Sanna Rautiainen', locationName: 'Sanna Rautiainen koti',
    address: 'Rantakatu 14 A 8', cleaningType: 'hygieniasiivous',
    description: 'Hygieniasiivous suihkuun, WC-tilaan ja keittiön laveisiin pinnoihin.', tasks: ['WC-tilat', 'Suihkukaappi', 'Keittiön allas', 'Keittiön tasot'],
    area: 61, duration: 2, date: '2026-11-30', startTime: '13:00', recurrence: 'viikoittain',
    preferredWorkerId: 'venla', preferenceStrength: 'toive', specialInstructions: 'Avain ovikellolla 5.',
    status: 'vahvistettu', linkedShiftId: null,
    orderType: 'sopimus', contractRecurrence: 'joka_viikko', weekday: 2,
    contractStart: '2026-11-30', allowedWeekdays: [2,3,4,5], allowedStartTime: '10:00', allowedEndTime: '18:00',
    allowedText: 'ti–pe klo 10.00–18.00', accessInstructions: 'Avain ovikellolla 5.', exceptionDays: ['2026-12-23'], seriesId: 'series-sanna',
  },
  {
    id: 'order-6', number: 'TILAUS-1006', customerName: 'Henna Salonen', locationName: 'Henna Salosen koti',
    address: 'Satamakatu 3 C 15', cleaningType: 'rakennussiivous',
    description: 'Kokonaisvaltainen siivous remontin jälkeen. Pöly ja rakennusjauheet tärkeimmät kohteet.', tasks: ['Karkea pölynpoisto', 'Lattiat', 'Pehmeät pinnat', 'Keittiön koot'],
    area: 83, duration: 4, date: '2026-12-01', startTime: '09:00', recurrence: 'kertaluonteinen',
    preferredWorkerId: 'emma', preferenceStrength: 'toive', specialInstructions: 'Käytä suojajalkineita. Ei siirrä kalusteita.',
    status: 'uusi', linkedShiftId: null,
    orderType: 'sopimus', contractRecurrence: 'kuukausittain', monthlyRule: 'ensimmainen_maanantai',
    contractStart: '2026-12-01', allowedWeekdays: [1,2,3,4,5], allowedStartTime: '08:00', allowedEndTime: '16:00',
    allowedText: 'arkisin klo 08.00–16.00', accessInstructions: 'Käytä suojajalkineita.', exceptionDays: [], seriesId: 'series-henna',
  },
  {
    id: 'order-7', number: 'TILAUS-1007', customerName: 'Irma Järvi', locationName: 'Aino Lehdon koti',
    address: 'Esimerkkitie 12 A 4', cleaningType: 'hygieniasiivous',
    description: 'Viikoittainen kylpyhuoneen ja keittiön hygieniasiivous.', tasks: ['WC-tilat', 'Suihkukaappi', 'Keittiön tasot', 'Lattioiden pyyhintä'],
    area: 68, duration: 2.5, date: '2026-12-02', startTime: '17:00', recurrence: 'viikoittain',
    preferredWorkerId: 'aisha', preferenceStrength: 'toive', specialInstructions: 'Ei saa siivota ennen klo 17:00.',
    status: 'uusi', linkedShiftId: null,
    orderType: 'sopimus', contractRecurrence: 'joka_viikko', weekday: 3,
    contractStart: '2026-12-02', allowedWeekdays: [1,2,3,4,5], allowedStartTime: '17:00', allowedEndTime: '20:00',
    allowedText: 'arkisin klo 17.00–20.00', accessInstructions: 'Avain ovikelloa vastapäätä.', exceptionDays: [], seriesId: 'series-irma',
  },
  {
    id: 'order-8', number: 'TILAUS-1008', customerName: 'Paula Tuominen', locationName: 'Laura Mäkisen koti',
    address: 'Näytepolku 5 C 2', cleaningType: 'ikkunanpesu',
    description: 'Ikkunoiden sisä- ja lasipintojen pesu kotona.', tasks: ['Ikkunat', 'Peilit', 'Lasiset ovet', 'Lattioiden pyyhintä'],
    area: 92, duration: 3, date: '2026-12-03', startTime: '07:30', recurrence: 'kuukausittain',
    preferredWorkerId: 'oona', preferenceStrength: 'toive', specialInstructions: 'Avain noudetaan oven vierestä.',
    status: 'vahvistettu', linkedShiftId: null,
  },
  {
    id: 'order-9', number: 'TILAUS-1009', customerName: 'Tuula Saarinen', locationName: 'Olli Virtasen koti',
    address: 'Mallitie 21 As 7', cleaningType: 'lattiahoito',
    description: 'Asunnon lattioiden perusteellinen imurointi ja kosteapyyhintä.', tasks: ['Imurointi', 'Lattioiden pyyhintä', 'Matot', 'Olohuone'],
    area: 76, duration: 12, date: '2026-12-04', startTime: '07:30', recurrence: 'viikoittain',
    preferredWorkerId: null, preferenceStrength: 'toive', specialInstructions: 'Marsujen häkkejä ei siirretä.',
    status: 'vahvistettu', linkedShiftId: null,
  },
  {
    id: 'order-10', number: 'TILAUS-1010', customerName: 'Eino Koski', locationName: 'Eino Kosken koti',
    address: 'Hietakatu 6 B 2', cleaningType: 'perussiivous',
    description: 'Kertasiivous ennen vierailua. Ei huonekalujen siirtämistä.', tasks: ['Imurointi', 'Keittiön tasot', 'Kylpyhuone', 'Pölyjen pyyhintä'],
    area: 48, duration: 2, date: '2026-12-05', startTime: '12:00', recurrence: 'kertaluonteinen',
    preferredWorkerId: 'liisa', preferenceStrength: 'toive', specialInstructions: 'Ei siirretä painavia huonekaluja.',
    status: 'peruttu', linkedShiftId: null,
  },
]

export function createSeedOrders(referenceDate: Date): CleaningOrder[] {
  const orders = orderTemplates.map(order => ({
    ...order,
    date: rebaseSampleDate(order.date, referenceDate),
    contractStart: order.contractStart
      ? rebaseSampleDate(order.contractStart, referenceDate)
      : undefined,
    contractEnd: order.contractEnd
      ? rebaseSampleDate(order.contractEnd, referenceDate)
      : undefined,
    exceptionDays: order.exceptionDays?.map(date => rebaseSampleDate(date, referenceDate)),
  }))
  return orders.map(order => {
    if (order.orderType !== 'sopimus') return order
    const startDate = order.contractStart ?? order.date
    const horizon = new Date(`${startDate}T12:00:00`)
    horizon.setDate(horizon.getDate() + 84)
    const horizonEnd = `${horizon.getFullYear()}-${String(horizon.getMonth() + 1).padStart(2, '0')}-${String(horizon.getDate()).padStart(2, '0')}`
    const occurrences = getContractOccurrences({
      startDate,
      endDate: order.contractEnd,
      recurrence: order.contractRecurrence ?? 'joka_viikko',
      weekday: order.weekday,
      monthlyDay: order.monthlyDay,
      monthlyRule: order.monthlyRule,
    }, horizonEnd)
    return {
      ...order,
      exceptionDays: occurrences[1] ? [occurrences[1]] : occurrences[0] ? [occurrences[0]] : [],
    }
  })
}

export const seedOrders = createSeedOrders(new Date())
