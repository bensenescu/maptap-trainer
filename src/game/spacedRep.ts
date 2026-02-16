import type { Progress } from './types'

export const defaultProgress = (itemId: string): Progress => ({
  itemId,
  attempts: 0,
  correctCount: 0,
  avgErrorKm: 0,
  lastSeenAt: 0,
  nextDueAt: 0,
  ease: 1,
  streak: 0,
})

export const updateProgress = (prev: Progress, correct: boolean, errorKm: number): Progress => {
  const now = Date.now()
  const attempts = prev.attempts + 1
  const correctCount = prev.correctCount + (correct ? 1 : 0)
  const avgErrorKm = (prev.avgErrorKm * prev.attempts + errorKm) / attempts
  const nextEase = Math.max(0.5, Math.min(3, prev.ease + (correct ? 0.1 : -0.2)))
  const streak = correct ? prev.streak + 1 : 0
  const baseIntervalMs = correct ? 1000 * 60 * 60 * 24 : 1000 * 60 * 10
  return {
    ...prev,
    attempts,
    correctCount,
    avgErrorKm,
    ease: nextEase,
    streak,
    lastSeenAt: now,
    nextDueAt: now + baseIntervalMs * nextEase,
  }
}
