//
// Major cities with Indian diplomatic missions and relevant safety planning support.
// Each city maps to a country and has relevant safety services and organisations.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3955
//

/**
 * Cities with Indian diplomatic missions and safety planning support.
 * Cities are organised by country code.
 */
export const INDIAN_TRAVEL_CITIES = Object.freeze({
  in: Object.freeze([
    { id: 'delhi', label: 'Delhi', hasSafetyInfo: true, riskPriority: 1, relevantRisks: ['scam', 'harassment'] },
    { id: 'mumbai', label: 'Mumbai', hasSafetyInfo: true, riskPriority: 2, relevantRisks: ['scam', 'theft'] },
    { id: 'bangalore', label: 'Bangalore', hasSafetyInfo: true, riskPriority: 1, relevantRisks: ['scam'] },
    { id: 'chennai', label: 'Chennai', hasSafetyInfo: true, riskPriority: 1, relevantRisks: ['harassment'] },
    { id: 'kolkata', label: 'Kolkata', hasSafetyInfo: true, riskPriority: 2, relevantRisks: ['scam', 'harassment'] },
    { id: 'hyderabad', label: 'Hyderabad', hasSafetyInfo: true, riskPriority: 1, relevantRisks: ['scam'] },
    { id: 'pune', label: 'Pune', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
    { id: 'ahmedabad', label: 'Ahmedabad', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
  ]),
  us: Object.freeze([
    { id: 'new_york', label: 'New York', hasSafetyInfo: true, riskPriority: 1, relevantRisks: ['scam'] },
    { id: 'nj', label: 'New Jersey', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
    { id: 'ca', label: 'California', hasSafetyInfo: true, riskPriority: 1, relevantRisks: ['theft'] },
    { id: 'tx', label: 'Texas', hasSafetyInfo: true, riskPriority: 1, relevantRisks: ['scam'] },
    { id: 'il', label: 'Illinois', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
    { id: 'wa', label: 'Washington', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
    { id: 'ga', label: 'Georgia', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
  ]),
  ca: Object.freeze([
    { id: 'toronto', label: 'Toronto', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
    { id: 'vancouver', label: 'Vancouver', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
    { id: 'montreal', label: 'Montreal', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
  ]),
  uk: Object.freeze([
    { id: 'london', label: 'London', hasSafetyInfo: true, riskPriority: 1, relevantRisks: ['scam'] },
    { id: 'birmingham', label: 'Birmingham', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
    { id: 'manchester', label: 'Manchester', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
  ]),
  uae: Object.freeze([
    { id: 'dubai', label: 'Dubai', hasSafetyInfo: true, riskPriority: 2, relevantRisks: ['scam', 'harassment'] },
    { id: 'abu_dhabi', label: 'Abu Dhabi', hasSafetyInfo: true, riskPriority: 2, relevantRisks: ['scam'] },
    { id: 'sharjah', label: 'Sharjah', hasSafetyInfo: true, riskPriority: 2, relevantRisks: ['harassment'] },
  ]),
  sg: Object.freeze([
    { id: 'singapore', label: 'Singapore', hasSafetyInfo: true, riskPriority: 1, relevantRisks: ['scam'] },
  ),
  de: Object.freeze([
    { id: 'berlin', label: 'Berlin', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
    { id: 'munich', label: 'Munich', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
  ]),
  fr: Object.freeze([
    { id: 'paris', label: 'Paris', hasSafetyInfo: true, riskPriority: 1, relevantRisks: ['scam'] },
    { id: 'lyon', label: 'Lyon', hasSafetyInfo: true, riskPriority: 1, relevantRisks: [] },
  ]),
})

/**
 * Fallback city when location is unknown or unsupported.
 */
export const UNKNOWN_CITY: City = {
  id: 'unknown',
  name: 'Unknown Location',
  countryCode: '',
  hasSafetyInfo: false,
  riskPriority: 5,
  relevantRisks: ['all'],
}