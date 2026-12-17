import { sessionStore } from '@/auth/sessionStore';

import type {
  HttpMethod,
  JsonBody,
  Operation,
  PathParams,
  PathsWith,
  QueryParams,
  ResponseOf,
  Session,
} from './types';

const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** Every failed request surfaces as an ApiError whose message is safe to show to the user. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type IsNever<T> = [T] extends [never] ? true : false;

type RequestOptions<O> = (IsNever<PathParams<O>> extends true ? unknown : { path: PathParams<O> }) &
  (IsNever<QueryParams<O>> extends true ? unknown : { query?: QueryParams<O> }) &
  (IsNever<JsonBody<O>> extends true ? unknown : { body: JsonBody<O> });

/** The options argument is optional when the operation has no required inputs. */
type RequestArgs<O> = object extends RequestOptions<O> ? [options?: RequestOptions<O>] : [options: RequestOptions<O>];

interface RawOptions {
  path?: Record<string, string>;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
}

function buildUrl(template: string, { path, query }: RawOptions): string {
  const pathname = template.replace(/\{(\w+)\}/g, (_, key: string) => encodeURIComponent(path?.[key] ?? ''));
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) search.set(key, String(value));
  }
  const qs = search.toString();
  return `${BASE_URL}${pathname}${qs ? `?${qs}` : ''}`;
}

async function send(url: string, init: RequestInit, accessToken?: string): Promise<Response> {
  const headers = new Headers(init.headers);
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  try {
    return await fetch(url, { ...init, headers });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.');
  }
}

function parseJson(text: string): unknown {
  try {
    return text ? JSON.parse(text) : undefined;
  } catch {
    return undefined;
  }
}

async function parse<T>(response: Response): Promise<T> {
  const data = parseJson(await response.text());
  if (response.ok) return data as T;
  // The backend always answers errors with { statusCode, error, message }.
  const message =
    typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
      ? data.message
      : 'Something went wrong. Please try again.';
  throw new ApiError(response.status, message);
}

let pendingRefresh: Promise<Session | null> | null = null;

/** Exchanges the refresh token for a new session. Concurrent callers share one request. */
function refreshSession(refreshToken: string): Promise<Session | null> {
  pendingRefresh ??= (async () => {
    const response = await send(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    const session = response.ok ? await parse<Session>(response) : null;
    await sessionStore.set(session);
    return session;
  })().finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
}

/**
 * Sends a request with the current access token. On a 401 it refreshes once and retries;
 * if the refresh fails the session is cleared, which signs the user out.
 */
async function authorizedFetch(url: string, init: RequestInit): Promise<Response> {
  const session = sessionStore.get();
  const response = await send(url, init, session?.accessToken);
  if (response.status !== 401 || !session) return response;

  // Another request may already have refreshed while this one was in flight.
  const latest = sessionStore.get();
  const next =
    latest && latest.accessToken !== session.accessToken ? latest : await refreshSession(session.refreshToken);
  return next ? send(url, init, next.accessToken) : response;
}

function request<P extends PathsWith<M>, M extends HttpMethod>(
  method: M,
  path: P,
  options: RawOptions = {},
): Promise<ResponseOf<P, M>> {
  const init: RequestInit = { method: method.toUpperCase() };
  if (options.body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(options.body);
  }
  return authorizedFetch(buildUrl(path, options), init).then((response) => parse<ResponseOf<P, M>>(response));
}

/** The one typed entry point to the backend. Paths, inputs and responses are checked against the OpenAPI contract. */
export const api = {
  get: <P extends PathsWith<'get'>>(path: P, ...[options]: RequestArgs<Operation<P, 'get'>>) =>
    request('get', path, options as RawOptions),

  post: <P extends PathsWith<'post'>>(path: P, ...[options]: RequestArgs<Operation<P, 'post'>>) =>
    request('post', path, options as RawOptions),

  patch: <P extends PathsWith<'patch'>>(path: P, ...[options]: RequestArgs<Operation<P, 'patch'>>) =>
    request('patch', path, options as RawOptions),

  /** Multipart upload; the contract does not describe multipart bodies, so only the response is typed. */
  upload: <P extends PathsWith<'post'>>(path: P, form: FormData) =>
    authorizedFetch(buildUrl(path, {}), { method: 'POST', body: form }).then((response) =>
      parse<ResponseOf<P, 'post'>>(response),
    ),
};
