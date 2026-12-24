// Publication dates refer to the issuing department's index, not application windows.
const authority = 'Department of Empowerment of Persons with Disabilities (DEPwD)';
const metadata = { authority, jurisdiction: 'India', checked: '2026-12-23', status: 'active' };
export const sources = {
  cbfe: {
    ...metadata,
    title: 'Creation of Barrier-Free Environment (CBFE) guidelines',
    published: '2026-10-05',
    url: 'https://cdnbbsr.s3waas.gov.in/s3e58aea67b01fa747687f038dfde066f6/uploads/2023/10/20261005886812827.pdf',
    index: 'https://depwd.gov.in/en/creation-of-barrier-free-environment/',
  },
  agp: {
    ...metadata,
    title: 'Awareness Generation and Publicity (AGP) guidelines',
    published: '2026-10-13',
    url: 'https://depwd.gov.in/en/awareness-generation-in-service-training/',
  },
  app: {
    ...metadata,
    authority: 'Ministry of Social Justice and Empowerment · PIB',
    title: 'Sugamya Bharat App launch',
    published: '2025-10-11',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2177876&lang=1&reg=3',
  },
};

export const jurisdictions = {
  central: 'Central government',
  state: 'State government',
  ut: 'Union territory',
  unknown: 'Ownership unclear or other',
};
export const audiences = {
  citizen: 'Check or report a public project',
  agency: 'Prepare an institutional proposal',
  other: 'Check a private or individual request',
};
export const statuses = {
  active: 'Active reference',
  expired: 'Expired',
  paused: 'Paused',
  unavailable: 'Unavailable',
  unverified: 'Unverified',
};
const day = (d) =>
  typeof d === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d;
const official = (url) => /^https:\/\/(?:cdnbbsr\.s3waas|depwd|www\.pib)\.gov\.in\//.test(url);
export function statusOf(s, now = Date.now()) {
  if (!s || !official(s.url) || !s.authority || !s.jurisdiction) return 'unavailable';
  if (['paused', 'expired', 'unavailable'].includes(s.status)) return s.status;
  if (
    s.status !== 'active' ||
    !day(s.published) ||
    !day(s.checked) ||
    s.checked < s.published ||
    Date.parse(s.checked) > now ||
    !Number.isFinite(now) ||
    (s.until != null && !day(s.until))
  )
    return 'unverified';
  if (s.until && new Date(now + 330 * 60000).toISOString().slice(0, 10) > s.until) return 'expired';
  return now - Date.parse(s.checked) >= 90 * 86400000 ? 'unverified' : 'active';
}

const rules = [
  {
    id: 'scope',
    source: 'cbfe',
    page: 3,
    title: 'What SIPDA supports',
    text: 'The Scheme for Implementation of the Rights of Persons with Disabilities Act (SIPDA) supports accessibility projects through implementing bodies. Its CBFE component covers changes to existing public buildings and facilities, transport interfaces and public digital services. This route offers no individual cash award.',
  },
  {
    id: 'transition',
    source: 'cbfe',
    page: 3,
    title: 'Earlier Accessible India projects',
    text: 'The Accessible India Campaign was folded into CBFE on 31 March 2024. For projects approved before then, check the conditions in the original sanction, the official funding approval.',
  },
  {
    id: 'awareness',
    source: 'agp',
    title: 'Awareness and training',
    text: 'DEPwD lists separate guidance for awareness campaigns, publicity and in-service training. Use the revised AGP guidance for awareness proposals. The building checklist below concerns CBFE.',
  },
  {
    id: 'bodies',
    source: 'cbfe',
    page: 4,
    title: 'Who can implement work?',
    text: 'Section 3 lists government agencies and public institutions, including government schools, universities and hospitals. It also covers specified sports, cultural and heritage facilities. A public place of worship needs State or statutory sponsorship, clear ownership and maintenance arrangements, and work limited to public access areas.',
  },
  {
    id: 'ownership',
    source: 'cbfe',
    page: 5,
    title: 'Check the public asset',
    text: 'Check government ownership, substantial government funding of an autonomous owner, statutory management of a public asset or a government-funded public service institution. Document ownership or lawful possession. Confirm the facility and agency meet all conditions before applying.',
  },
  {
    id: 'proposal',
    audience: 'agency',
    source: 'cbfe',
    page: 5,
    title: 'Prepare the proposal',
    text: 'Start with an accessibility audit. Describe each barrier, the accessible design, costs, drawings and maintenance plan in a detailed project report. Check for duplicate funding. Obtain the agency head and qualified engineering sign-off required by section 4.',
  },
  {
    id: 'form',
    audience: 'agency',
    source: 'cbfe',
    page: 6,
    title: 'Find the application',
    text: 'Use Annexure B for project details and Annexure C for the new or ongoing project form. Confirm the current submission channel and any invitation with DEPwD before sending documents.',
  },
  {
    id: 'approval',
    audience: 'agency',
    source: 'cbfe',
    page: 8,
    title: 'How approval works',
    text: 'DEPwD checks the administrative department recommendation, eligibility, ownership and technical documents. It may return gaps or inspect the site. The Project Screening Committee may recommend changes, further review or rejection. Recommended proposals proceed to financial consultation. A recommendation does not guarantee funding.',
  },
  {
    id: 'monitor',
    source: 'cbfe',
    page: 9,
    title: 'How to check a funded work',
    text: 'The implementing agency keeps records, reports progress, submits utilisation certificates and maintains the work. Ask it for the sanction reference, approved site and features, work order and latest progress or completion record. Compare those with the facility. A directory entry alone cannot confirm funding or completion.',
  },
  {
    id: 'report',
    source: 'app',
    title: 'Report an unfinished or unusable feature',
    text: 'The Sugamya Bharat App has a grievance option for inaccessible infrastructure and services. Describe the public site, date, expected feature and what blocks access. Avoid personal details and identifiable photos. Keep the acknowledgement privately and follow up with the implementing agency.',
  },
];
const routing = {
  central:
    'Ask the responsible ministry, central office or statutory body to confirm its administrative department.',
  state:
    'Ask the state department responsible for the facility to identify its implementing agency.',
  ut: 'Ask the Union territory administration which department manages the project.',
  unknown:
    'The responsible public agency is unclear. Check the owner and funding records before choosing a route.',
};
export function selectRules(jurisdiction, audience, records = rules) {
  if (!Object.hasOwn(jurisdictions, jurisdiction) || !Object.hasOwn(audiences, audience))
    return null;
  const proposal = audience === 'agency' && jurisdiction !== 'unknown';
  return records
    .filter((r) => !r.audience || (proposal && r.audience === 'agency'))
    .map((r) =>
      r.id === 'bodies'
        ? {
            ...r,
            text: [
              r.text,
              routing[jurisdiction],
              audience === 'other'
                ? 'An individual or private request alone does not establish an eligible implementing body. Confirm the public sponsor with DEPwD.'
                : '',
            ].join(' '),
          }
        : r,
    );
}
