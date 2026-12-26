import { getToken } from '#/context/authContext'
import { API_BASE_URL } from '#/lib/config'

export interface ApiResponseDto<T = null> {
  success: boolean
  message: string
  data: T
}

/** What the API actually returns: `data` is null whenever `success` is false. */
export type ApiResponse<T> = ApiResponseDto<T | null>

/**
 * Where the browser says it is. The API prices by Cloudflare's country
 * header and falls back on this when that is missing.
 */
function browserTimezone(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null
  } catch {
    return null
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')

  const token = getToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  const timezone = browserTimezone()
  if (timezone) headers.set('X-Client-Timezone', timezone)

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  let body: ApiResponse<T>
  try {
    body = (await response.json()) as ApiResponse<T>
  } catch {
    throw new Error('Invalid server response')
  }

  return body
}

/** Multipart upload    does not set Content-Type so the browser can add the boundary. */
export async function apiUpload<T>(
  path: string,
  formData: FormData,
  options: { method?: 'POST' | 'PATCH' } = {},
): Promise<ApiResponse<T>> {
  const headers = new Headers()
  const token = getToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'POST',
    headers,
    body: formData,
  })

  let body: ApiResponse<T>
  try {
    body = (await response.json()) as ApiResponse<T>
  } catch {
    throw new Error('Invalid server response')
  }

  return body
}

/**
 * Saves a file; the API needs the bearer token, so a plain link won't do.
 * Throws the API's message, or `failed` when it gives none.
 */
export async function apiDownload(
  path: string,
  filename: string,
  failed: string,
) {
  const headers = new Headers()
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(`${API_BASE_URL}${path}`, { headers })
  if (!response.ok) {
    let message = failed
    try {
      const body = (await response.json()) as ApiResponse<null>
      message = body.message || message
    } catch {
      // Not JSON: keep the generic message.
    }
    throw new Error(message)
  }
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function toAbsoluteMediaUrl(path: string | null): string | null {
  if (!path) return null
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${API_BASE_URL}${path}`
}
