/**
 * @typedef {'GB'|'US'|'other'} Country
 * @typedef {'former'|'family'|'minor'|'spouse'|'passport'|'partner'|'details'|'unknown'} Status
 * @typedef {'ready'|'missing'|'conflict'} Evidence
 * @typedef {{origin:Country,status:Status,review:'none'|'history'|'service'|'exception'|'unknown',evidence:Evidence}} Intake
 * @typedef {{authority:string,url:string,effective:string,verified:string}} Source
 * @typedef {{title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.oci.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, url, effective = 'Not established') =>
  ({ authority, url, effective, verified: '2026-12-21' })

/** @type {Record<string, Source>} */
export const sources = {
  rules: source('Government of India · OCI eligibility FAQ', 'https://www.ociservices.gov.in/onlineOCI/onlineOCI/faq'),
  portal: source('Government of India · OCI Services', 'https://ociservices.gov.in/'),
  law: source('Ministry of Home Affairs · Citizenship Act §7A',
    'https://www.indiancitizenshiponline.nic.in/Documents/UserGuide/Citizenship_Act_1955_16042019.pdf', '1955-12-30 (Act commencement)'),
  status: source('Ministry of Home Affairs · OCI status',
    'https://www.mea.gov.in/images/pdf/gazettenotificationonrightsofocicardholdersmarch042021.pdf#page=4', '2021-03-04'),
  updates: source('Government of India · OCI Miscellaneous FAQs', 'https://www.ociservices.gov.in/onlineOCI/miscFAQs'),
  notice: source('Indian Consulate, Toronto · All-cardholder passport notice',
    'https://www.cgitoronto.gov.in/alert_detail/?alertid=378', 'Not stated · Notice dated 2026-10-21'),
  GB: source('High Commission of India, London · OCI FAQ', 'https://www.hcilondon.gov.in/page/oci-frequently-asked-questions/'),
  US: source('Indian Consulate, San Francisco · OCI applications', 'https://www.cgisf.gov.in/page/how-to-apply-for-oci/'),
  gro: source('UK General Register Office · England and Wales certificates',
    'https://www.gov.uk/order-copy-birth-death-marriage-certificate'),
  california: source('US CDC · California vital records', 'https://www.cdc.gov/nchs/w2w/California.htm'),
  london: source('High Commission of India, London · Passport surrender', 'https://www.hcilondon.gov.in/page/surrender-passport/'),
  sf: source('Indian Consulate, San Francisco · Surrender FAQ', 'https://www.cgisf.gov.in/page/faqs-on-renunciation-of-indian-citizenship/'),
}

export const fields = {
  origin: ['Application location and Indian mission', {
    GB: 'UK · London', US: 'USA · San Francisco', other: 'Other or uncertain',
  }],
  status: ['Application category or update', {
    former: 'Foreign citizen · Former Indian citizen', family: 'Foreign citizen · Indian ancestry',
    minor: 'Foreign citizen · Minor child', spouse: 'Foreign spouse of Indian citizen or OCI holder',
    passport: 'Existing OCI · New passport', partner: 'Spouse-based OCI · New passport',
    details: 'Existing OCI · Personal details changed', unknown: 'Indian citizen or status unclear',
  }],
  review: ['Any special circumstances?', {
    none: 'None known', history: 'Possible nationality exclusion', service: 'Military or police service',
    exception: 'Custody, marriage, citizenship or other complex change', unknown: 'Unsure or prefer private review',
  }],
  evidence: ['Evidence and official instructions', {
    ready: 'Available and consistent', missing: 'Missing or unclear', conflict: 'Conflicting',
  }],
}

const concerns = {
  history: 'Section 7A excludes current or former citizenship of Pakistan, Bangladesh or other notified countries for the applicant or either parent, grandparent or great-grandparent. Ask the mission to assess the facts.',
  service: 'The OCI FAQ restricts serving and retired foreign military or police personnel. Conscription exceptions depend on facts and category. Request an official assessment.',
  exception: 'Get individual mission and legal advice before proceeding, especially for custody, dissolution of marriage or changed nationality.',
  unknown: 'Ask the mission to review potential exceptions privately.',
}

const evidenceSteps = {
  former: 'Check prior Indian citizenship on or after 26 January 1950. Gather the former Indian passport and available cancellation, surrender or renunciation evidence.',
  family: 'Check whether a parent, grandparent or great-grandparent meets a Section 7A basis. Link every generation through birth records, name changes and the qualifying ancestor’s Indian evidence.',
  minor: 'Check the minor route through a qualifying parent or one or both Indian citizen parents. Prepare birth and parent citizenship records and confirm consent and custody evidence.',
  spouse: 'Check a registered marriage to an Indian citizen or OCI holder subsisting continuously for at least two years immediately before applying. Prepare the marriage certificate and spouse’s status evidence. Security clearance applies.',
}

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, options]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(options, input[name]))) return null
  const { origin, status, review, evidence } = input
  const update = ['passport', 'partner', 'details'].includes(status)
  const uk = origin === 'GB'
  const records = uk ? 'gro' : 'california'
  const surrender = uk ? 'london' : 'sf'
  const refs = ['rules', 'status', 'portal', 'updates']
  if (!update) refs.push('law')
  if (update && status !== 'details') refs.push('notice')
  if (origin !== 'other') {
    refs.push(origin)
    if (status === 'former') refs.push(surrender)
    if (['minor', 'family', 'spouse'].includes(status)) refs.push(records)
  }
  const stale = refs.some(id => {
    const age = now - Date.parse(catalog[id]?.verified)
    return !(age >= 0 && age < 90 * day)
  })
  const warnings = [
    stale && 'Source review overdue or date invalid. Check current official directions promptly.',
    origin === 'other' && 'Unsupported location. Identify the Indian mission responsible for your address.',
    status === 'unknown' && 'Confirm foreign citizenship and any unresolved Indian citizenship or surrender history before selecting a category.',
    review !== 'none' && (stale ? 'Seek individual review.' : concerns[review]),
    evidence === 'conflict' && 'Conflicting instructions. Request written clarification from the mission before relying on either version.',
    evidence === 'missing' && 'Confirm missing evidence and acceptable substitutes with the mission.',
  ].filter(Boolean)
  const steps = []
  const links = []
  function add(text, id = '') {
    steps.push(text)
    links.push(id)
  }
  if (warnings.length) {
    add('Ask the responsible mission about time-sensitive reporting obligations and the correct service.')
    add('Keep supporting records privately and consult a qualified nationality lawyer for disputed status.')
  } else {
    add('Status · OCI is a separate status for foreign nationals. It does not confer Indian citizenship.', 'status')
    if (update) {
      if (status === 'details') {
        add('Changed particulars · Select the relevant change in Miscellaneous Services. Check evidence for each change, such as address, occupation or name.', 'updates')
      } else {
        add('Passport update · Report every new passport regardless of age, including e-OCI. The all-cardholder notice specifies three months from issue.', 'notice')
        add('Use Miscellaneous Services for the new passport photo page and recent photograph. Check biometric arrangements from age 20. The portal describes a US$25 fee after three months from receipt. Confirm timing if issue and receipt differ.', 'updates')
        if (status === 'partner') add('For spouse-based registration, check the joint declaration that the marriage continues and the spouse’s current passport and OCI evidence where applicable.', 'updates')
      }
      add('Keep the acknowledgement and check that the updated record matches your documents. Confirm any further steps before travel.', 'portal')
    } else {
      add(evidenceSteps[status], 'rules')
      if (status === 'former') {
        add(uk ? 'London · Check the surrender certificate route after voluntary acquisition. Do not assume a parallel Section 8 declaration is needed.'
          : 'San Francisco · Confirm the consulate’s Renunciation/Surrender Certificate checklist for the last Indian passport.', surrender)
      } else {
        add(uk ? 'Local records · For events registered in England or Wales, check certificate copies with the General Register Office.'
          : 'Local records · For California events, check the vital records authority and certified copy options.', records)
      }
      add('Evidence · Check your current foreign passport, citizenship evidence, address proof and required originals against the official checklist.', 'rules')
      add('Application · Use the official OCI portal for registration. Keep the reference privately for status tracking.', 'portal')
    }
    add(uk ? 'London · Check the High Commission’s current service instructions and tracking links.'
      : 'San Francisco · The consulate identifies VFS as its service provider. Check whether your service needs a provider appointment.', origin)
    add('Provider logistics · Confirm delivery and fees separately. The Indian authority decides the application.')
    if (!update) add('After issue · Verify the card details. Revisit Miscellaneous Services for each new passport and changes to personal particulars.', 'updates')
  }
  return {
    title: warnings.length ? 'Official review needed' : update ? 'Update an existing OCI record' : 'Prepare a new OCI application',
    detail: warnings.length ? 'Resolve these points before relying on a standard checklist.' : fields.status[1][status],
    warnings, refs, steps, links,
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
    ...result.steps.map((step, i) => (i + 1) + (done[i] ? '. [x] ' : '. [ ] ') + step),
    ...result.refs.map(id => {
      const s = sources[id]
      return s.authority + ' · effective: ' + s.effective + ' · verified: ' + s.verified + ' · ' + s.url
    }),
  ].join('\n')
}
