import type { paths } from './schema';

/** Type-level helpers that read request and response shapes straight from the generated OpenAPI contract. */

export type HttpMethod = 'get' | 'post' | 'patch';

/** Paths that support the given method. */
export type PathsWith<M extends HttpMethod> = {
  [P in keyof paths]: paths[P] extends Record<M, object> ? P : never;
}[keyof paths];

export type Operation<P extends PathsWith<M>, M extends HttpMethod> = paths[P][M];

type JsonContent<T> = T extends { content: { 'application/json': infer B } } ? B : never;

export type PathParams<O> = O extends { parameters: { path: infer X } } ? X : never;
export type QueryParams<O> = O extends { parameters: { query?: infer Q } } ? Exclude<Q, undefined> : never;
export type JsonBody<O> = O extends { requestBody: infer R } ? JsonContent<R> : never;
export type SuccessBody<O> = O extends { responses: infer R }
  ? { [S in keyof R]: S extends 200 | 201 ? JsonContent<R[S]> : never }[keyof R]
  : never;

export type ResponseOf<P extends PathsWith<M>, M extends HttpMethod> = SuccessBody<Operation<P, M>>;

/** DTO aliases, all derived from the contract. */
export type Session = ResponseOf<'/auth/refresh', 'post'>;
export type AuthResponse = ResponseOf<'/auth/login', 'post'>;
export type Profile = ResponseOf<'/auth/me', 'get'>;
export type CurrentStatus = ResponseOf<'/time-entries/current', 'get'>;
export type ClockOutResult = ResponseOf<'/time-entries/clock-out', 'post'>;
export type BreakCheck = ClockOutResult['breakCheck'];
export type BreakRule = CurrentStatus['breakRules'][number];
export type TimeEntry = ClockOutResult['entry'];
export type EntryPage = ResponseOf<'/time-entries/my', 'get'>;
export type Shift = ResponseOf<'/shifts/my', 'get'>[number];
