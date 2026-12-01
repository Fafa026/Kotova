import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
import { generateExampleData } from '../data/exampleData'
import { DEMO_STORAGE_KEYS, saveDemo } from '../data/storage'

describe('sovelluksen palautuminen tallennusvirheestä', () => {
  beforeEach(() => {
    localStorage.clear()
    window.location.hash = ''
  })

  afterEach(() => {
    cleanup()
    localStorage.clear()
    window.location.hash = ''
  })

  it('näyttää ilmoituksen, kun virheellinen tallennettu data palautetaan', () => {
    localStorage.setItem('kotova-workforce-demo', '{broken')

    render(<App />)

    expect(screen.getByRole('alert')).toHaveTextContent('Esimerkkidata palautettiin')
  })

  it.each(['Vuorot', 'Työtoiveet', 'Tilaukset', 'Viikkolista'])('näyttää demomerkinnän sivulla %s', async pageName => {
    const user = userEvent.setup()
    render(<App />)
    if (pageName !== 'Vuorot') await user.click(screen.getByRole('button', { name: pageName }))
    expect(screen.getByText('Demoympäristö, kaikki tiedot ovat keksittyjä. Kirjautumista ei tarvita.')).toBeInTheDocument()
  })

  it('nollaa kaikki sovelluksen tallennusavaimet ja palauttaa työtoiveet', async () => {
    const user = userEvent.setup()
    const seed = generateExampleData(new Date())
    const workers = seed.workers.map(worker =>
      worker.id === 'liisa'
        ? {
          ...worker,
          preferences: { ...worker.preferences!, note: 'Tallennettu muutos' },
        }
        : worker,
    )
    expect(saveDemo(DEMO_STORAGE_KEYS.workforce, { workers, shifts: seed.shifts })).toBe(true)
    expect(saveDemo(DEMO_STORAGE_KEYS.orders, seed.orders)).toBe(true)
    localStorage.setItem('unrelated-demo-key', 'keep')

    render(<App />)
    expect(screen.getByRole('region', { name: 'Kolmen minuutin kokeilupolku' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Sulje kokeiluohje' }))
    expect(localStorage.getItem(DEMO_STORAGE_KEYS.guideDismissed)).toBe('true')

    await user.click(screen.getByRole('button', { name: 'Työtoiveet' }))
    const notes = screen.getAllByPlaceholderText('esim. toivoo vapaita viikonloppuisin')
    await user.clear(notes[0])
    await user.type(notes[0], 'Uusi työtoive')
    expect(notes[0]).toHaveValue('Uusi työtoive')

    await user.click(screen.getByRole('button', { name: 'Nollaa demodata' }))

    expect(screen.getByRole('region', { name: 'Kolmen minuutin kokeilupolku' })).toBeInTheDocument()
    expect(screen.getAllByPlaceholderText('esim. toivoo vapaita viikonloppuisin')[0])
      .toHaveValue(seed.workers.find(worker => worker.id === 'liisa')?.preferences?.note)
    expect(localStorage.getItem(DEMO_STORAGE_KEYS.workforce)).toBeNull()
    expect(localStorage.getItem(DEMO_STORAGE_KEYS.orders)).toBeNull()
    expect(localStorage.getItem(DEMO_STORAGE_KEYS.guideDismissed)).toBeNull()
    expect(localStorage.getItem('unrelated-demo-key')).toBe('keep')
  })

  it('liittää tilauslomakkeen virheen kenttään ja kohdistaa virheellisen kentän', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Tilaukset' }))
    await user.click(screen.getByRole('button', { name: 'Muokkaa' }))
    const customerName = screen.getByLabelText('Asiakkaan nimi *')
    await user.clear(customerName)
    await user.click(screen.getByRole('button', { name: 'Tallenna tilaus' }))

    expect(customerName).toHaveAttribute('aria-invalid', 'true')
    expect(customerName).toHaveAttribute('aria-describedby', 'order-error-customerName')
    expect(document.activeElement).toBe(customerName)
    expect(screen.getByRole('alert')).toHaveTextContent('Tarkista lomake')
  })
})
