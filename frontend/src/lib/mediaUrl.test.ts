import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { resolveMediaUrl } from './mediaUrl'

describe('resolveMediaUrl', () => {
  const originalOrigin = window.location.origin

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', '')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('returns undefined for empty input', () => {
    expect(resolveMediaUrl()).toBeUndefined()
    expect(resolveMediaUrl(null)).toBeUndefined()
    expect(resolveMediaUrl('')).toBeUndefined()
  })

  it('returns absolute http(s) URLs unchanged', () => {
    expect(resolveMediaUrl('https://cdn.example.com/photo.jpg')).toBe(
      'https://cdn.example.com/photo.jpg',
    )
  })

  it('prefixes relative paths with API origin from VITE_API_URL', () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:5000/api')
    expect(resolveMediaUrl('/uploads/photos/x.jpg')).toBe(
      'http://localhost:5000/uploads/photos/x.jpg',
    )
  })

  it('uses window.location.origin when VITE_API_URL is unset', () => {
    expect(resolveMediaUrl('/uploads/x.jpg')).toBe(`${originalOrigin}/uploads/x.jpg`)
  })
})
