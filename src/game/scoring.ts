import type { CityItem, CountryItem, Result } from './types'

const toRad = (d: number) => (d * Math.PI) / 180

export const haversineKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export const bucketForError = (errorKm: number): Result['bucket'] => {
  if (errorKm < 50) return 'Perfect'
  if (errorKm < 200) return 'Great'
  if (errorKm < 800) return 'Close'
  return 'Miss'
}

export const scoreCity = (item: CityItem, clickLat: number, clickLng: number): Result => {
  const errorKm = haversineKm(clickLat, clickLng, item.lat, item.lng)
  return { correct: errorKm < 200, errorKm, bucket: bucketForError(errorKm) }
}

export const scoreCountry = (
  _item: CountryItem,
  correct: boolean,
  errorKm: number,
): Result => ({
  correct,
  errorKm,
  bucket: bucketForError(errorKm),
})
