// Public source checks are independent of a facility's live availability.
const checked = '2026-12-24';
const kerala = 'Kerala Animal Husbandry Department';
const ahd = 'https://ahd.kerala.gov.in/en/';
const roster = 'https://ahd.kerala.gov.in/images/pdf/profile_2020.pdf#page=72';
const mobile = ahd + 'mobile-veterinary-unit/';
const delhi = 'Delhi Development Department';
const unknown = 'Not published here. Confirm with the provider.';

export const places = {
  surguja: 'Chhattisgarh · Surguja',
  tis: 'Delhi · Tis Hazari',
  ghitorni: 'Delhi · Ghitorni',
  kollam: 'Kerala · Kollam',
  kottayam: 'Kerala · Kottayam',
  alappuzha: 'Kerala · Alappuzha',
};
export const observations = {
  welfare: 'Animal welfare concern',
  illness: 'Unusual illness observed',
  access: 'Service or access issue',
  listing: 'Listing needs verification',
};

export function validObservation(body) {
  return body && typeof body === 'object' && !Array.isArray(body) &&
    Object.keys(body).length === 2 &&
    typeof body.place === 'string' && Object.hasOwn(places, body.place) &&
    typeof body.kind === 'string' && Object.hasOwn(observations, body.kind);
}

function source(authority, url, reviewDays = 90) {
  return { authority, url, checked, reviewDays, accessUnconfirmed: authority === kerala };
}

export function needsReview(record, now = Date.now()) {
  const age = Math.floor((now - Date.parse(record.checked + 'T00:00:00Z')) / 86400000);
  return !Number.isFinite(age) || age < 0 || age >= record.reviewDays;
}

const services = [
  {
    name: 'Government Veterinary Hospital, Zorawar Singh Marg',
    type: 'Hospital', place: 'tis', scope: 'Emergency veterinary care for animals and birds.',
    hours: '24 hours, every day', referral: unknown,
    source: source(delhi, 'https://development.delhi.gov.in/development/24-x-7-emergency-services-veterinary-hospital-tis-hazari'),
  },
  {
    name: 'Veterinary Dispensary, Ghitorni', place: 'ghitorni', type: 'Dispensary',
    scope: 'Directory listing only. Confirm treatments and species accepted.',
    hours: unknown, referral: unknown,
    source: source(delhi, 'https://development.delhi.gov.in/sites/default/files/inline-files/directory_of_officers_and_employees.pdf#page=4'),
  },
  ...[
    ['Hospital', 'Veterinary Hospital, Anchalummoodu'],
    ['Dispensary', 'Veterinary Dispensary, Kannettil'],
  ].map(([type, name]) => ({
    type, name, place: 'kollam', scope: 'Older government roster. Current operation and treatments unverified.',
    hours: unknown, referral: unknown, source: source(kerala, roster),
  })),
  {
    name: 'District Veterinary Centre, Kottayam', type: 'District centre', place: 'kottayam',
    scope: 'District veterinary care. Check the district directory for facilities and species covered.',
    hours: unknown, referral: unknown, source: source(kerala, ahd + 'kottayam/'),
  },
  {
    name: 'Kerala mobile veterinary units', type: 'Mobile unit', place: 'kerala',
    scope: 'Field care for livestock farmers. Confirm charges and whether your animal is covered.',
    hours: 'Dispatch times unverified', referral: 'Request a unit through the state call centre on 1962.',
    source: source(kerala, mobile),
  },
  {
    name: '1962 · Kerala livestock call centre', type: 'Helpline', place: 'kerala',
    scope: 'Toll-free coordination for mobile veterinary services. Response time is not guaranteed.',
    hours: '24 hours, every day', referral: 'Call 1962 directly to ask about service in your area.',
    source: source(kerala, mobile),
  },
];

export const types = [...new Set(services.map(item => item.type))];
export function findServices(place, type) {
  return services.filter(item =>
    (!type || item.type === type) &&
    (!place || item.place === place || (item.place === 'kerala' && places[place]?.startsWith('Kerala ·'))));
}

export const notices = [
  {
    places: ['surguja'], date: '2026-12-03', title: 'Surguja · Sakalo, Ambikapur',
    kind: 'district', status: 'Official district notice',
    summary: 'The district published an avian influenza zone declaration following a positive finding. Confirm any changes with the district before acting.',
    source: source('Surguja District Administration', 'https://surguja.gov.in/en/document/following-an-investigation-into-avian-influenza-a-positive-report-has-been-received-consequently-the-area-within-a-1-kilometer-radius-of-the-government-poultry-farm-in-sakalo-ambikapur-is-declare/', 7),
  },
  {
    places: ['kollam'], date: '2026-12-22', title: 'Kollam · Chadayamangalam',
    kind: 'broadcast', status: 'Public broadcaster report',
    summary: 'Akashvani reported laboratory confirmation of avian influenza. A district order has not been verified here.',
    source: source('Akashvani News', 'https://newsonair.gov.in/bird-flu-confirmed-in-kollam-district-of-keralam/', 7),
  },
  {
    places: ['alappuzha', 'kottayam'], date: '2021-01-06', title: 'Alappuzha and Kottayam',
    kind: 'archive', status: 'Archived government confirmation',
    summary: 'The ministry reported avian influenza in ducks in January 2021. This archive cannot establish current conditions.',
    source: source('Ministry of Health and Family Welfare via PIB', 'https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1686569&lang=2&reg=48', 7),
  },
];

export const welfareSource = source('Animal Welfare Board of India · police handbook',
  'https://awbi.gov.in/uploads/regulations/174073569382IO_HandBook_compressed.pdf#page=9');
export const vaccineSource = source('Chandigarh Animal Husbandry Department · Form A',
  'https://chandigarh.gov.in/sites/default/files/documents/citizen_charter_ahus.pdf#page=27');
export const checklist = [
  'Compare the animal description with your certificate.',
  'Check the vaccination date, disease and validity period.',
  'Check the vaccine type, batch details and expiry date.',
  'Check the veterinarian’s certification and registration details.',
  'Ask your vet which records and follow-up dates apply to your animal.',
];
