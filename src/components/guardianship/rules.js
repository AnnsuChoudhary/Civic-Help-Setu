import { INDIA_STATES_AND_UTS } from '../../data/samarthNavigatorData';

const national = {
  authority: 'The National Trust',
  jurisdiction: 'India',
  checked: '2026-12-23',
  status: 'active',
};
export const sources = {
  act: {
    ...national,
    authority: 'Parliament of India · India Code',
    title: 'National Trust Act 1999, sections 13–17',
    basis: 'Effective',
    date: '1999-12-30',
    url: 'https://www.indiacode.nic.in/bitstream/123456789/1951/1/a199944.pdf#page=9',
  },
  guide: {
    ...national,
    title: 'Legal guardianship guidance',
    basis: 'Updated',
    date: '2024-11-11',
    url: 'https://nationaltrust.nic.in/guardianship/',
  },
  faq: {
    ...national,
    title: 'Guardianship FAQs',
    basis: 'Updated',
    date: '2024-11-11',
    url: 'https://nationaltrust.nic.in/faqs-on-legal-guardianship/',
  },
  committee: {
    ...national,
    title: 'Local Level Committee procedure',
    basis: 'Updated',
    date: '2025-10-29',
    url: 'https://nationaltrust.nic.in/about-local-level-committee/',
  },
};
export const places = Object.fromEntries([
  ...INDIA_STATES_AND_UTS.map((p) => [p.code, p.name]),
  ['unsure', 'State or territory unclear'],
]);
export const areas = {
  same: 'Both residents in the same confirmed LLC area',
  different: 'Different areas or recent move',
  unsure: 'Committee area unknown',
};
export const roles = {
  parent: 'Parent',
  relative: 'Sibling or other relative',
  organisation: 'Registered organisation',
  other: 'Other or unsure',
  review: 'Review an existing appointment',
};
export const statuses = {
  active: 'Active reference',
  paused: 'Paused',
  expired: 'Expired',
  unavailable: 'Unavailable',
  unverified: 'Unverified',
};
const valid = (d) =>
  typeof d === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d;
export function status(s, now = Date.now()) {
  if (
    !s?.authority ||
    !s.jurisdiction ||
    !/^https:\/\/(nationaltrust\.nic\.in|www\.indiacode\.nic\.in)\//.test(s.url)
  )
    return 'unavailable';
  if (['expired', 'paused', 'unavailable'].includes(s.status)) return s.status;
  if (
    s.status !== 'active' ||
    !valid(s.date) ||
    !valid(s.checked) ||
    s.date > s.checked ||
    !Number.isFinite(now)
  )
    return 'unverified';
  const age = now - Date.parse(s.checked);
  return age < 0 || age >= 90 * 86400000 ? 'unverified' : 'active';
}

const applicants = {
  parent:
    'The Trust describes a joint parent application for support beyond age 18. If one parent is absent, ask the LLC which circumstances and evidence allow a single application.',
  relative:
    'The guidance sets conditions for siblings, including when both parents are absent. Other relatives should check that the earlier family routes do not apply. Ask what explanation and relationship evidence are needed.',
  organisation:
    'Confirm registration and whether family routes are unavailable. Section 14(2) includes a consent condition. Ask the LLC to resolve existing guardianship, missing consent or abandonment before applying.',
  other:
    'Your applicant route is unverified. Ask the LLC who may apply before preparing identity records.',
  review:
    'Locate the existing appointment order, its scope, conditions and any review date. Ask the issuing LLC how to request a change.',
};
const common = {
  scope: {
    id: 'scope',
    source: 'guide',
    title: 'Check the framework',
    text: 'This National Trust route covers autism, cerebral palsy, intellectual disability and multiple disabilities. The Act uses older terminology. Discuss the person’s preferences and what they can do independently. A disability label alone cannot establish the need for guardianship.',
  },
  need: {
    id: 'need',
    source: 'act',
    title: 'Define the support requested',
    text: 'Under section 14, the Local Level Committee (LLC) assesses whether a guardian is needed and for which purposes. Identify specific decisions where help is needed. The committee sets the guardian’s obligations.',
  },
  documents: {
    id: 'documents',
    source: 'guide',
    title: 'Prepare Form A and supporting evidence',
    text: 'Check proof of age, current residence and disability certification with the LLC. Confirm proposed guardian consent and residence evidence. If relevant, prepare care details and supporting property records. Ask about copies and original verification. The committee can request further information.',
  },
  apply: {
    id: 'apply',
    source: 'committee',
    title: 'Confirm how to submit',
    text: 'Check Form A with the LLC. Confirm the filing method and meeting arrangements before sending records. Ask for an acknowledgement and keep it privately.',
  },
  decision: {
    id: 'decision',
    source: 'guide',
    title: 'Prepare for the assessment',
    text: 'The LLC reviews supporting information, the need for assistance and the proposed guardian’s suitability. Ask how the person can participate accessibly. If appointed, check the Form B confirmation for the authorised responsibilities.',
  },
  duties: {
    id: 'duties',
    source: 'act',
    title: 'Read the limits and reporting duties',
    text: 'Follow the order for care, maintenance and property responsibilities. Do not assume unrestricted powers. Section 16 requires the guardian to give the appointing authority a property and liabilities inventory within six months of appointment and accounts within three months after each financial year closes.',
  },
  renewal: {
    id: 'renewal',
    source: 'faq',
    title: 'Check review or renewal',
    text: 'The Trust describes possible reconsideration by the LLC. No universal renewal interval is verified here. Check the order and ask the issuing LLC about review, expiry or changed circumstances. Seek qualified legal advice for disputes or court orders.',
  },
  removal: {
    id: 'removal',
    source: 'act',
    title: 'Raise a concern about a guardian',
    text: 'Section 17 allows a parent, relative or registered organisation to apply to the LLC for removal over abuse, neglect or misuse or neglect of property. The committee decides after considering the grounds. Ask for the prescribed process and keep the reference privately.',
  },
};
export function plan(place, area, role) {
  if (!Object.hasOwn(places, place) || !Object.hasOwn(areas, area) || !Object.hasOwn(roles, role))
    return null;
  const confirmed = area === 'same' && place !== 'unsure';
  const application = confirmed && ['parent', 'relative', 'organisation'].includes(role);
  const jurisdiction = {
    id: 'area',
    source: 'faq',
    title: 'Confirm the Local Level Committee',
    text:
      'The Trust Board defines each area, which may span several districts. Confirm residence for both the applicant and the person concerned. ' +
      (confirmed
        ? 'Check the current listing for ' +
          places[place] +
          ' and confirm the district with the committee.'
        : 'Jurisdiction unresolved. Ask the National Trust to confirm the correct LLC before filing. Do not rely on a previous address.'),
  };
  return [
    common.scope,
    common.need,
    jurisdiction,
    {
      id: 'role',
      source: role === 'review' ? 'faq' : 'guide',
      title: roles[role],
      text: applicants[role],
    },
    ...(application ? [common.documents, common.apply, common.decision] : []),
    common.duties,
    common.renewal,
    common.removal,
  ];
}
