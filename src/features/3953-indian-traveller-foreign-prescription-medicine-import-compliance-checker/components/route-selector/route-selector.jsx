// Route Selector Component
// Allows users to select their route (origin, destination, transit, carrier)
// for medicine compliance checking.
import React from 'react'
import { selectRoute } from '../../../../utils/route-engine'
import { createJourneySegment } from '../../../../models/journey-segment'

/**
 * RouteSelector - Component for selecting travel route
 * Props: onRouteSelected - callback when route is selected
 */
export function RouteSelector({ onRouteSelected }) {
  const [formState, setFormState] = React.useState({
    origin: {
      countryCode: '',
      name: '',
    },
    destination: {
      countryCode: '',
      name: '',
    },
    transitCountries: [],
    travelMode: 'international-flight',
    departureDate: '',
    arrivalDate: '',
    carrier: {
      name: '',
      iataCode: '',
    },
  })

  const [errors, setErrors] = React.useState({
    origin: '',
    destination: '',
    transit: '',
    general: '',
  })

  const handleOriginChange = (e) => {
    setFormState({
      ...formState,
      origin: {
        countryCode: e.target.value,
        name: e.target.options[e.target.selectedIndex].text,
      },
    })
  }

  const handleDestinationChange = (e) => {
    setFormState({
      ...formState,
      destination: {
        countryCode: e.target.value,
        name: e.target.options[e.target.selectedIndex].text,
      },
    })
  }

  const handleTransitAdd = (countryCode) => {
    setFormState({
      ...formState,
      transitCountries: [...formState.transitCountries, { countryCode }],
    })
  }

  const handleCarrierChange = (e) => {
    setFormState({
      ...formState,
      carrier: {
        name: e.target.value,
        iataCode: e.target.dataset.iata || '',
      },
    })
  }

  const handleSubmit = () => {
    // Validate form
    let hasErrors = false
    setErrors({
      origin: formState.origin.countryCode ? '' : 'Origin country is required',
      destination: formState.destination.countryCode ? '' : 'Destination country is required',
      transit: '',
      general: '',
    })

    if (!formState.origin.countryCode) hasErrors = true
    if (!formState.destination.countryCode) hasErrors = true

    if (hasErrors) return

    // Run route selection
    const result = selectRoute({
      origin: formState.origin,
      destination: formState.destination,
      transitCountries: formState.transitCountries,
      carrier: formState.carrier,
    })

    if (onRouteSelected) {
      onRouteSelected(result.journeySegment)
    }
  }

  // Compute available destination options (common destinations from India)
  const commonDestinations = [
    { value: 'IN', label: 'India' },
    { value: 'US', label: 'United States' },
    { value: 'GB', label: 'United Kingdom' },
    { value: 'AE', label: 'United Arab Emirates' },
    { value: 'CA', label: 'Canada' },
    { value: 'AU', label: 'Australia' },
    { value: 'DE', label: 'Germany' },
    { value: 'FR', label: 'France' },
    { value: 'SG', label: 'Singapore' },
    { value: 'MY', label: 'Malaysia' },
    { value: 'NP', label: 'Nepal' },
    { value: 'BT', label: 'Bhutan' },
  ]

  const commonTransitOptions = [
    { value: 'AE', label: 'UAE (Dubai)' },
    { value: 'QA', label: 'Qatar' },
    { value: 'BH', label: 'Bahrain' },
    { value: 'KW', label: 'Kuwait' },
    { value: 'EG', label: 'Egypt' },
    { value: 'FR', label: 'France' },
    { value: 'DE', label: 'Germany' },
  ]

  return (
    <div
      className="route-selector"
      aria-label="Route selection for medicine compliance checker"
    >
      <h2>Select Travel Route</h2>

      {formState.origin.countryCode && (
        <p>Origin: {formState.origin.name} ({formState.origin.countryCode})</p>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="origin-country">Origin Country</label>
          <select
            id="origin-country"
            onChange={handleOriginChange}
            required
          >
            <option value="">Select origin country</option>
            {commonDestinations.map((d) => (
              <option
                key={d.value}
                value={d.value}
                selected={formState.origin.countryCode === d.value}
              >
                {d.label}
              </option>
            ))}
          </select>
          {errors.origin && <p className="error">{errors.origin}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="destination-country">
            Destination Country
          </label>
          <select
            id="destination-country"
            onChange={handleDestinationChange}
            required
          >
            <option value="">Select destination country</option>
            {commonDestinations.map((d) => (
              <option
                key={d.value}
                value={d.value}
                selected={formState.destination.countryCode === d.value}
              >
                {d.label}
              </option>
            ))}
          </select>
          {errors.destination && <p className="error">{errors.destination}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="transit-countries">Transit Countries (optional)</label>
          <select
            id="transit-countries"
            multiple
          >
            <option value="">No transit</option>
            {commonTransitOptions.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <p className="hint">
            Hold Ctrl/Cmd to select multiple
          </p>
        </div>

        <div className="form-group">
          <label htmlFor="carrier">Carrier/Airline (optional)</label>
          <select
            id="carrier"
            onChange={handleCarrierChange}
          >
            <option value="">Select carrier</option>
            <option
              value="Emirates"
              data-iata="EK"
              selected={formState.carrier.name === 'Emirates'}
            >
              Emirates
            </option>
            <option
              value="Etihad"
              data-iata="EY"
              selected={formState.carrier.name === 'Etihad'}
            >
              Etihad
            </option>
            <option
              value="Qatar Airways"
              data-iata="QR"
              selected={formState.carrier.name === 'Qatar Airways'}
            >
              Qatar Airways
            </option>
            <option
              value="Air India"
              data-iata="AI"
              selected={formState.carrier.name === 'Air India'}
            >
              Air India
            </option>
            <option
              value="Lufthansa"
              data-iata="LH"
              selected={formState.carrier.name === 'Lufthansa'}
            >
              Lufthansa
            </option>
          </select>
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={
            !formState.origin.countryCode || !formState.destination.countryCode
          }
          ariaDisabled={
            !formState.origin.countryCode || !formState.destination.countryCode
          }
        >
          Continue to Medicine Check
        </button>
      </form>

      {formState.destination.countryCode && (
        <p>Selected destination: {formState.destination.name} ({formState.destination.countryCode})</p>
      )}
    </div>
  )
}