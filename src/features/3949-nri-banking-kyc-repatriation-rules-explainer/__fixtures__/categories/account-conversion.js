/**
 * Account Conversion Category Fixture
 * 
 * Represents the NRE/NRO/FNCR account conversion workflow step when residential
 * status changes.
 */

export const accountConversionCategory = {
  id: 'category_account_conversion',
  name: 'Account Conversion',
  scope: 'status-change',
  description: 'Account conversion between NRE, NRO, and FCNR types when residential status changes. Includes prompts from banks, documentation requirements, and repatriation rule updates.',
};