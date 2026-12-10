import { useEffect, useSyncExternalStore } from 'react'

/** Podi's moods. "talk" comes from speech itself; the others are set by screens. */
export type MascotMood = 'idle' | 'wave' | 'think' | 'cheer' | 'worried'

const store = { mood: 'wave' as MascotMood, timer: 0 }
const listeners = new Set<() => void>()

function notify() {
  listeners.forEach((l) => l())
}

/** Set Podi's mood. With `ms`, Podi goes back to idle afterwards. */
export function setMascotMood(mood: MascotMood, ms?: number) {
  window.clearTimeout(store.timer)
  store.mood = mood
  notify()
  if (ms) {
    store.timer = window.setTimeout(() => {
      store.mood = 'idle'
      notify()
    }, ms)
  }
}

export function useMascotMood(): MascotMood {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => store.mood,
  )
}

/** Hold a mood while a component is on screen (e.g. "think" during loading), then go idle. */
export function useMascotWhile(mood: MascotMood, active = true) {
  useEffect(() => {
    if (!active) return
    setMascotMood(mood)
    return () => setMascotMood('idle')
  }, [mood, active])
}
