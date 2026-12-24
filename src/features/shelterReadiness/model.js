export const attributes = ['stepFree', 'accessibleToilet', 'backupPower', 'communication', 'familyArea', 'serviceAnimals',
  'quietArea', 'visualAlerts', 'caregiverSpace', 'medicalSupport'];
export const transports = ['accessibleTransport', 'roadAccess', 'pickup'];
export const reportKinds = ['volunteer', 'unverified'];
export const reportReasons = ['featureMismatch', 'capacityUnclear', 'transportConcern', 'unsafeFacility'];
export const capacityStates = ['available', 'full', 'unknown'];
export const states = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'];
export const sources = {
  balasore: {
    authority: 'Balasore District Disaster Management Authority / OSDMA',
    title: 'Balasore District Disaster Management Plan 2025–26',
    url: 'https://www.osdma.org/wp-content/uploads/2019/05/BALASORE_DDMP_2025-26.pdf',
    period: '2025–26', checked: '2026-12-24',
    section: 'Bhogarai shelter table',
  },
};

// Only public facility names and coordinates from the district plan are retained.
// The plan does not verify current opening, accessibility or capacity.
const rows = [
  ['analia-nodal', 'Analia Govt. Nodal', 21.701453, 87.460745],
  ['analia-east', 'Analia East UGUP', 21.7006, 87.470763],
  ['simanta', 'Simanta High School', 21.701429, 87.460588],
  ['khedsahi', 'Khedsahi UGUP', 21.696257, 87.45911],
  ['barbatia', 'Barbatia Janardan High School', 21.686298, 87.326163],
];
export const facilities = rows.map(([id, name, lat, lon]) => ({
  id, name, lat, lon, state: 'Odisha', district: 'Balasore', source: 'balasore',
  attributes: {}, transport: {}, capacity: { state: 'unknown', observedAt: null, provenance: 'official' },
}));

export function capacityConfidence(capacity, now = Date.now()) {
  if (!capacity || !['available', 'full'].includes(capacity.state) || !capacity.observedAt) return 'unknown';
  const time = Date.parse(capacity.observedAt);
  if (!Number.isFinite(time) || time > now) return 'unknown';
  // This is a display caution, never an availability guarantee.
  return now - time > 60 * 60 * 1000 ? 'stale' : 'recentUnconfirmed';
}

export function checkFreshness(check, now = Date.now()) {
  const time = Date.parse(check?.capacity?.observedAt);
  if (!check?.authorityChecked || !Number.isFinite(time) || time > now) return 'unknown';
  return now - time > 3600000 ? 'stale' : 'recent';
}

export function filterFacilities({ state = '', district = '', required = [], includeUnknown = false } = {}) {
  if (required.some(key => !attributes.includes(key))) return [];
  return facilities.filter(f => (!state || f.state === state) && (!district || f.district === district) &&
    required.every(key => f.attributes[key] === true || (includeUnknown && f.attributes[key] == null)));
}

export function matchExplanation(facility, required) {
  const confirmed = required.filter(key => facility.attributes[key] === true);
  const unknown = required.filter(key => facility.attributes[key] == null);
  const unavailable = required.filter(key => facility.attributes[key] === false);
  return { confirmed, unknown, unavailable };
}

export function validReport(body) {
  return Boolean(body && Object.keys(body).every(k => ['facilityId', 'kind', 'reason', 'consent'].includes(k)) &&
    facilities.some(f => f.id === body.facilityId) && reportKinds.includes(body.kind) &&
    reportReasons.includes(body.reason) && body.consent === true);
}

export function printableSummary(list, required) {
  return ['Shelter readiness directory', 'Confirm availability, accessibility and transport with emergency authorities.',
    'Requested features: ' + (required.join(', ') || 'None selected'),
    ...list.flatMap(f => [f.name + ' · ' + f.district + ', ' + f.state,
      'Features: ' + attributes.map(key => key + ': ' + (f.attributes[key] == null ? 'unknown' : f.attributes[key] ? 'listed' : 'not listed')).join('; '),
      'Capacity: ' + capacityConfidence(f.capacity), sources[f.source].title + ' · checked ' + sources[f.source].checked,
      sources[f.source].url])].join('\n');
}

export function matchStatus(facility, required, confirmation, now = Date.now()) {
  const effective = { ...facility.attributes, ...(checkFreshness(confirmation, now) === 'recent' ? confirmation.attributes : {}) };
  const missing = required.filter(key => effective[key] !== true);
  const recent = confirmation?.authorityChecked === true &&
    capacityConfidence(confirmation.capacity, now) === 'recentUnconfirmed' &&
    confirmation.capacity.state === 'available';
  return { missing, readyForFollowUp: missing.length === 0 && Boolean(recent) };
}
