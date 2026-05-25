import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import PublicPersonDetailPage from './PublicPersonDetailPage'
import { renderWithRouter } from '@/test/testUtils'
import { publicAPI } from '@/lib/api'

vi.mock('@/lib/api', () => ({
  publicAPI: {
    getWantedById: vi.fn(),
    getMissingById: vi.fn(),
  },
}))

vi.mock('@/components/layout/Navbar', () => ({
  default: () => <nav data-testid="navbar">Navbar</nav>,
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k }),
}))

describe('PublicPersonDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders wanted person summary after load', async () => {
    vi.mocked(publicAPI.getWantedById).mockResolvedValue({
      data: {
        data: {
          _id: 'rec-1',
          fullName: 'Abebe Kebede',
          wantedStatus: 'wanted',
          summary: 'Actively wanted by police.',
          charges: ['armed_robbery'],
          nationalId: 'FYD-1001-AA01',
        },
      },
    } as never)

    renderWithRouter(<PublicPersonDetailPage kind="wanted" />, {
      route: '/wanted/rec-1',
      path: '/wanted/:id',
    })

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Abebe Kebede' })).toBeInTheDocument()
    })
    expect(screen.getByText(/actively wanted/i)).toBeInTheDocument()
    expect(screen.getByText(/armed robbery/i)).toBeInTheDocument()
  })

  it('shows error state when API fails', async () => {
    vi.mocked(publicAPI.getMissingById).mockRejectedValue(new Error('network'))

    renderWithRouter(<PublicPersonDetailPage kind="missing" />, {
      route: '/missing/bad-id',
      path: '/missing/:id',
    })

    await waitFor(() => {
      expect(screen.getByText(/could not load/i)).toBeInTheDocument()
    })
  })
})
