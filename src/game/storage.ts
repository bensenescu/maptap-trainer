import type { Attempt, Progress } from './types'

const ATTEMPTS_KEY = 'maptap_attempts_v1'
const PROGRESS_KEY = 'maptap_progress_v1'
const SETTINGS_KEY = 'maptap_settings_v1'
const DAILY_KEY = 'maptap_daily_v1'

export const loadAttempts = (): Attempt[] => JSON.parse(localStorage.getItem(ATTEMPTS_KEY) || '[]')

export const saveAttempt = (attempt: Attempt) => {
  const attempts = loadAttempts()
  attempts.push(attempt)
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts.slice(-2000)))
}

export const loadProgress = (): Record<string, Progress> =>
  JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}')

export const saveProgress = (progress: Record<string, Progress>) => {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress))
}

export const loadSettings = <T>(fallback: T): T =>
  JSON.parse(localStorage.getItem(SETTINGS_KEY) || JSON.stringify(fallback))

export const saveSettings = (settings: unknown) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

export const loadDailyResult = (dateSeed: string) => {
  const all = JSON.parse(localStorage.getItem(DAILY_KEY) || '{}')
  return all[dateSeed]
}

export const saveDailyResult = (dateSeed: string, result: unknown) => {
  const all = JSON.parse(localStorage.getItem(DAILY_KEY) || '{}')
  all[dateSeed] = result
  localStorage.setItem(DAILY_KEY, JSON.stringify(all))
}
