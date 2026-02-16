export type ItemType = 'city' | 'country'

export type CityItem = {
  id: string
  type: 'city'
  name: string
  lat: number
  lng: number
  countryIso2: string
  admin1: string
  rank: number
  tags: string[]
}

export type CountryItem = {
  id: string
  type: 'country'
  name: string
  iso2: string
  polygonFeatureId: string
  tags: string[]
}

export type GameItem = CityItem | CountryItem

export type Attempt = {
  itemId: string
  ts: number
  errorKm: number
  correct: boolean
  mode: 'train' | 'daily'
  filtersHash: string
}

export type Progress = {
  itemId: string
  attempts: number
  correctCount: number
  avgErrorKm: number
  lastSeenAt: number
  nextDueAt: number
  ease: number
  streak: number
}

export type FilterConfig = {
  continents: string[]
  region?: string
  countryIso2?: string
  rankMax: number
}

export type Result = {
  correct: boolean
  errorKm: number
  bucket: 'Perfect' | 'Great' | 'Close' | 'Miss'
}
