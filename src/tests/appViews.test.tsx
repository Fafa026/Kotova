import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { locations, workers } from '../data/seed'
import { clearGuidedTaskEvents } from '../data/guidedTaskProgress'

describe('sovelluksen päänäkymät', () => {
  beforeEach(() => {
    clearGuidedTaskEvents()
    localStorage.clear()
    window.location.hash = '#/'
  })

  afterEach(() => {
    cleanup()
    clearGuidedTaskEvents()
    localStorage.clear()
    window.location.hash = ''
  })

  it('avaa sovelluksen näkymät navigaatiosta', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(await screen.findByRole('heading', { level: 1, name: 'Avoimet siivouskäynnit' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Työntekijät' }))
    expect(await screen.findByRole('heading', { name: /Työntekijät/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Kohteet' }))
    expect(await screen.findByRole('heading', { name: /Kohteet/ })).toBeInTheDocument()
    const customerTable = screen.getByRole('table')
    expect(within(customerTable).getAllByRole('cell', { name: 'Joka toinen viikko' }).length).toBeGreaterThan(0)
    expect(within(customerTable).getAllByRole('cell', { name: 'Suomi' }).length).toBeGreaterThan(0)
    expect(within(customerTable).queryByText('joka_toinen_viikko')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Alueet' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Asetukset' }))
    expect(await screen.findByRole('heading', { name: 'Asetusmallit' })).toBeInTheDocument()
  })

  it('avaa aloitussivun ilman hashia, laskee tilastot datasta ja näyttää viisi tehtävää', async () => {
    window.location.hash = ''
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Kotova – työvuorosuunnittelun demo' })).toBeInTheDocument()
    expect(window.location.hash).toBe('#/aloitus')
    expect(screen.getByText('40')).toBeInTheDocument()
    expect(screen.getByText('30')).toBeInTheDocument()
    expect(screen.getByText('Avoimia käyntejä')).toBeInTheDocument()
    expect(screen.getByText('Demoympäristö, kaikki tiedot ovat keksittyjä. Kirjautumista ei tarvita.')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Tehtävien edistyminen' })).toHaveAttribute('aria-valuenow', '0')
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Avaa asetukset' }))
    expect(await screen.findByRole('heading', { name: 'Asetusmallit' })).toBeInTheDocument()
    expect(window.location.hash).toBe('#/settings')
  })

  it('toimii, vaikka localStorage ei ole käytettävissä', async () => {
    window.location.hash = ''
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage disabled')
    })
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage disabled')
    })
    const removeItem = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('Storage disabled')
    })

    try {
      render(<App />)
      expect(await screen.findByRole('heading', { name: 'Kotova – työvuorosuunnittelun demo' })).toBeInTheDocument()
      await userEvent.setup().click(screen.getByRole('button', { name: 'Ilmoita poissaolo' }))
      await userEvent.setup().selectOptions(screen.getByLabelText('Työntekijä'), workers[0].id)
      await userEvent.setup().click(screen.getByRole('button', { name: 'Merkitse poissaolevaksi' }))
      await userEvent.setup().click(screen.getByRole('button', { name: 'Aloitus' }))
      expect(screen.getByText('1 / 5 tehty')).toBeInTheDocument()
    } finally {
      getItem.mockRestore()
      setItem.mockRestore()
      removeItem.mockRestore()
    }
  })

  it('kirjaa onnistuneen poissaolon, ilmoittaa tehtävästä ja nollaa etenemisen', async () => {
    window.location.hash = ''
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Ilmoita poissaolo' }))
    await user.selectOptions(screen.getByLabelText('Työntekijä'), workers[0].id)
    await user.click(screen.getByRole('button', { name: 'Merkitse poissaolevaksi' }))
    expect(screen.getByText('1 / 5 tehty')).toBeInTheDocument()
    expect(localStorage.getItem('kotova-guided-task-events')).toContain('absence-recorded')
    expect(screen.getByRole('status')).toHaveTextContent('Tehtävä 1 suoritettu.')
    expect(screen.getByRole('link', { name: 'Takaisin aloitukseen' })).toHaveAttribute('href', '#/aloitus')
    await user.click(screen.getByRole('button', { name: 'Nollaa tehtävät' }))
    expect(screen.getByText('0 / 5 tehty')).toBeInTheDocument()
    expect(localStorage.getItem('kotova-guided-task-events')).toBeNull()
  })

  it('ei kirjaa estetyn vuoron osoitusta tehtäväksi', async () => {
    const user = userEvent.setup()
    render(<App />)
    const workerRow = screen.getAllByRole('row')[1] as HTMLTableRowElement
    const workerName = workerRow.cells[0].querySelector('div')?.textContent
    expect(workerName).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Ilmoita poissaolo' }))
    const workerOption = screen.getByRole('option', { name: workerName! }) as HTMLOptionElement
    await user.selectOptions(screen.getByLabelText('Työntekijä'), workerOption.value)
    await user.click(screen.getByRole('button', { name: 'Merkitse poissaolevaksi' }))
    await user.click(screen.getAllByRole('button', { name: 'Etsi sijainen' })[0])
    const absentWorkerRow = screen.getAllByRole('row').find(row =>
      (row as HTMLTableRowElement).cells[0]?.querySelector('div')?.textContent === workerName,
    ) as HTMLTableRowElement | undefined
    expect(absentWorkerRow).toBeDefined()
    const firstDayCell = absentWorkerRow!.querySelector('td:nth-child(2)')
    expect(firstDayCell).not.toBeNull()
    fireEvent.drop(firstDayCell!, { dataTransfer: { getData: () => 'not-a-shift' } })
    expect(screen.getByText('Työntekijä on poissa')).toBeInTheDocument()
    const savedEvents = JSON.parse(localStorage.getItem('kotova-guided-task-events') ?? '[]')
    expect(savedEvents).toContainEqual({ type: 'absence-recorded' })
    expect(savedEvents.some((event: { type: string }) => event.type === 'open-shift-assigned')).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Aloitus' }))
    const substituteCard = screen.getByRole('heading', { name: 'Etsi sijainen avoimelle vuorolle' }).closest('article')
    const fiveWorkerCard = screen.getByRole('heading', { name: 'Anna vuoroja viidelle työntekijälle' }).closest('article')
    expect(within(substituteCard!).getByText('Ei tehty')).toBeInTheDocument()
    expect(within(fiveWorkerCard!).getByText('0 / 5 eri työntekijää')).toBeInTheDocument()
  })

  it('täyttää hakutehtävän vain tuloksia tuottavasta yläpalkin hausta', async () => {
    render(<App />)
    const search = screen.getByPlaceholderText('Hae työntekijää, asiakasta, osoitetta tai postinumeroa')
    fireEvent.change(search, { target: { value: 'ei-tuloksia-xyz-991' } })
    expect(localStorage.getItem('kotova-guided-task-events')).toBeNull()
    fireEvent.change(search, { target: { value: workers[0].name } })
    expect(localStorage.getItem('kotova-guided-task-events')).toContain('search-results-found')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Aloitus' }))
    const searchCard = screen.getByRole('heading', { name: 'Hae dataa' }).closest('article')
    expect(within(searchCard!).getByText('Tehty')).toBeInTheDocument()
  })

  it('säilyttää tehtävän etenemisen Appin uudelleenavauksessa ja ohittaa rikkinäisen tallennuksen', async () => {
    const firstRender = render(<App />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Asetukset' }))
    await userEvent.setup().click(screen.getByRole('button', { name: /Ruuhkamalli/ }))
    firstRender.unmount()
    render(<App />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Aloitus' }))
    expect(screen.getByText('1 / 5 tehty')).toBeInTheDocument()

    cleanup()
    localStorage.setItem('kotova-guided-task-events', '{bad json')
    window.location.hash = ''
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Kotova – työvuorosuunnittelun demo' })).toBeInTheDocument()
    expect(screen.getByText('0 / 5 tehty')).toBeInTheDocument()
  })

  it('suodattaa työntekijätaulukon globaalilla haulla', async () => {
    const user = userEvent.setup()
    const worker = workers.find(item => item.homeArea === 'Helsinki Itä')
    expect(worker).toBeDefined()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Työntekijät' }))
    const search = screen.getByPlaceholderText('Hae työntekijää, asiakasta, osoitetta tai postinumeroa')
    await user.type(search, worker!.name)
    expect(await screen.findByRole('cell', { name: worker!.name })).toBeInTheDocument()
    expect(screen.queryByRole('cell', { name: workers.find(item => item.id !== worker!.id && item.homeArea === worker!.homeArea)!.name }))
      .not.toBeInTheDocument()
  })

  it('näyttää kohteiden käytännön tiedot sarakkeina', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Kohteet' }))
    const table = screen.getByRole('table')
    for (const column of ['Kieli', 'Lemmikki', 'Avain', 'Työohje']) {
      expect(within(table).getByRole('columnheader', { name: column })).toBeInTheDocument()
    }
    expect(locations).toHaveLength(30)
  })

  it('antaa määrätä avoimen vuoron kelvolliselle työntekijälle', async () => {
    const user = userEvent.setup()
    render(<App />)

    const assignButtons = await screen.findAllByRole('button', { name: 'Valitse' })
    expect(assignButtons.length).toBeGreaterThan(0)
    const countBefore = Number(screen.getByText(/\d+ avointa siivouskäyntiä/).textContent?.match(/^\d+/)?.[0])
    await user.click(assignButtons[0])

    const countAfter = Number(screen.getByText(/\d+ avointa siivouskäyntiä/).textContent?.match(/^\d+/)?.[0])
    expect(countAfter).toBe(countBefore - 1)
    expect(screen.queryByRole('button', { name: 'Valitse' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Valitse vihreästä kalenterisolusta/)).not.toBeInTheDocument()
  })

  it('avaa asiakkaan siivouskohteen tiedot asiakkaan nimeä painamalla', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: /^Avaa asiakkaan tiedot:/ }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Siivouskohteen osoite')).toBeInTheDocument()
    expect(screen.getByText('Mitä siivotaan')).toBeInTheDocument()
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText(/^(Perussiivous|Ikkunanpesu|Lattiahoito|Rakennussiivous|Hygieniasiivous)$/)).toBeInTheDocument()
    expect(within(dialog).queryByText(/^(perussiivous|ikkunanpesu|lattiahoito|rakennussiivous|hygieniasiivous)$/)).not.toBeInTheDocument()
    expect(screen.getByText(/Avain ja sisäänpääsy/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Sulje asiakkaan tiedot' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('näyttää sopimuksen tiedot ja poistaa asiakkaan kohteineen sekä vuoroineen', async () => {
    const user = userEvent.setup()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Kohteet' }))

    expect(screen.getByRole('heading', { name: 'Kohteet (30)' })).toBeInTheDocument()
    const customerButton = screen.getAllByRole('button').find(button =>
      locations.some(location => location.customerName === button.textContent),
    )
    expect(customerButton).toBeDefined()
    await user.click(customerButton!)
    expect(screen.getByText('Sopimuksen kesto')).toBeInTheDocument()
    expect(screen.getByText(/Vuoden määräaikainen sopimus|Toistaiseksi voimassa oleva sopimus/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Poista asiakas' }))

    expect(confirm).toHaveBeenCalledOnce()
    expect(screen.getByRole('heading', { name: 'Kohteet (29)' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    confirm.mockRestore()
  })

  it('näyttää piste-erittelyn ja muuttaa ehdokkaiden järjestystä liukusäätimellä', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Asetukset' }))

    await user.click(screen.getByRole('button', { name: 'Lyhyt siirtymä: lisätietoja' }))
    expect(screen.getByRole('note')).toHaveTextContent('Lyhyempi arvioitu matka tuo enemmän pisteitä')
    expect(screen.getAllByText('0 · Ei vaikutusta')).toHaveLength(3)
    expect(screen.getAllByText('10 · Suurin vaikutus')).toHaveLength(3)
    expect(screen.getByText('15 min · tiukin')).toBeInTheDocument()
    expect(screen.getByText('90 min · sallivin')).toBeInTheDocument()
    expect(screen.queryByLabelText('Salli ylityö')).not.toBeInTheDocument()

    const candidateList = screen.getByRole('list', { name: 'Kelvolliset sijaiset pistejärjestyksessä' })
    expect(candidateList).toHaveTextContent('Lyhyt siirtymä')
    expect(candidateList).toHaveTextContent('Sijaisen rooli')
    expect(candidateList).toHaveTextContent('Kohteen tuntemus')
    expect(candidateList).toHaveTextContent('Yhteinen kieli')
    expect(candidateList).toHaveTextContent('Päivän kuorma')
    fireEvent.change(screen.getByLabelText('Kohteen tuttuus'), { target: { value: '0' } })
    fireEvent.change(screen.getByLabelText('Päivän kuorma'), { target: { value: '0' } })
    fireEvent.change(screen.getByLabelText('Lyhyt siirtymä'), { target: { value: '0' } })
    const candidateNames = () => within(candidateList)
      .getAllByRole('heading', { level: 3 })
      .map(heading => heading.textContent)
    const initialOrder = candidateNames()
    expect(initialOrder.length).toBeGreaterThan(1)
    fireEvent.change(screen.getByLabelText('Lyhyt siirtymä'), { target: { value: '10' } })
    expect(candidateNames()).not.toEqual(initialOrder)

    await user.click(screen.getByRole('heading', { name: 'Ehdokkaan pisteet' }))
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Aloitus' }))
    const compareCard = screen.getByRole('heading', { name: 'Vertaa kahta asetusmallia' }).closest('article')
    expect(within(compareCard!).getByText('Tehty')).toBeInTheDocument()
  })
})
