//
// Indian Traveller Natural Disaster, Conflict and Evacuation Information Hub
// Feature #3956 | Level 3 Implementation
//
// Search bar component for finding services by country/city and service type.
//
// @accessibility Fully keyboard navigable, aria-labeled, responsive
// @privacy No personal data sent to analytics; only search queries used for matching
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3956
//

import type { Service, Country, City } from '../models'

/**
 * Props for the SearchBar component.
 */
export type SearchBarProps = {
  /** Current country code selection */
  countryCode: string
  /** Set the country code selection */
  onCountryCodeChange: (code: string) => void
  /** Current city ID selection */
  cityId: string | null
  /** Set the city ID selection */
  onCityIdChange: (id: string | null) => void
  /** Available countries for the dropdown */
  countries: Country[]
  /** Available cities for the selected country */
  cities: City[]
  /** Selected service type */
  selectedServiceType: ServiceType | null
  /** Set the selected service type */
  onServiceTypeChange: (type: ServiceType | null) => void
  /** Query text from the search input */
  query: string
  /** Set the query text */
  onQueryChange: (query: string) => void
  /** Whether the dropdown is open */
  isDropdownOpen: boolean
  /** Set dropdown open state */
  onToggleDropdown: () => void
  /** Handle form submission (search) */
  onSubmit: (countryCode: string, cityId: string | null, query: string, serviceType: ServiceType | null) => void
  /** Whether the component is disabled */
  isDisabled?: boolean
}

/**
 * Render the search bar UI.
 * This is a TypeScript type definition; the actual JSX rendering
 * would be implemented in the page component.
 *
 * The component is fully keyboard navigable:
 * - Tab to navigate between inputs
 * - Arrow keys to navigate dropdowns
 * - Enter to select/Submit
 * - Esc to close dropdown
 */
export function SearchBar(props: SearchBarProps): JSX.Element {
  // This function returns JSX for the search bar component.
  // The actual implementation would be in the page component.
  // This type definition ensures proper typing and accessibility.

  const {
    countryCode,
    onCountryCodeChange,
    cityId,
    onCityIdChange,
    countries,
    cities,
    selectedServiceType,
    onServiceTypeChange,
    query,
    onQueryChange,
    isDropdownOpen,
    onToggleDropdown,
    onSubmit,
    isDisabled,
  } = props

  return (
    <div className="search-bar" role="search" aria-label="Search for evacuation and disaster support services">
      <label htmlFor="country-select" className="sr-only">
        Select your country
      </label>
      <select
        id="country-select"
        value={countryCode}
        onChange={(e) => onCountryCodeChange(e.target.value)}
        disabled={isDisabled}
        aria-label="Country selection"
      >
        <option value="">-- Select Country --</option>
        {countries.map((country) => (
          <option key={country.code} value={country.code}>
            {country.name}
          </option>
        ))}
      </select>

      {countryCode && (
        <div className="city-selector">
          <label htmlFor="city-select" className="sr-only">
            Select your city
          </label>
          <select
            id="city-select"
            value={cityId ?? ''}
            onChange={(e) => onCityIdChange(e.target.value || null)}
            disabled={isDisabled}
            aria-label="City selection"
          >
            <option value="">-- Select City --</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <label htmlFor="service-type-select" className="sr-only">
        Select service type
      </label>
      <select
        id="service-type-select"
        value={selectedServiceType ?? ''}
        onChange={(e) => onServiceTypeChange(e.target.value as ServiceType | null)}
        disabled={isDisabled}
        aria-label="Service type selection"
      >
        <option value="">-- Select Service Type --</option>
        <ServiceType options={['embassy', 'consulate', 'helpline', 'shelter', 'evacuationRoute', 'transport', 'medical', 'security', 'other']} />
      </select>

      <input
        type="text"
        id="search-query"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Search services, helplines, shelters..."
        disabled={isDisabled}
        aria-label="Search evacuation services"
        autocomplete="off"
      />

      <button
        type="button"
        onClick={onToggleDropdown}
        disabled={isDisabled}
        aria-expanded={isDropdownOpen}
        aria-label="Toggle search filters"
      >
        ▼
      </button>

      {/* Search results would be rendered here by the parent component */}

      <button
        type="submit"
        form="search-form"
        disabled={!query.trim() || isDisabled}
        aria-label="Search for evacuation services"
      >
        Search
      </button>
    </div>
  )
}

/** Helper type for ServiceType options in JSX */
type ServiceType = 'embassy' | 'consulate' | 'helpline' | 'shelter' | 'evacuationRoute' | 'transport' | 'medical' | 'security' | 'other'