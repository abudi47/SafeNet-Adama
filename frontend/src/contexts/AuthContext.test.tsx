import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthProvider, useAuth } from './AuthContext'
import { authAPI } from '@/lib/api'

vi.mock('@/lib/api', () => ({
  authAPI: {
    login: vi.fn(),
    logout: vi.fn(),
    getMe: vi.fn(),
  },
}))

vi.mock('@/lib/socket', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
}))

function AuthProbe() {
  const { user, isAuthenticated, isLoading, login, logout } = useAuth()
  if (isLoading) return <div>loading</div>
  return (
    <div>
      <span data-testid="auth">{isAuthenticated ? 'yes' : 'no'}</span>
      <span data-testid="name">{user?.fullName ?? 'none'}</span>
      <button type="button" onClick={() => login('OFF-01', 'pass')}>
        login
      </button>
      <button type="button" onClick={() => logout()}>
        logout
      </button>
    </div>
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('starts unauthenticated when no token in storage', async () => {
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth').textContent).toBe('no')
    })
    expect(authAPI.getMe).not.toHaveBeenCalled()
  })

  it('restores session from stored token via getMe', async () => {
    localStorage.setItem('safenet_token', 'stored-token')
    vi.mocked(authAPI.getMe).mockResolvedValue({
      data: {
        data: {
          _id: 'u1',
          badgeNumber: 'OFF-01',
          fullName: 'Test Officer',
          role: 'officer',
          email: 'off@test.com',
        },
      },
    } as never)

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth').textContent).toBe('yes')
      expect(screen.getByTestId('name').textContent).toBe('Test Officer')
    })
  })

  it('clears session when getMe fails', async () => {
    localStorage.setItem('safenet_token', 'bad-token')
    vi.mocked(authAPI.getMe).mockRejectedValue(new Error('401'))

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth').textContent).toBe('no')
    })
    expect(localStorage.getItem('safenet_token')).toBeNull()
  })

  it('login stores tokens and sets user', async () => {
    vi.mocked(authAPI.login).mockResolvedValue({
      data: {
        data: {
          token: 'new-token',
          refreshToken: 'refresh',
          user: {
            _id: 'u2',
            badgeNumber: 'OFF-01',
            fullName: 'Logged In',
            role: 'officer',
            email: 'in@test.com',
          },
        },
      },
    } as never)

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    )

    await waitFor(() => expect(screen.queryByText('loading')).toBeNull())

    await act(async () => {
      await userEvent.click(screen.getByText('login'))
    })

    await waitFor(() => {
      expect(screen.getByTestId('auth').textContent).toBe('yes')
      expect(localStorage.getItem('safenet_token')).toBe('new-token')
    })
  })
})
