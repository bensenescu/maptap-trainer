import type { GameItem, Progress } from './types'

export const buildTrainQueue = (
  eligible: GameItem[],
  progress: Record<string, Progress>,
  dueFirst: boolean,
  length = 20,
) => {
  const now = Date.now()
  const pool = [...eligible]
  if (dueFirst) {
    pool.sort((a, b) => (progress[a.id]?.nextDueAt || 0) - (progress[b.id]?.nextDueAt || 0))
    const due = pool.filter((x) => (progress[x.id]?.nextDueAt || 0) <= now)
    return [...due, ...pool].slice(0, length)
  }
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, length)
}
