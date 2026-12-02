import { describe, expect, it } from 'vitest'
import { areas, locations, replacementModels, workers } from '../data/seed'

describe('sijaishakujen pohjadata', () => {
  it('sisältää 100 työntekijää, 2000 kohdetta ja ristiriidattoman aluejaon', () => {
    expect(workers).toHaveLength(100)
    expect(locations).toHaveLength(2000)
    expect(new Set(locations.map(location => location.id)).size).toBe(2000)
    expect(areas.every(area => area.postalCode && area.area && area.municipality)).toBe(true)
  })

  it('valmistella kaksi asetustallennettavaa mallia', () => {
    expect(replacementModels.map(model => model.name)).toEqual(['Perusmalli', 'Ruuhkamalli'])
    expect(replacementModels[0].maxTravelMinutes).toBe(30)
    expect(replacementModels[1].allowOvertime).toBe(true)
  })

  it('pohjadatan nimissä ei ole numeroituja mallinimiä', () => {
    expect(workers.some(worker => / \d+$/.test(worker.name))).toBe(false)
    expect(locations.some(location => /(?:Katu|tie|polku) \d+$/.test(location.address))).toBe(true)
  })
})
