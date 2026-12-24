/**
 * @typedef {'GB'|'AE'|'IN'|'other'} Country
 * @typedef {'KL'|'MH'|'other'} State
 * @typedef {'resident'|'nri'|'oci'|'foreign'|'unknown'} Status
 * @typedef {'checked'|'unclear'|'conflict'} Evidence
 * @typedef {{status:Status,origin:Country,state:State,domain:keyof typeof domains,evidence:Evidence}} Intake
 * @typedef {{authority:string,url:string,effective:string,verified:string}} Source
 * @typedef {{id:string,label:string,text:string,source:string}} Comparison
 * @typedef {{title:string,detail:string,rows:Comparison[],refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.visit.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, url, effective = 'Not established') =>
  ({ authority, url, effective, verified: '2026-12-21' })

/** @type {Record<string, Source>} */
export const sources = {
  oci: source('Ministry of Home Affairs · OCI notification',
    'https://www.mea.gov.in/images/pdf/gazettenotificationonrightsofocicardholdersmarch042021.pdf', '2021-03-04'),
  visa: source('Government of India · Visa portal', 'https://indianvisaonline.gov.in/'),
  GB: source('High Commission of India, London · OCI guidance', 'https://www.hcilondon.gov.in/page/oci-frequently-asked-questions/'),
  AE: source('Consulate General of India, Dubai · Visa guidance', 'https://www.cgidubai.gov.in/new/page/indian-visa-services1/'),
  KL: source('Kerala eDistrict · Nativity certificate form',
    'https://edistrict.kerala.gov.in/ApplnForm/EDSRules-G.O.%28P%29No.24-2010-ITD-eDistrict-Notification.pdf#page=17'),
  MH: source('Maharashtra Aaple Sarkar · Domicile checklist',
    'https://aaplesarkar.mahaonline.gov.in/pdf/Fees%2C%20Procedure%2C%20Checklist_Domicile%20Certificate.pdf'),
  property: source('Reserve Bank of India · Property clarification',
    'https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=52995'),
  exam: source('JEE Advanced · 2026 information brochure §§6, 11',
    'https://jeeadv.ac.in/documents/IBEnglish_2026.pdf#page=16', '2026 exam only'),
  bank: source('Reserve Bank of India · Non-resident accounts',
    'https://www.rbi.org.in/commonman/Upload/English/FAQs/PDFs/Accountresidents16012025.pdf'),
  vote: source('Election Commission of India · Registration', 'https://www.eci.gov.in/faq/en/how-to-register/'),
  overseas: source('Election Commission of India · Overseas voters', 'https://www.eci.gov.in/Overseas-voters/'),
  schemes: source('Government of India · myScheme', 'https://www.myscheme.gov.in/faqs'),
  farmer: source('Agriculture Ministry · PM-KISAN revised operational guidelines',
    'https://www.pmkisan.gov.in/Documents/RevisedPM-KISANOperationalGuidelines%28English%29.pdf#page=3'),
  id: source('UIDAI · Aadhaar handbook', 'https://www.uidai.gov.in/images/LR_Aadhaar_Handbook_2026.pdf#page=7'),
}

const statuses = {
  resident: 'Indian citizen resident in India', nri: 'NRI · Indian citizen abroad',
  oci: 'OCI cardholder', foreign: 'Other foreign national',
}

// Each cell pairs its explanation with the authority for that specific domain.
const domains = {
  entry: {
    label: 'Entry and immigration',
    resident: ['Check Indian passport validity and return travel documents with the carrier and authorities.', 'visa'],
    nri: ['Confirm Indian passport validity before travel. Residence abroad alone does not put an Indian citizen in the foreign visa route.', 'bank'],
    oci: ['The OCI notification provides a lifelong multiple-entry visa. Check special permissions for restricted activities.', 'oci'],
    foreign: ['Check passport, visa or eVisa requirements and any nationality-specific exemption before travel.', 'visa'],
  },
  property: {
    label: 'Property',
    resident: ['Ask the local registrar about title checks and state registration requirements for this transaction.', 'property'],
    nri: ['RBI describes conditional acquisition and transfer without prior approval, excluding agricultural land, farmhouses and plantations from that general route.', 'property'],
    oci: ['RBI covers OCI holders under the conditional NRI route. Check land type, especially agricultural, farmhouse or plantation property.', 'property'],
    foreign: ['Do not assume the NRI or OCI route applies. Ask a FEMA specialist about residence, nationality and the transaction.', 'property'],
  },
  education: {
    label: 'Education',
    resident: ['JEE Advanced 2026 example · Indian nationals must meet the exam criteria. Check academic and seat requirements separately.', 'exam'],
    nri: ['For JEE Advanced 2026, check the Indian national criteria as an Indian citizen abroad. Ask other institutions about any separate NRI category.', 'exam'],
    oci: ['For JEE Advanced 2026, OCI cards obtained before 4 March 2021 allow a choice of foreign or Indian-equivalent application categories. Check §6 for your card date and the current year’s rules.', 'exam'],
    foreign: ['JEE Advanced 2026 allowed direct registration without JEE Main for foreign candidates meeting other criteria. Check the current course and year separately.', 'exam'],
  },
  finance: {
    label: 'Financial services',
    resident: ['Confirm resident account rules and whether a change in residence needs reporting to your bank.', 'bank'],
    nri: ['RBI lists NRIs among those who can open NRE accounts. Confirm FEMA residence and bank checks.', 'bank'],
    oci: ['Ask whether you meet RBI’s non-resident person-of-Indian-origin definition for an NRE account. Check residence and nationality restrictions.', 'bank'],
    foreign: ['Ask the bank whether a Non-Resident Ordinary account fits your purpose and nationality restrictions.', 'bank'],
  },
  voting: {
    label: 'Voting',
    resident: ['Check citizenship, age, ordinary residence and existing enrolment before using Form 6 for new general voter registration.', 'vote'],
    nri: ['Check Form 6A for eligible overseas Indian citizens without foreign citizenship. Confirm the Indian passport address and in-person voting procedure.', 'overseas'],
    oci: ['OCI status does not confer Indian citizenship. The Indian voter registration route requires citizenship.', 'vote'],
    foreign: ['Foreign nationals cannot register as Indian electors. Registration requires Indian citizenship.', 'vote'],
  },
  benefits: {
    label: 'Public benefits',
    resident: ['Use myScheme to identify the programme and check income, household and location criteria with its administrator.', 'schemes'],
    nri: ['Example only · PM-KISAN guidelines exclude NRI farmer families under the definition used there. Verify current criteria for each scheme.', 'farmer'],
    oci: ['Ask whether the scheme expressly covers OCI holders. Confirm citizenship and residence conditions separately.', 'schemes'],
    foreign: ['Check whether the scheme admits foreign residents and what proof it accepts. Request a decision from the administering office.', 'schemes'],
  },
  documents: {
    label: 'Local documentation',
    resident: ['UIDAI describes a residence test of at least 182 days in India in the preceding 12 months for resident enrolment.', 'id'],
    nri: ['For NRI Aadhaar enrolment, UIDAI requires an Indian passport and waives the 182-day residence test.', 'id'],
    oci: ['Check resident foreign national enrolment, time in India and OCI evidence with UIDAI. Do not assume the NRI waiver.', 'id'],
    foreign: ['Check the resident foreign national category and applicable passport, visa and residence evidence with UIDAI.', 'id'],
  },
}

export const fields = {
  domain: ['Service area', Object.fromEntries(Object.entries(domains).map(([id, item]) => [id, item.label]))],
  status: ['Your status', { ...statuses, unknown: 'Unsure' }],
  origin: ['Current location', { GB: 'UK · London', AE: 'UAE · Dubai', IN: 'India', other: 'Other or unsure' }],
  state: ['Indian state', { KL: 'Kerala', MH: 'Maharashtra', other: 'Other or unsure' }],
  evidence: ['Official instructions for your case', { checked: 'Consistent', unclear: 'Not checked or unclear', conflict: 'Conflicting' }],
}

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, options]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(options, input[name]))) return null
  const { status, domain, origin, state, evidence } = input
  const service = domains[domain]
  const rows = Object.entries(statuses).map(([id, label]) => {
    const [text, source] = service[id]
    return { id, label, text, source }
  })
  const refs = [...new Set(['oci', ...rows.map(row => row.source)])]
  if (origin === 'GB' || origin === 'AE') refs.push(origin)
  if (state !== 'other') refs.push(state)
  const stale = refs.some(id => {
    const age = now - Date.parse(catalog[id]?.verified)
    return !(age >= 0 && age < 90 * day)
  })
  const warnings = [
    stale && 'Source review overdue or date invalid. Recheck current official guidance.',
    status === 'unknown' && 'Confirm citizenship and service-specific residence before relying on a category.',
    origin === 'other' && 'Unsupported location. Check with your nearest Indian mission.',
    state === 'other' && 'Unsupported state. Ask the relevant state department for local rules.',
    evidence === 'conflict' && 'Conflicting instructions. Ask the authorities for written clarification.',
    evidence === 'unclear' && 'Your individual requirements remain unconfirmed.',
  ].filter(Boolean)
  const steps = []
  const links = []
  function add(text, id = '') {
    steps.push(text)
    links.push(id)
  }
  if (warnings.length) {
    add('Resolve the warnings with the competent authority before acting.')
  } else {
    add(service[status][0], service[status][1])
    if (origin === 'GB') add('London · Check the High Commission’s OCI guidance if relevant to travel or status changes.', origin)
    if (origin === 'AE') add('Dubai · Confirm visa or OCI travel instructions with the consulate before departure.', origin)
    add(state === 'KL' ? 'Kerala · If asked for nativity evidence, check Kerala eDistrict and confirm the current form.'
      : 'Maharashtra · If domicile evidence is requested, check the Aaple Sarkar age, nationality and domicile checklist.', state)
  }
  add('Ask the issuing office which evidence and dates apply. State certificates are separate from central status checks.')
  add('Confirm any private provider’s document policy separately. Seek professional advice for disputed status or property rights.')
  return {
    title: warnings.length ? 'Verification needed' : service.label,
    detail: stale ? 'Comparison paused until sources are reviewed.' : 'India-wide guidance · Each service uses its own eligibility tests.',
    rows: stale ? [] : rows, steps, links, warnings, refs,
  }
}

export function resume(raw, now = Date.now()) {
  const saved = JSON.parse(raw)
  const current = plan(saved?.input, now)
  if (!current || saved.version !== version || !Number.isSafeInteger(saved.time) ||
      now < saved.time || now - saved.time >= day ||
      !Array.isArray(saved.done) || saved.done.length !== plan(saved.input, saved.time)?.steps.length ||
      !saved.done.every(value => typeof value === 'boolean')) throw Error('Invalid or expired plan')
  const input = Object.fromEntries(Object.keys(fields).map(name => [name, saved.input[name]]))
  return { input, done: current.title === saved.title && current.steps.length === saved.done.length ? saved.done : [] }
}

export function timeline(input, result, done) {
  return [
    'India · Preparation only · v' + version,
    ...Object.entries(fields).map(([id, [label, choices]]) => label + ': ' + choices[input[id]]),
    result.title, ...result.warnings, result.detail,
    ...result.rows.map(row => row.label + " · " + row.text + " · " + sources[row.source].authority),
    ...result.steps.map((step, i) => (i + 1) + (done[i] ? '. [x] ' : '. [ ] ') + step),
    ...result.refs.map(id => {
      const s = sources[id]
      return s.authority + ' · effective: ' + s.effective + ' · verified: ' + s.verified + ' · ' + s.url
    }),
  ].join('\n')
}
