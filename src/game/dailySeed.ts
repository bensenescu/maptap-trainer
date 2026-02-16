import type { GameItem } from './types'

const hashString = (value: string) => {
  let h = 1779033703 ^ value.length
  for (let i = 0; i < value.length; i += 1) {
    h = Math.imul(h ^ value.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return (h ^= h >>> 16) >>> 0
  }
}

const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const todaySeed = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export const pickDailyItems = (items: GameItem[], count = 5, seed = todaySeed()) => {
  const rand = mulberry32(hashString(seed)())
  const picked: GameItem[] = []
  const pool = [...items]
  while (picked.length < count && pool.length) {
    const index = Math.floor(rand() * pool.length)
    picked.push(pool.splice(index, 1)[0])
  }
  return picked
}
