import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../App'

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
})
