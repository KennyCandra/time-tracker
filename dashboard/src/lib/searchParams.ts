import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

export type UrlFilters<K extends string> = Partial<Record<K, string>>

/**
 * Page filters kept in the URL, so they survive reloads and can be shared. Empty values are removed.
 * Pass `keys` as a module-level constant so it stays referentially stable.
 */
export function useUrlFilters<K extends string>(keys: readonly K[]): [UrlFilters<K>, (patch: UrlFilters<K>) => void] {
  const [searchParams, setSearchParams] = useSearchParams()

  const values = useMemo(
    () => Object.fromEntries(keys.flatMap((key) => (searchParams.has(key) ? [[key, searchParams.get(key)]] : []))) as UrlFilters<K>,
    [keys, searchParams],
  )

  const update = useCallback(
    (patch: UrlFilters<K>) =>
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          for (const [key, value] of Object.entries<string | undefined>(patch)) {
            if (value) next.set(key, value)
            else next.delete(key)
          }
          return next
        },
        { replace: true },
      ),
    [setSearchParams],
  )

  return [values, update]
}

/** Narrows a URL value to one of the allowed options. */
export function oneOf<T extends string>(value: string | undefined, options: readonly T[]): T | undefined {
  return options.find((option) => option === value)
}
