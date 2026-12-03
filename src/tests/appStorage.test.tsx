import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
import { clearGuidedTaskEvents } from '../data/guidedTaskProgress'

describe('sovelluksen paikallistallennus', () => {
  beforeEach(() => {
    clearGuidedTaskEvents()
    localStorage.clear()
    window.location.hash = ''
  })

  afterEach(() => {
    cleanup()
    clearGuidedTaskEvents()
    localStorage.clear()
    window.location.hash = ''
  })

  it('ei lataa vanhaa demodataa eikä vanhaa asetusvalintaa', async () => {
    localStorage.setItem('kotova-workforce-demo', '{"workers":[]}')
    localStorage.setItem('kotova-cleaning-orders', '[]')
    localStorage.setItem('kotova-active-model', 'ruuhka')
    render(<App />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Työntekijät' }))
    expect(screen.getByRole('heading', { name: 'Työntekijät (40)' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Asetukset' }))
    expect(screen.getByLabelText('Aktiivinen asetusmalli')).toHaveValue('perus')
  })

  it('näyttää demomerkinnän ja vaihtaa päänäkymän', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByText('Demoympäristö, kaikki tiedot ovat keksittyjä. Kirjautumista ei tarvita.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Työntekijät' }))
    expect(screen.getByRole('heading', { name: /Työntekijät/ })).toBeInTheDocument()
  })

  it('ei tallenna asetusten muutoksia selaimeen', async () => {
    const user = userEvent.setup()
    const app = render(<App />)
    await user.click(screen.getByRole('button', { name: 'Asetukset' }))
    await user.click(screen.getByRole('button', { name: /Ruuhkamalli/ }))
    fireEvent.change(screen.getByLabelText('Lyhyt siirtymä'), { target: { value: '8' } })
    expect(localStorage.getItem('kotova-active-model')).toBeNull()
    expect(localStorage.getItem('kotova-replacement-models')).toBeNull()

    app.unmount()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Asetukset' }))
    expect(screen.getByLabelText('Aktiivinen asetusmalli')).toHaveValue('perus')
    expect(screen.getByLabelText('Lyhyt siirtymä')).toHaveValue('3')
  })
})
