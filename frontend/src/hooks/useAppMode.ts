import { useCallback, useState } from 'react'

export type AppMode = 'simple' | 'advanced'

const MODE_KEY = 'ceylon.mode'
const LANG_CHOSEN_KEY = 'ceylon.langChosen'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Private mode or storage blocked: the choice simply lasts for this visit.
  }
}

/** Simple (Seeya) mode is the default. The first visit asks for a language once. */
export function useAppMode() {
  const [mode, setModeState] = useState<AppMode>(() => (read(MODE_KEY) === 'advanced' ? 'advanced' : 'simple'))
  const [langChosen, setLangChosen] = useState(() => read(LANG_CHOSEN_KEY) === '1')

  const setMode = useCallback((next: AppMode) => {
    write(MODE_KEY, next)
    setModeState(next)
  }, [])

  const markLangChosen = useCallback(() => {
    write(LANG_CHOSEN_KEY, '1')
    setLangChosen(true)
  }, [])

  return { mode, setMode, langChosen, markLangChosen }
}
