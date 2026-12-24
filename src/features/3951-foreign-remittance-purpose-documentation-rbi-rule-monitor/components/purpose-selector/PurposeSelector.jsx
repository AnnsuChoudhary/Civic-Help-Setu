/**
 * # Purpose Selector Component (#3951)
 *
 * Allows users to select the remittance purpose/category.
 * Maps to RBI LRS categories and provides purpose-specific guidance.
 * Provides accessible form with keyboard support.
 */

import { RemittancePurpose, ResidencyStatus } from '../../data/models/remittance-models.js';

/**
 * Renders the purpose selector UI component
 */
export function PurposeSelector({
  value,
  onChange,
  residency,
  showUnsupportedWarning = true,
}) {
  const purposes = Object.values(RemittancePurpose);

  const handleChange = (event) => {
    const selectedPurpose = event.target.value;
    onChange(selectedPurpose);
  };

  return /*html*/`
    <div class="purpose-selector ${residency === ResidencyStatus.NRI ? 'nri-mode' : ''}"
         role="radiogroup"
         aria-label="Select remittance purpose">
      ${purposes
        .map(
          (purpose) /*html*/`
        <label class="purpose-option"
          role="radio"
          aria-label="${getPurposeLabel(purpose)}"
          tabindex="0"
          onClick="${(e) => handleChange(e)}"
          onKeyDown="${(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleChange(e);
            }
          }"
        >
          <input
            type="radio"
            name="remittance-purpose"
            value="${purpose}"
            ${value === purpose ? 'checked' : ''}
            style="position: absolute; left: -9999px; clip: rect(0 0 0 0); width: 1px; height: 1px;"
          />
          ${getPurposeLabel(purpose)}
        </label>
      `
        )
        .join('')}
    </div>

    ${showUnsupportedWarning && !value
      ? /*html*/`
      <div class="unsupported-warning" role="alert">
        <span>Please select a remittance purpose to receive scoped guidance.</span>
      </div>
      `
      : ''}
  `;
}

/**
 * Returns a plain-language label for a remittance purpose
 */
function getPurposeLabel(purpose) {
  const labels = {
    education: 'Education (tuition fees, school fees)',
    family_maintenance: 'Family maintenance (supporting family abroad)',
    medical_expenses: 'Medical expenses (treatment, hospitalization)',
    gift: 'Gift (money as gift to family or friends)',
    business: 'Business (business-related transactions)',
    investment: 'Investment (stocks, securities, property)',
    employment_compensation: 'Employment compensation (salary, bonuses)',
    pension: 'Pension (retirement pension)',
    personal: 'Personal (general personal transfers)',
  };
  return labels[purpose] || purpose;
}

/**
 * Renders purpose selector with residency context
 */
export function PurposeSelectorWithResidency({
  value,
  onChange,
  residency,
}) {
  const isNRI = residency === ResidencyStatus.NRI;

  return /*html*/`
    <div class="purpose-selector ${isNRI ? 'nri-mode' : ''}"
         role="radiogroup"
         aria-label="Select remittance purpose">
      ${Object.values(RemittancePurpose)
        .map(
          (purpose) /*html*/`
        <label class="purpose-option ${isNRI ? 'nri-option' : ''}"
          role="radio"
          aria-label="${getPurposeLabel(purpose)}"
          tabindex="0"
          onClick="${(e) => onChange(purpose)}"
          onKeyDown="${(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onChange(purpose);
            }
          }">
            <input
              type="radio"
              name="remittance-purpose"
              value="${purpose}"
              ${value === purpose ? 'checked' : ''}
              style="position: absolute; left: -9999px; clip: rect(0 0 0 0); width: 1px; height: 1px;"
            />
            ${getPurposeLabel(purpose)}
          </label>
      `
        )
        .join('')}
    </div>
  `;
}