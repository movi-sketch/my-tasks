import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BrandLogo } from '../../src/components/BrandLogo'

describe('BrandLogo', () => {
  it('показывает доступное имя Aweek', () => {
    render(<BrandLogo />)

    const logo = screen.getByRole('img', { name: 'Aweek' })
    expect(logo).toBeTruthy()
    expect(logo.className).toContain('brand-logo--sm')
  })

  it('поддерживает крупный вариант для экрана входа', () => {
    render(<BrandLogo size="lg" />)

    expect(screen.getByRole('img', { name: 'Aweek' }).className).toContain('brand-logo--lg')
  })
})
