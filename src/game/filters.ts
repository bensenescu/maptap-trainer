import { countryToContinent, regionsMap } from './data'
import type { CityItem, CountryItem, FilterConfig } from './types'

const inRegion = (iso2: string, region?: string) => {
  if (!region || !regionsMap[region]) return true
  return regionsMap[region].countriesIso2.includes(iso2)
}

const inContinent = (iso2: string, continents: string[]) => {
  if (!continents.length) return true
  const continent = countryToContinent[iso2 as keyof typeof countryToContinent]
  return continent ? continents.includes(continent) : false
}

export const filterCities = (cities: CityItem[], filter: FilterConfig): CityItem[] =>
  cities.filter(
    (city) =>
      inRegion(city.countryIso2, filter.region) &&
      inContinent(city.countryIso2, filter.continents) &&
      (!filter.countryIso2 || city.countryIso2 === filter.countryIso2) &&
      city.rank <= filter.rankMax,
  )

export const filterCountries = (
  countries: CountryItem[],
  filter: FilterConfig,
): CountryItem[] =>
  countries.filter(
    (country) =>
      inRegion(country.iso2, filter.region) &&
      inContinent(country.iso2, filter.continents) &&
      (!filter.countryIso2 || country.iso2 === filter.countryIso2),
  )

export const hashFilter = (filter: FilterConfig) => JSON.stringify(filter)
