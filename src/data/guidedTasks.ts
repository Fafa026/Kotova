import type { AppPage } from '../domain/routes'

export const GUIDED_TASK_IDS = {
  absence: 'report-absence',
  findSubstitute: 'find-substitute',
  assignFiveWorkers: 'assign-five-shifts',
  compareModels: 'compare-models',
  searchData: 'search-data',
} as const

export interface GuidedTask {
  id: string
  number: number
  title: string
  steps: string[]
  destination: AppPage
  actionLabel: string
  targetCount?: number
  note?: string
}

export const guidedTasks: GuidedTask[] = [
  {
    id: GUIDED_TASK_IDS.absence,
    number: 1,
    title: 'Ilmoita sairastuminen',
    steps: [
      'Paina yläpalkin Ilmoita poissaolo -painiketta.',
      'Valitse työntekijä ja poissaolon päivät, ja tallenna poissaolo.',
      'Katso työvuorolistasta, mitkä hänen käyntinsä vapautuivat.',
    ],
    destination: 'schedule',
    actionLabel: 'Avaa työvuorolista',
  },
  {
    id: GUIDED_TASK_IDS.findSubstitute,
    number: 2,
    title: 'Etsi sijainen avoimelle vuorolle',
    steps: [
      'Avaa työvuorolista ja paina avoimen käynnin Etsi sijainen -painiketta.',
      'Valitse pistejärjestyksessä ensimmäinen kelvollinen sijainen klikkaamalla tai raahaamalla.',
    ],
    destination: 'schedule',
    actionLabel: 'Avaa työvuorolista',
  },
  {
    id: GUIDED_TASK_IDS.assignFiveWorkers,
    number: 3,
    title: 'Anna vuoroja viidelle työntekijälle',
    steps: [
      'Valitse avoin käynti ja anna se kelvolliselle sijaiselle klikkaamalla Valitse tai raahaamalla.',
      'Toista viidelle eri työntekijälle. Laskuri näyttää eri työntekijöiden määrän.',
    ],
    destination: 'schedule',
    actionLabel: 'Avaa työvuorolista',
    targetCount: 5,
  },
  {
    id: GUIDED_TASK_IDS.compareModels,
    number: 4,
    title: 'Vertaa kahta asetusmallia',
    steps: [
      'Avaa Asetukset ja vaihda asetusmallia tai muuta pisteytyksen liukusäädintä.',
      'Vertaile reaaliaikaisen esikatselun ehdokasjärjestystä ja piste-erittelyä.',
    ],
    destination: 'settings',
    actionLabel: 'Avaa asetukset',
    note: 'Kelvolliset sijaiset järjestetään pisteiden mukaan. Tarkista kokonaispisteet ja viiden tekijän erittely.',
  },
  {
    id: GUIDED_TASK_IDS.searchData,
    number: 5,
    title: 'Hae dataa',
    steps: [
      'Kirjoita yläpalkin hakuun työntekijän, asiakkaan tai kohteen tietoja.',
      'Tehtävä täyttyy, kun haku näyttää vähintään yhden tuloksen.',
    ],
    destination: 'orders',
    actionLabel: 'Avaa kohdelista',
  },
]
