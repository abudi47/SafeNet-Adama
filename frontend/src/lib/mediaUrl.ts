/** Resolve relative upload paths (e.g. /uploads/photos/…) to a full URL for <img src>. */
export function resolveMediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  // Static demo portraits in frontend/public/people (wanted & missing registries)
  if (url.startsWith('/people/')) return url
  const raw = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, '') ?? ''
  const origin = raw ? raw.replace(/\/api\/?$/, '') : window.location.origin
  return `${origin}${url.startsWith('/') ? url : `/${url}`}`
}
