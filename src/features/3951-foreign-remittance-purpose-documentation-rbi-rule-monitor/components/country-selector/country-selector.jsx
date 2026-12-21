/**
 * Country selector component for Foreign Remittance Purpose monitor (#3951)
 *
 * Allows users to select a destination country. Country-aware routing is applied
 * based on the selected country. Handles unsupported countries with explicit
 * unknown-rule flagging.
 *
 * Accessibility:
 * - Keyboard navigable
 * - ARIA labels provided
 * - Focus-visible states
 * - Responsive layout
 */

import { useState, useCallback } from 'react';
import { COUNTRY, COUNTRY_CODES } from '../../data/models/remittance-models';

const COUNTRIES = [
  { value: COUNTRY.INDIA, label: 'India', code: COUNTRY_CODES[COUNTRY.INDIA] },
  { value: COUNTRY.USA, label: 'United States', code: COUNTRY_CODES[COUNTRY.USA] },
  { value: COUNTRY.CANADA, label: 'Canada', code: COUNTRY_CODES[COUNTRY.CANADA] },
  { value: COUNTRY.UK, label: 'United Kingdom', code: COUNTRY_CODES[COUNTRY.UK] },
  { value: COUNTRY.UAE, label: 'United Arab Emirates', code: COUNTRY_CODES[COUNTRY.UAE] },
  { value: COUNTRY.AUSTRALIA, label: 'Australia', code: COUNTRY_CODES[COUNTRY.AUSTRALIA] },
  { value: COUNTRY.Singapore, label: 'Singapore', code: COUNTRY_CODES[COUNTRY.Singapore] },
  { value: COUNTRY.EU, label: 'European Union', code: COUNTRY_CODES[COUNTRY.EU] },
];

// Countries currently supported for detailed remittance guidance
const SUPPORTED_COUNTRIES = new Set([
  COUNTRY.INDIA,
  COUNTRY.USA,
  COUNTRY.CANADA,
  COUNTRY.UK,
  COUNTRY.UAE,
  COUNTRY.AUSTRALIA,
  COUNTRY.Singapore,
]);

export function useCountrySelector(initialCountry = COUNTRY.INDIA) {
  const [selectedCountry, setSelectedCountry] = useState(initialCountry);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [expandedTerm, setExpandedTerm] = useState(null);

  const handleCountrySelect = useCallback(
    (countryValue) => {
      setSelectedCountry(countryValue);
      setIsMenuOpen(false);
    },
    [setSelectedCountry]
  );

  const isCountrySupported = useCallback(
    (countryValue) => SUPPORTED_COUNTRIES.has(countryValue),
    [SUPPORTED_COUNTRIES]
  );

  const getCountryLabel = useCallback(
    (countryValue) => {
      const countryObj = COUNTRIES.find((c) => c.value === countryValue);
      return countryObj ? countryObj.label : countryValue;
    },
    []
  );

  return {
    selectedCountry,
    isMenuOpen,
    isCountrySupported,
    getCountryLabel,
    setSelectedCountry,
    setIsMenuOpen,
    setExpandedTerm,
    handleCountrySelect,
    supportedCountries: Array.from(SUPPORTED_COUNTRIES),
  };
}

function CountryList({ onSelect, isOpen, onClose }) {
  return (
    <ul
      role="listbox"
      aria-modal="true"
      aria-labelledby="country-selector-label"
      className="country-list"
      onMouseDown={(e) => e.preventDefault()}
    >
      {COUNTRIES.map((country) => {
        const isSupported = SUPPORTED_COUNTRIES.has(country.value);
        const className = isSupported
          ? 'country-item'
          : 'country-item country-item--unsupported';

        return (
          <li
            key={country.value}
            role="option"
            tabIndex={0}
            className={className}
            onClick={() => onSelect(country.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(country.value);
              }
            }}
          >
            <span className="country-item-code">{country.code}</span>
            <span className="country-item-label">{country.label}</span>
            {!isSupported && (
              <span className="country-item-badge">
                rule-flag-unsupported
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

CountryList.propTypes = {};

CountryList.defaultProps = {};

export default function CountrySelector({
  initialCountry = COUNTRY.INDIA,
  onCountryChange,
  showUnsupportedWarning = true,
}) {
  const {
    selectedCountry,
    isMenuOpen,
    isCountrySupported,
    getCountryLabel,
    setSelectedCountry,
    setIsMenuOpen,
    setExpandedTerm,
    handleCountrySelect,
    supportedCountries,
  } = useCountrySelector(initialCountry);

  const countryLabel = getCountryLabel(selectedCountry);
  const isSupported = isCountrySupported(selectedCountry);

  const handleToggle = useCallback(() => setIsMenuOpen(!isMenuOpen), [setIsMenuOpen]);

  if (!isSupported && showUnsupportedWarning) {
    return (
      <div className="country-selector unsupported">
        <button
          className="country-selector-button"
          onClick={handleToggle}
          aria-haspopup="listbox"
          aria-controls="country-listbox"
        >
          {countryLabel} <span className="unsupported-badge">⚠️ Rules not tracked</span>
        </button>
        <p className="unsupported-note">
          Official rule data for this country is not currently available in the system.
          Please consult your authorised dealer or the relevant regulatory authority
          directly for guidance on remittances to this destination.
        </p>
      </div>
    );
  }

  return (
    <div className="country-selector">
      <button
        className="country-selector-button"
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-controls="country-listbox"
        aria-expanded={isMenuOpen}
      >
        {countryLabel}
      </button>

      {isMenuOpen && (
        <div
          className="country-selector-dropdown"
          id="country-listbox"
          role="dialog"
          aria-label="Select destination country for remittance guidance"
        >
          <CountryList
            onSelect={handleCountrySelect}
            isOpen={isMenuOpen}
            onClose={setIsMenuOpen}
          />
          {supportedCountries.length > 0 && (
            <p className="country-selector-note">
              Supported countries for detailed guidance: {supportedCountries.join(', ')}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
