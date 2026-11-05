import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ProductCard, type ProductCardData } from './ProductCard'

const base: ProductCardData = {
  slug: 'kaffeeservice-goldrand',
  title: 'Kaffeeservice mit Goldrand',
  offer_type: 'sale',
  price_cents: 3500,
  status: 'available',
  images: [],
  category: { name: 'Geschirr' },
}

function renderCard(product: Partial<ProductCardData> = {}) {
  render(
    <MemoryRouter>
      <ProductCard product={{ ...base, ...product }} />
    </MemoryRouter>,
  )
}

describe('ProductCard', () => {
  it('zeigt Titel, Angebotsart, Preis und Kategorie und verlinkt auf die Detailseite', () => {
    renderCard()
    expect(screen.getByRole('heading', { name: 'Kaffeeservice mit Goldrand' })).toBeInTheDocument()
    expect(screen.getByText('Verkauf')).toBeInTheDocument()
    expect(screen.getByText(/35,00/)).toHaveTextContent('Geschirr')
    expect(screen.getByRole('link')).toHaveAttribute('href', '/stuecke/kaffeeservice-goldrand')
  })

  it('zeigt einen Platzhalter, wenn es noch kein Foto gibt', () => {
    renderCard()
    expect(screen.getByRole('img', { name: /Noch kein Foto/ })).toBeInTheDocument()
  })

  it('zeigt das erste Foto aus dem Speicher', () => {
    renderCard({ images: [{ path: 'stuecke/a.webp', alt: 'Tassen von oben' }] })
    expect(screen.getByRole('img', { name: 'Tassen von oben' })).toHaveAttribute(
      'src',
      'http://localhost:54321/storage/v1/object/public/images/stuecke/a.webp',
    )
  })

  it('kennzeichnet reservierte Stücke', () => {
    renderCard({ status: 'reserved' })
    expect(screen.getByText('Reserviert')).toBeInTheDocument()
  })

  it('zeigt Geschenke ohne Preis', () => {
    renderCard({ offer_type: 'gift', price_cents: null })
    expect(screen.getByText(/Zu verschenken/)).toBeInTheDocument()
  })
})
