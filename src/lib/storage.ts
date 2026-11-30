import type { Mode } from '../data/questions'

export interface PersistedSettings {
  name: string
  mode: Mode
  count: number
}

const NAME_KEY = 'quiz:name'
const MODE_KEY = 'quiz:mode'
const COUNT_KEY = 'quiz:count'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* storage can be unavailable, settings are optional */
  }
}

export function loadSettings(): PersistedSettings {
  const mode = read(MODE_KEY)
  const count = Number(read(COUNT_KEY))
  return {
    name: (read(NAME_KEY) ?? '').slice(0, 32),
    mode: mode === 'def' || mode === 'ex' || mode === 'mixed' ? mode : 'mixed',
    count: Number.isFinite(count) && count >= 1 ? count : 15,
  }
}

export function saveName(name: string) {
  write(NAME_KEY, name)
}

export function saveMode(mode: Mode) {
  write(MODE_KEY, mode)
}

export function saveCount(count: number) {
  write(COUNT_KEY, String(count))
}
