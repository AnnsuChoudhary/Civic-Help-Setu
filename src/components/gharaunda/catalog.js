import {
  INDIA_STATES_AND_UTS,
  evaluateSamarthRecord,
  STATUS_LABELS,
} from '../../services/samarthNavigatorService';
import { parseDay } from '../../services/issue2346ResearchFellowshipService';

const checked = '2026-12-23';
export const scheme = {
  issuingAuthority: 'The National Trust',
  jurisdiction: 'India',
  status: 'active',
  officialSourceUrl: 'https://nationaltrust.nic.in/gharaunda-scheme/',
  publicationDate: '2026-01-16',
  dateLabel: 'Updated',
  lastVerifiedDate: checked,
};
export const register = 'https://thenationaltrust.in/content/centre-sanctioned-list.php';
export const release = 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2042009&lang=2&reg=48';
export const states = Object.fromEntries(INDIA_STATES_AND_UTS.map((p) => [p.code, p.name]));
function centre(row, state, locality, name) {
  return {
    row,
    state,
    locality,
    name,
    jurisdiction: locality + ', ' + states[state],
    issuingAuthority: 'Ministry of Social Justice and Empowerment · PIB',
    officialSourceUrl:
      'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2024/aug/doc202486366201.pdf#page=' +
      (row <= 5 ? 2 : row <= 13 ? 3 : 4),
    publicationDate: '2024-08-06',
    dateLabel: 'Published',
    lastVerifiedDate: checked,
    status: 'active',
    registration: 'unverified',
    vacancy: 'unverified',
  };
}
// Only the standalone Gharaunda table. Do not import the adjacent merged scheme.
export const centres = [
  centre(1, 'AP', 'Kakinada', 'Uma Educational & Technical Society'),
  centre(2, 'AP', 'Annamayya', 'VELUGU'),
  centre(3, 'DL', 'Okhla Road', 'Cheshire Home India Delhi Unit'),
  centre(4, 'JK', 'Jammu', 'Swami VivekaNand Educational Trust'),
  centre(
    5,
    'KA',
    'Bangalore',
    'Karnataka Parents’ Association of Citizens with Intellectual and Developmental Disabilities · KPACIDD',
  ),
  centre(6, 'MP', 'Betul', 'Jai Narayan Sarvodaya Vidhyalaya Samiti, Karajgaon'),
  centre(7, 'MP', 'Bhopal', 'Jigyasa Samaj Kalyan Sewa Samiti'),
  centre(8, 'MP', 'Betul', 'MaaSavasan Mahila Mandal'),
  centre(9, 'MP', 'Indore', 'Nishaktjan Aadhar Welfare Society'),
  centre(10, 'MH', 'Latur', 'Sanvedana Project, RSS Jankalyan Samiti (Maharashtra Prant) Pune'),
  centre(11, 'OD', 'Cuttack', 'Dr. Braja Vihari Mohanty Memorial Mentally Retarded Benefit Trust'),
  centre(12, 'OD', 'Keonjhar', 'SADBHABANA Keonjhar, Odisha'),
  centre(13, 'OD', 'Balasore', 'Sri Sri Jadimahal Youth Club'),
  centre(14, 'PY', 'Ariyankuppam', 'Integrated Rehabilitation & Development Centre · IRDC'),
  centre(15, 'TG', 'Hyderabad', 'Swayamkrushi'),
  centre(16, 'UP', 'Amethi', 'Gramin Pragati Sansthan · GPS Gharaunda Kendra'),
  centre(17, 'UP', 'Sultanpur', 'Rural Informative & Social Harmony Academy'),
  centre(18, 'UP', 'Sant Kabir Nagar', 'Swami Vivekanand Shiksha Evam Samaj Kalyan Samiti'),
  centre(19, 'UT', 'Dehradun', 'Raphael Ryder Cheshire International Centre'),
  centre(20, 'WB', 'Birbhum', 'Rampurhat Spastics and Handicapped Society'),
];
export const labels = {
  ...STATUS_LABELS,
  awaiting_verification: 'Unverified',
  active: 'Active reference',
};
export function status(record, now = new Date()) {
  if (
    !record?.jurisdiction ||
    !/^https:\/\/(?:nationaltrust\.nic\.in|static\.pib\.gov\.in)\//.test(record.officialSourceUrl)
  )
    return 'unavailable';
  if (!parseDay(record.publicationDate) || record.publicationDate > record.lastVerifiedDate)
    return 'awaiting_verification';
  return evaluateSamarthRecord(record, now).displayStatus;
}
export function filter(state, locality, records = centres) {
  if (
    !Array.isArray(records) ||
    typeof state !== 'string' ||
    typeof locality !== 'string' ||
    (state && !Object.hasOwn(states, state)) ||
    (locality && !records.some((r) => r.state === state && r.locality === locality))
  )
    return null;
  return records.filter(
    (r) => (!state || r.state === state) && (!locality || r.locality === locality),
  );
}
export const ageOptions = {
  over: 'Over 18',
  boundary: 'Exactly 18',
  under: 'Under 18',
  unknown: 'Unsure or prefer not to say',
};
export function guidance(age) {
  if (!Object.hasOwn(ageOptions, age)) return null;
  if (age === 'boundary')
    return 'The eligibility section says over 18, while a document note mentions age 18. Confirm the boundary with the National Trust before applying.';
  if (age === 'under')
    return 'This is an adult scheme. Ask the Trust about age-appropriate alternatives.';
  if (age === 'over')
    return 'This matches the published age wording only. The centre must still assess needs and verify documents.';
  return 'Confirm the age criterion directly. No date of birth is needed here.';
}
export const steps = [
  [
    'Check the support model',
    'Gharaunda offers long-term group living with basic medical support and vocational activities. The scheme lists autism, cerebral palsy, intellectual disability and multiple disabilities under the National Trust Act. Its eligibility section specifies people over 18.',
  ],
  [
    'Confirm a place before visiting',
    'Check the registered centres list under Gharaunda. Ask the organisation to confirm current registration, a dated vacancy or waiting-list update, accessibility, care needs and a visit time. A published batch size of 20 is a planning figure, never a vacancy count.',
  ],
  [
    'Discuss the assessment',
    'The centre arranges an individual assessment with a therapist or counsellor. Ask how the adult can participate and which supports are available. For abandonment, orphanhood or family crisis, ask how the organisation coordinates certification with district officials.',
  ],
  [
    'Prepare documents privately',
    'Confirm the enrolment form, birth or age proof, disability certificate, parent or guardian ID and any applicable income or below-poverty-line evidence. Check the legal guardianship certificate when parents are not the guardians. Ask which originals and copies to bring.',
  ],
  [
    'Check the costs in writing',
    'Paid places above the low-income group are based on agreed terms. Ask about any application charge, monthly costs, exclusions and funding assessment. The Trust page shows ₹5,000 and ₹10,000 in separate monthly reimbursement tables. These are funding figures for organisations. Neither establishes a resident fee. Confirm the applicable terms directly.',
  ],
  [
    'Confirm the decision',
    'Ask for the enrolment ID card or receipt after successful verification and enrolment. Ask about Niramaya health insurance separately. No admission, funding or insurance outcome is guaranteed.',
  ],
];
export const reasons = [
  'Outdated listing',
  'Inaccessible information',
  'Physical access concern',
  'Incorrect location',
];
export function report(row, reason) {
  const r = centres.find((c) => c.row === row);
  if (!r || !reasons.includes(reason)) throw Error('Invalid report');
  return [
    'Please verify this Gharaunda listing.',
    reason,
    r.name,
    r.jurisdiction,
    'Annexure row ' + r.row,
    r.officialSourceUrl,
    'Published ' + r.publicationDate,
    'Checked ' + r.lastVerifiedDate,
  ].join('\n');
}
