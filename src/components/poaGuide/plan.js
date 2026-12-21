/**
 * @typedef {'GB'|'AE'|'other'} Country
 * @typedef {'KL'|'MH'|'other'} State
 * @typedef {'nri'|'citizen'|'oci'|'foreign'|'unknown'} Status
 * @typedef {'checked'|'unknown'|'conflict'} Evidence
 * @typedef {{origin:Country, state:State, status:Status, purpose:'property'|'admin'|'revoke', evidence:Evidence}} Intake
 * @typedef {{authority:string, url:string, effective:string, verified:string}} Source
 * @typedef {{title:string, detail:string, warnings:string[], steps:string[], refs:string[], links:string[]}} Workflow
 */
export const key = 'civic.poa.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, url, effective = 'Not established') =>
  ({ authority, url, effective, verified: '2026-12-21' })

/** @type {Record<string, Source>} */
export const sources = {
  law: source('India Code · Registration Act §§32–33',
    'https://www.indiacode.nic.in/bitstream/123456789/5753/1/indian_registration_act_1908_searchable.pdf#page=13', '1909-01-01 (Act)'),
  agency: source('India Code · Contract Act §§201–208',
    'https://www.indiacode.nic.in/bitstream/123456789/2187/2/A187209.pdf#page=45', '1872-09-01 (Act)'),
  status: source('Indian Ministry of Home Affairs · OCI notification',
    'https://www.mea.gov.in/images/pdf/gazettenotificationonrightsofocicardholdersmarch042021.pdf#page=4', '2021-03-04'),
  GB: source('High Commission of India, London · In-person execution',
    'https://www.hcilondon.gov.in/docs/157908810315790081071%20%281%29.pdf'),
  postal: source('High Commission of India, London · Postal guidance',
    'https://www.hcilondon.gov.in/docs/1622016728LINK1_1.Postal%20Application%20for%20Execution%20of%20Power%20of%20Attorney.pdf'),
  uk: source('UK Legalisation Office · Apostilles', 'https://www.gov.uk/get-document-legalised'),
  AE: source('Consulate General of India, Dubai · Attestation',
    'https://www.cgidubai.gov.in/page/attestation-services/'),
  registry: source('Kerala Registration Department · Sub-Registrar directory',
    'https://registration.kerala.gov.in/en/contact/'),
  KL: source('Kerala High Court · C.P. Ashok Kumar, hosted by Kerala Registration Department',
    'https://registration.kerala.gov.in/wp-content/uploads/2021/04/WPC-31900-of-2018-Power-of-attorney-on-notarized.pdf',
    '2013-09-30 (§17 amendment discussed in 2018 judgment)'),
  stamp: source('India Code · Maharashtra Stamp Act §§18, 31 and Article 48',
    'https://www.indiacode.nic.in/bitstream/123456789/22026/1/the_maharashtra_stamp_act%2C_1958.pdf'),
  MH: source('Maharashtra Registration and Stamps · Pune office directory',
    'https://igrmaharashtra.gov.in/pdf/documents/OfficesAddress/PUne.pdf'),
}

export const fields = {
  status: ['Principal’s status', {
    nri: 'NRI · Indian citizen living abroad', citizen: 'Indian citizen usually resident in India',
    oci: 'OCI cardholder', foreign: 'Other foreign national', unknown: 'Not sure',
  }],
  origin: ['Signing location', { GB: 'UK · London', AE: 'UAE · Dubai', other: 'Other or unsure' }],
  state: ['Place of use in India', { KL: 'Kerala', MH: 'Maharashtra · Pune', other: 'Other or unsure' }],
  purpose: ['Purpose', { property: 'Property matter', admin: 'Banking or administration', revoke: 'Revoke existing authority' }],
  evidence: ['Official instructions for this case', {
    checked: 'Checked and consistent', unknown: 'Not confirmed', conflict: 'Conflicting',
  }],
}

const identity = {
  nri: 'Ask which Indian passport and overseas residence evidence the mission accepts.',
  citizen: 'Confirm how ordinary residence affects authentication. Signing during a trip alone does not establish overseas residence.',
  oci: 'An OCI cardholder is a foreign national. Check the foreign passport and OCI evidence with the mission.',
  foreign: 'Ask the mission about foreign-national identity checks, prior local authentication and service eligibility.',
}

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, options]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(options, input[name]))) return null
  const { origin, state, status, evidence, purpose } = input
  const revoke = purpose === 'revoke'
  const refs = ['agency', 'law']
  if (status === 'oci') refs.push('status')
  if (origin !== 'other') refs.push(origin)
  if (origin === 'GB') refs.push('postal', 'uk')
  if (state !== 'other') refs.push(state)
  if (state === 'MH') refs.push('stamp')
  if (state === 'KL') refs.push('registry')
  const stale = refs.some(id => {
    const age = now - Date.parse(catalog[id]?.verified)
    return !(age >= 0 && age < 90 * day)
  })
  const warnings = [
    stale && 'Source review overdue or date invalid. Recheck current official guidance.',
    status === 'unknown' && 'Confirm citizenship and residence with qualified counsel.',
    origin === 'other' && 'Unsupported signing location. Identify the responsible Indian mission.',
    state === 'other' && 'Unsupported Indian jurisdiction. Ask the relevant state registration department.',
    evidence === 'unknown' && 'Confirm the current procedure with both offices before signing.',
    evidence === 'conflict' && 'Conflicting instructions. Ask both authorities for written clarification before proceeding.',
  ].filter(Boolean)
  const steps = []
  const links = []
  function add(text, id = '') {
    steps.push(text)
    links.push(id)
  }
  if (warnings.length) {
    add('Ask a qualified Indian lawyer to check the proposed powers, deadlines and unresolved issues.')
    add('Confirm identity, execution, duty and registration requirements before relying on any document.')
  } else {
    if (revoke) {
      add('Take the existing instrument and a record of actions already taken to counsel. Check any agent interest, partial exercise and limits on revocation before acting.', 'agency')
    } else {
      add(purpose === 'property'
        ? 'Ask a property lawyer which acts can be delegated. Identify the property, transaction and limits on signing or receiving money.'
        : 'List the exact administrative tasks, financial limits and expiry. Ask the recipient which tasks can be delegated.')
      add('Draft with counsel. Identify principal and agent, define limits on delegation, duration and cancellation, and remove blank spaces.')
    }
    add(identity[status], status === 'oci' ? 'status' : status === 'citizen' ? 'law' : origin)
    if (!revoke) {
      add('Central law · For presentation through an agent under §32, §33(1)(c) lists a notary public and Indian consul among authenticators when the principal resides outside India. Ask which provision applies to your role.', 'law')
    }
    if (origin === 'GB') {
      add('London · Confirm whether the mission accepts this instrument in person or by post. The published checklists differ. Verify the channel before signing.', 'GB')
      add('If postal service is confirmed, check the two-witness and passport-copy instructions, including extra authentication for non-Indian nationals.', 'postal')
      add('If the recipient requests an apostille, ask the UK Legalisation Office about a POA certified by a UK solicitor or notary. Confirm any separate Indian requirements.', 'uk')
    } else {
      add('Dubai · Check the consulate’s POA and nationality-specific attestation instructions. Confirm appointment, originals, witness attendance and when to sign.', 'AE')
    }
    add('Keep execution and first receipt records for India and the state. Ask promptly about duty, deadlines and adjudication.', state === 'MH' ? 'stamp' : state)
    if (state === 'KL') {
      add(purpose === 'property'
        ? 'Kerala · Ask the Sub-Registrar to check §17(1)(g), including the relationship exception for certain property powers, and the current Article 44 duty category.'
        : 'Kerala · Ask the Sub-Registrar which stamp category and registration rules cover this instrument. Do not assume property exceptions apply.', state)
    } else {
      add('Maharashtra §18 · A chargeable instrument executed only outside the state may be stamped within three months of first receipt in Maharashtra. Check applicability, §31 adjudication and the Article 48 POA category with the Collector immediately.', 'stamp')
      add('Pune · Locate the jurisdictional Joint District Registrar and Collector of Stamps. Confirm the current assessment procedure and correct Sub-Registrar for registration.', state)
    }
    add('Check registration of this instrument and any underlying transaction separately. Ask about identity evidence, originals and presentation formalities.', state === 'KL' ? 'registry' : state)
    add('Private recipient · Confirm any bank or provider forms and verification policy separately from statutory requirements.')
    add(revoke
      ? 'Agree notice to the agent and affected third parties with counsel. Check recording requirements and retain delivery evidence. Do not assume immediate cancellation.'
      : 'Plan for revocation. Ask counsel about limits on cancellation and notice to the agent and anyone relying on the authority.', 'agency')
  }
  return {
    title: warnings.length ? 'Pause for verification' : fields.purpose[1][purpose],
    detail: warnings.length ? 'Resolve these questions before signing, paying or relying on the power.'
      : fields.origin[1][origin] + ' → ' + fields.state[1][state] + ' · Confirm each stage separately.',
    warnings, refs, steps, links,
  }
}

export function resume(raw, now = Date.now()) {
  const saved = JSON.parse(raw)
  const current = plan(saved?.input, now)
  if (!current || saved.version !== version || !Number.isSafeInteger(saved.time) ||
      now < saved.time || now - saved.time >= 7 * day ||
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
