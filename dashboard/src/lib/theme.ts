import { useCallback } from 'react'
import { createStore, useStore } from './store'

type Theme = 'light' | 'dark'

// The same key is read by the inline script in index.html before first paint.
const STORAGE_KEY = 'tt.theme'

const themeStore = createStore<Theme>(localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light')

export function useTheme(): [Theme, () => void] {
  const theme = useStore(themeStore)
  const toggle = useCallback(() => {
    const next = themeStore.get() === 'dark' ? 'light' : 'dark'
    localStorage.setItem(STORAGE_KEY, next)
    document.documentElement.classList.toggle('dark', next === 'dark')
    themeStore.set(next)
  }, [])
  return [theme, toggle]
}
