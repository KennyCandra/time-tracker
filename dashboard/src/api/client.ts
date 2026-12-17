import { saveSession, sessionStore } from '../auth/session'
import type { BodyOf, ErrorBody, Method, PathParamsOf, PathsWith, QueryOf, ResponseOf, Tokens } from './types'

const BASE_URL = import.meta.env.VITE_API_URL

/** A failed API call. `message` is the server's user-facing text, safe to show as-is. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong')

interface RequestOptions<P extends PathsWith<M>, M extends Method> {
  params?: PathParamsOf<P, M>
  query?: QueryOf<P, M>
  body?: BodyOf<P, M>
}

interface RawOptions {
  params?: object
  query?: object
  body?: unknown
}

function buildUrl(path: string, { params = {}, query = {} }: RawOptions): URL {
  const values = params as Record<string, string>
  const url = new URL(path.replace(/\{(\w+)\}/g, (_, name: string) => encodeURIComponent(values[name] ?? '')), BASE_URL)
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value))
  }
  return url
}

let pendingRefresh: Promise<boolean> | null = null

/** Exchanges the refresh token once, however many requests hit a 401 at the same time. */
function refreshSession(): Promise<boolean> {
  pendingRefresh ??= (async () => {
    const session = sessionStore.get()
    if (!session) return false
    const res = await fetch(new URL('/auth/refresh', BASE_URL), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.tokens.refreshToken }),
    }).catch(() => null)
    if (!res?.ok) {
      saveSession(null)
      return false
    }
    saveSession({ ...session, tokens: (await res.json()) as Tokens })
    return true
  })().finally(() => {
    pendingRefresh = null
  })
  return pendingRefresh
}

async function send(method: Method, url: URL, body: unknown, canRetry = true): Promise<Response> {
  const token = sessionStore.get()?.tokens.accessToken
  const headers = new Headers()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (body !== undefined) headers.set('Content-Type', 'application/json')

  const res = await fetch(url, {
    method: method.toUpperCase(),
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  })
  if (res.status !== 401 || !token || !canRetry) return res

  // Another request may already have refreshed while this one was in flight.
  const refreshed = sessionStore.get()?.tokens.accessToken !== token || (await refreshSession())
  return refreshed ? send(method, url, body, false) : res
}

async function toApiError(res: Response): Promise<ApiError> {
  const data = (await res.json().catch(() => null)) as Partial<ErrorBody> | null
  return new ApiError(res.status, data?.message ?? (res.statusText || 'Something went wrong'))
}

async function request<T>(method: Method, path: string, options: RawOptions = {}): Promise<T> {
  const res = await send(method, buildUrl(path, options), options.body)
  if (!res.ok) throw await toApiError(res)
  return (await res.json()) as T
}

function filenameFrom(disposition: string | null): string | undefined {
  return disposition?.match(/filename="?([^";]+)"?/)?.[1]
}

/** The single entry point for talking to the backend. Paths, params, bodies and results are typed by the OpenAPI contract. */
export const api = {
  get: <P extends PathsWith<'get'>>(path: P, options?: RequestOptions<P, 'get'>) =>
    request<ResponseOf<P, 'get'>>('get', path, options),
  post: <P extends PathsWith<'post'>>(path: P, options?: RequestOptions<P, 'post'>) =>
    request<ResponseOf<P, 'post'>>('post', path, options),
  patch: <P extends PathsWith<'patch'>>(path: P, options?: RequestOptions<P, 'patch'>) =>
    request<ResponseOf<P, 'patch'>>('patch', path, options),

  /** GETs a file attachment (e.g. the CSV export) with the same auth handling. */
  async download<P extends PathsWith<'get'>>(path: P, options?: RequestOptions<P, 'get'>) {
    const res = await send('get', buildUrl(path, options ?? {}), undefined)
    if (!res.ok) throw await toApiError(res)
    return { blob: await res.blob(), filename: filenameFrom(res.headers.get('Content-Disposition')) }
  },
}
