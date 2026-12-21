/**
 * # Country Selector Component (#3951)
 *
 * Allows users to select their destination country for remittance guidance.
 * Provides responsive layout and keyboard support.
 * Handles offline and unsupported-country states.
 */

import { Country, ResidencyStatus } from '../../data/models/remittance-models.js';
import { getApplicableDestinationSources } from '../../data/routing.js';

/**
 * Renders the country selector UI component
 */
export function CountrySelector({
  value,
  onChange,
  disabled = false,
  showUnsupportedWarning = true,
}) {
  const countries = Object.values(Country);

  const handleChange = (event) => {
    const selectedCode = event.target.value;
    onChange(selectedCode);
  };

  return /*html*/`
    <div class="country-selector ${disabled ? 'disabled' : ''}" 
         role="combobox"
         aria-label="Select destination country"
         aria-disabled="${disabled}">
      <select
        value="${value || ''}"
        onChange="${handleChange}"
        ${disabled ? 'disabled' : ''}
        aria-label="Select destination country"
      >
        <option value="" ${value === '' || value === undefined ? 'selected' : ''}>
          -- Select Destination Country --
        </option>
        ${countries
          .map(
            (country) /*html*/`
          <option
            value="${country.code}"
            ${value === country.code ? 'selected' : ''}
          >
            ${country.name} (${country.code})
          </option>
        `
          )
          .join('')}
      </select>

      ${showUnsupportedWarning && !value
        ? /*html*/`
          <div class="unsupported-warning" role="alert">
            <span>Warning: No specific regulations found for unselected country.</span>
            <br/>
            <span>Please select your destination country for purpose-specific guidance.</span>
          </div>
        `
        : ''}
    </div>
  `;
}

/**
 * Renders country selector with pre-selected value and warning state
 */
export function CountrySelectorWithWarning({
  value,
  onChange,
  isCountrySupported = true,
}) {
  const disabled = !isCountrySupported;

  if (!value || disabled) {
    return /*html*/`
      <div class="country-selector ${disabled ? 'disabled' : ''}" 
           role="combobox"
           aria-label="Select destination country"
           aria-disabled="${disabled}">
        <select
          value="${value || ''}"
          onChange="${(e) => onChange(e.target.value)}"
          ${disabled ? 'disabled' : ''}
          aria-label="Select destination country"
        >
          <option value="" ${!value ? 'selected' : ''}>
            -- Select Destination Country --
          </option>
          ${Object.values(Country)
            .map(
              (country) /*html*/`
            <option
              value="${country.code}"
              ${value === country.code ? 'selected' : ''}
            >
              ${country.name} (${country.code})
            </option>
          `
            )
            .join('')}
        </select>

        ${!isCountrySupported
          ? /*html*/`
          <div class="unsupported-warning" role="alert">
            <span>No regulations available for selected country purpose combination.</span>
            <br/>
            <span>General RBI LRS guidelines may apply. Consult your bank for details.</span>
          </div>
          `
          : ''}
      </div>
    `;
  }

  // Country is selected and supported
  return /*html*/`
    <div class="country-selector" role="combobox" aria-label="Select destination country">
      <select
        value="${value}"
        onChange="${(e) => onChange(e.target.value)}"
        aria-label="Select destination country"
      >
        <option value="" ${value === '' ? 'selected' : ''}>
          -- Select Destination Country --
        </option>
        ${Object.values(Country)
          .map(
            (country) /*html*/`
          <option
            value="${country.code}"
            ${value === country.code ? 'selected' : ''}
          >
            ${country.name} (${country.code})
          </option>
        `
          )
          .join('')}
      </select>
    </div>
  `;
}