import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../App'

describe('sovelluksen paikallistallennus', () => {
  beforeEach(() => {
    localStorage.clear()
    window.location.hash = ''
  })

  afterEach(() => {
    cleanup()
    localStorage.clear()
    window.location.hash = ''
  })

  it('näyttää ilmoituksen virheellisestä tallennetusta datasta', () => {
    localStorage.setItem('kotova-workforce-demo', '{broken')
    render(<App />)
    expect(screen.getByRole('alert')).toHaveTextContent('Esimerkkidata palautettiin')
  })

  it('näyttää demomerkinnän ja vaihtaa päänäkymän', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByText('Demoympäristö, kaikki tiedot ovat keksittyjä. Kirjautumista ei tarvita.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Työntekijät' }))
    expect(screen.getByRole('heading', { name: /Työntekijät/ })).toBeInTheDocument()
  })

  it('tallentaa aktiivisen asetusmallin selaimeen', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Asetukset' }))
    await user.click(screen.getByRole('button', { name: /Ruuhkamalli/ }))
    expect(localStorage.getItem('kotova-active-model')).toBe('ruuhka')
  })
})
