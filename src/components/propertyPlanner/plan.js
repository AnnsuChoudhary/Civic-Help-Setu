/**
 * @typedef {'GB'|'AE'|'IN'|'other'} Country
 * @typedef {'KL'|'MH'|'other'} State
 * @typedef {'nri'|'citizen'|'oci'|'foreign'|'unknown'} Status
 * @typedef {{origin:Country,state:State,status:Status,issue:'fraud'|'occupation'|'tenancy'|'poa'|'mutation',records:'consistent'|'missing'|'conflict'}} Intake
 * @typedef {{authority:string,url:string,effective:string,verified:string}} Source
 * @typedef {{category:keyof typeof categories,date:string}} Evidence
 * @typedef {{title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const version = '1.0'
export const key = 'civic.property.v1'
const day = 86400000
const source = (authority, url, effective = 'Not established') =>
  ({ authority, url, effective, verified: '2026-12-21' })

/** @type {Record<string, Source>} */
export const sources = {
  civil: source('India Code · Specific Relief Act §§5–6, 31, 34, 36–39',
    'https://www.indiacode.nic.in/bitstream/123456789/1583/7/A1963-47.pdf', '1964-03-01 (Act)'),
  mission: source('Ministry of External Affairs · MADAD grievance limits',
    'https://portal2.madad.gov.in/AppConsular/images/Redressal_Grivences.pdf'),
  oci: source('Ministry of Home Affairs · OCI notification',
    'https://www.mea.gov.in/images/pdf/gazettenotificationonrightsofocicardholdersmarch042021.pdf#page=4', '2021-03-04'),
  GB: source('High Commission of India, London · Consular information',
    'https://www.hcilondon.gov.in/docs/157908810315790081071%20%281%29.pdf'),
  AE: source('Consulate General of India, Dubai · Attestation',
    'https://www.cgidubai.gov.in/page/attestation-services/'),
  KL: source('Kerala Registration Department · Sub-Registrars', 'https://registration.kerala.gov.in/en/contact/'),
  village: source('Kerala · Ente Bhoomi land records', 'https://entebhoomi.kerala.gov.in/citizen-guide/faq.html'),
  thuna: source('Kerala Police · THUNA', 'https://www.citizen.keralapolice.gov.in/'),
  MH: source('Maharashtra Registration Department · Pune offices',
    'https://igrmaharashtra.gov.in/pdf/documents/OfficesAddress/PUne.pdf'),
  land: source('Maharashtra · Mahabhumi', 'https://mahabhumi.gov.in/Mahabhumilink/MainDashboard/MainDashboard'),
  police: source('Maharashtra Police · Citizen services', 'https://citizen.mahapolice.gov.in/Citizen/mh/contactUs.aspx'),
}

export const fields = {
  status: ['Your status', { nri: 'NRI · Indian citizen abroad', citizen: 'Indian citizen resident in India',
    oci: 'OCI cardholder', foreign: 'Other foreign national', unknown: 'Unsure' }],
  origin: ['Current location', { GB: 'UK · London', AE: 'UAE · Dubai', IN: 'India', other: 'Other or unsure' }],
  state: ['Property location', { KL: 'Kerala', MH: 'Maharashtra · Pune', other: 'Other or unsure' }],
  issue: ['Main concern', { fraud: 'Suspected forged transfer', occupation: 'Disputed occupation',
    tenancy: 'Tenancy dispute', poa: 'Possible POA misuse', mutation: 'Land record discrepancy' }],
  records: ['Record comparison', { consistent: 'Reviewed', missing: 'Missing or not checked', conflict: 'Conflicting records or instructions' }],
}

export const categories = {
  deed: 'Title deed', charge: 'Encumbrance search', lease: 'Tenancy or rent record',
  poa: 'POA or revocation', mutation: 'Mutation entry', occupation: 'Occupation observed',
  discovery: 'Discrepancy discovered', complaint: 'Police complaint', court: 'Court notice or order',
}

const focus = {
  fraud: 'Compare the disputed transfer with earlier deeds, signatures and registration references. Record when you learned of it.',
  occupation: 'List possession history, permission to occupy, keys and notices. Preserve lawful observations without entering the premises.',
  tenancy: 'Organise the lease, rent receipts, deposit, renewals and notices. Ask a local tenancy lawyer about the correct forum.',
  poa: 'Compare the POA scope, execution date, transactions, revocation and delivery records. Ask counsel about urgent safeguards.',
  mutation: 'Compare the previous and changed entries against the deed. Ask for the underlying order and correction procedure.',
}
const identity = {
  nri: 'Ask counsel what Indian citizenship, overseas residence and representative evidence is needed.',
  citizen: 'Confirm your residence and whether you can obtain records directly or need an authorised representative.',
  oci: 'An OCI cardholder is a foreign national. Ask counsel to review OCI evidence and the acquisition history.',
  foreign: 'Request specialist review of nationality, acquisition permissions and ownership history before relying on a transfer.',
}

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, choices]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(choices, input[name]))) return null
  const { origin, state, status, issue, records } = input
  const refs = ['civil', 'mission']
  if (status === 'oci') refs.push('oci')
  if (origin === 'GB' || origin === 'AE') refs.push(origin)
  const kerala = state === 'KL'
  const land = kerala ? 'village' : 'land'
  const police = kerala ? 'thuna' : 'police'
  if (state !== 'other') refs.push(state, land, police)
  const warnings = [
    refs.some(id => {
      const age = now - Date.parse(catalog[id]?.verified)
      return !(age >= 0 && age < 90 * day)
    }) && 'Source review overdue or date invalid. Confirm current procedures directly.',
    status === 'unknown' && 'Ask counsel to confirm citizenship and residence.',
    origin === 'other' && 'Unsupported location. Confirm local document procedures independently.',
    state === 'other' && 'Unsupported property area. Identify its registry and land authority.',
    records === 'conflict' && 'Conflicting records or instructions. Keep both versions and seek written clarification.',
    records === 'missing' && 'Evidence incomplete. Identify gaps and request official copies.',
  ].filter(Boolean)
  const steps = []
  const links = []
  function add(text, id = '') {
    steps.push(text)
    links.push(id)
  }
  add(focus[issue])
  add('Preserve originals separately. Index title deeds, encumbrance records, leases, POAs and mutation entries where relevant.')
  if (warnings.length) {
    add('Ask a property lawyer and the relevant authorities to resolve these uncertainties before choosing a filing route.')
  } else {
    add(identity[status], status === 'oci' ? 'oci' : '')
    add(kerala ? 'Kerala · Ask the Sub-Registrar for certified deed copies and an encumbrance certificate covering the relevant period.'
      : 'Pune · Locate the registration office and ask for certified deed copies and the applicable registered transaction and charge search.', state)
    add(kerala ? 'Check Ente Bhoomi coverage and ask the Village Office about mutation (Pokkuvaravu) history.'
      : 'Check the Record of Rights on Mahabhumi and ask about mutation history and e-Hakk.', land)
    add('If you suspect forgery, threats or other criminal conduct, ask local police about reporting. Keep the acknowledgement and record follow-up separately.', police)
    add('Indian civil remedies · Ask counsel whether possession, cancellation of an instrument, a declaration or an injunction fits. Check deadlines immediately.', 'civil')
    if (origin !== 'IN') add(origin === 'GB'
      ? 'London · Ask the High Commission which POA or affidavit execution instructions apply before signing.'
      : 'Dubai · Confirm the consulate’s attestation category, identity evidence and appointment procedure.', origin)
    add('Private services · Verify the adviser’s credentials, scope, fees and document handling independently.')
  }
  add('Consular limits · An Indian mission cannot adjudicate title or order eviction. Refer the dispute to the appropriate Indian authorities.', 'mission')
  return {
    title: warnings.length ? 'Verify before proceeding' : fields.issue[1][issue],
    detail: 'Record observations separately from allegations. This checklist does not establish ownership or file a complaint.',
    refs, warnings, links, steps,
  }
}

export function validDate(date, now = Date.now()) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000')) return false
  const stamp = Date.parse(date)
  return stamp <= now && new Date(stamp).toISOString().slice(0, 10) === date
}

export function ordered(events) {
  return [...events].sort((a, b) => a.date.localeCompare(b.date))
}
export function resume(raw, now = Date.now()) {
  const saved = JSON.parse(raw)
  const current = plan(saved?.input, now)
  if (!current || !Array.isArray(saved.events) || saved.events.length > 100 ||
      !saved.events.every(e => typeof e?.category === "string" && Object.hasOwn(categories, e.category) && validDate(e.date, now)) || saved.version !== version || !Number.isSafeInteger(saved.time) ||
      now < saved.time || now - saved.time >= day ||
      !Array.isArray(saved.done) || saved.done.length !== plan(saved.input, saved.time)?.steps.length ||
      !saved.done.every(value => typeof value === 'boolean')) throw Error('Invalid or expired plan')
  const input = Object.fromEntries(Object.keys(fields).map(name => [name, saved.input[name]]))
  return { input, events: saved.events.map(({ category, date }) => ({ category, date })), done: current.title === saved.title && current.steps.length === saved.done.length ? saved.done : [] }
}

export function timeline(input, result, done, events) {
  return [
    'India · Preparation only · v' + version,
    ...Object.entries(fields).map(([id, [label, choices]]) => label + ': ' + choices[input[id]]),
    result.title, ...result.warnings, result.detail,
    "Evidence timeline", ...ordered(events).map(e => e.date + " · " + categories[e.category]), "Checklist",
    ...result.steps.map((step, i) => (i + 1) + (done[i] ? '. [x] ' : '. [ ] ') + step),
    ...result.refs.map(id => {
      const s = sources[id]
      return s.authority + ' · effective: ' + s.effective + ' · verified: ' + s.verified + ' · ' + s.url
    }),
  ].join('\n')
}
