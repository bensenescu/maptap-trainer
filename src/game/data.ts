import cityData from '../data/cities.json'
import countriesGeo from '../data/countries_simplified.json'
import continents from '../data/country_continents.json'
import regions from '../data/regions.json'
import type { CityItem, CountryItem } from './types'

export const cities: CityItem[] = cityData.map((city) => ({ ...city, type: 'city' }))

export const countries = countriesGeo.features.map((feature, index) => ({
  id: `country_${feature.properties.iso2.toLowerCase()}`,
  type: 'country' as const,
  name: feature.properties.name,
  iso2: feature.properties.iso2,
  polygonFeatureId: String(index),
  tags: [feature.properties.continent, feature.properties.iso2.toLowerCase()],
})) as CountryItem[]

export const countryFeatures = countriesGeo.features
export const regionsMap = regions
export const countryToContinent = continents
