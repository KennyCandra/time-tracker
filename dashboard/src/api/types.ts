/**
 * Type helpers over the generated OpenAPI contract (`schema.d.ts`, from `npm run api:types`).
 * Every DTO the app uses is derived from the contract here; none are written by hand.
 */
import type { paths } from './schema'

export type Method = 'get' | 'post' | 'patch'
export type Path = keyof paths

type Operation<P extends Path, M extends Method> = NonNullable<paths[P][M]>

/** Paths that support the given HTTP method. */
export type PathsWith<M extends Method> = {
  [P in Path]: [Operation<P, M>] extends [never] ? never : P
}[Path]

type JsonContent<R> = R extends { content: { 'application/json': infer T } } ? T : never
type SuccessBody<R> = R extends { 200: infer Ok } ? JsonContent<Ok> : R extends { 201: infer Created } ? JsonContent<Created> : never

export type ResponseOf<P extends Path, M extends Method> = SuccessBody<Operation<P, M>['responses']>
export type QueryOf<P extends Path, M extends Method> = NonNullable<Operation<P, M>['parameters']['query']>
export type PathParamsOf<P extends Path, M extends Method> = NonNullable<Operation<P, M>['parameters']['path']>
export type BodyOf<P extends Path, M extends Method> =
  Operation<P, M> extends { requestBody: { content: { 'application/json': infer B } } } ? B : never

export type ErrorBody = JsonContent<Operation<'/shifts/', 'post'>['responses'][409]>

export type Profile = ResponseOf<'/auth/me', 'get'>
export type Role = Profile['role']
export type Tokens = ResponseOf<'/auth/refresh', 'post'>
export type User = ResponseOf<'/users', 'get'>[number]

export type EntriesQuery = QueryOf<'/time-entries/', 'get'>
export type EntriesPage = ResponseOf<'/time-entries/', 'get'>
export type TimeEntry = EntriesPage['items'][number]
export type EntryStatus = TimeEntry['status']
export type Scheduled = NonNullable<EntriesQuery['scheduled']>
export type Correction = BodyOf<'/time-entries/{id}', 'patch'>

export type ShiftWeek = ResponseOf<'/shifts/', 'get'>
export type Shift = ShiftWeek['shifts'][number]
export type NewShift = BodyOf<'/shifts/', 'post'>
export type ShiftChanges = BodyOf<'/shifts/{id}', 'patch'>

export type SummaryQuery = QueryOf<'/reports/summary', 'get'>
export type Summary = ResponseOf<'/reports/summary', 'get'>
export type Period = Summary['period']
export type Kpis = ResponseOf<'/reports/kpis', 'get'>
