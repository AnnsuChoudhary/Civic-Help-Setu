/**
 * @typedef {'SG'|'GB'|'other'|'conflict'} Country
 * @typedef {'Singapore'|'United Kingdom · England'|'Other or unknown'|'Conflicting locations'} Jurisdiction
 * @typedef {'local'|'return'|'undecided'} Service
 * @typedef {{country:Country,service:Service,status:'confirmed'|'investigation'|'conflict'|'unknown'}} CaseInput
 * @typedef {'Singapore Civil Defence Force'|'NHS'|'UK Government'|'Singapore ICA'|'Singapore National Environment Agency'|'Indian Ministry of External Affairs'|'India Code'|'Indian Ministry of Health and Family Welfare'|'Air India Cargo'} Authority
 * @typedef {{authority:Authority,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,id:string}} Evidence
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.repatriation.v1'
export const version = '1.0'
const day = 86400000
const mea = 'Indian Ministry of External Affairs'
const source = (authority, name, url, effective = 'Effective date not established') => ({
  authority, name, url, effective, verified: '2026-12-22',
})

/** @type {Record<string,Source>} */
export const sources = {
  SG: source('Singapore Civil Defence Force', 'Emergency medical services', 'https://www.scdf.gov.sg/home/about-scdf/emergency-medical-services'),
  GB: source('NHS', 'Medical emergencies', 'https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/'),
  sgRegister: source('Singapore ICA', 'Digital death certificate', 'https://www.ica.gov.sg/information-and-e-services/birth-and-death/death/death-certificate'),
  gbRegister: source('UK Government', 'Register a death', 'https://www.gov.uk/after-a-death'),
  sgFuneral: source('Singapore National Environment Agency', 'Arranging a funeral', 'https://www.nea.gov.sg/our-services/after-death/post-death-matters/arranging-a-funeral'),
  gbFuneral: source('UK Government', 'Arrange the funeral', 'https://www.gov.uk/after-a-death/arrange-the-funeral'),
  mission: source(mea, 'MADAD consular assistance', 'https://www.madad.gov.in/madad/'),
  consent: source(mea, 'Death of Indians abroad', 'https://sansad.in/getFile/loksabhaquestions/annex/177/AS99.pdf?source=pqals', 'Reply dated 3 Dec 2021 · effective date not established'),
  india: source('India Code', 'Registration of Births and Deaths Act, section 20', 'https://www.indiacode.nic.in/bitstream/123456789/1682/3/a1969-18.pdf'),
  airport: source('Indian Ministry of Health and Family Welfare', 'eCARe public health clearance', 'https://ecare.mohfw.gov.in/Home/about_us'),
  cargo: source('Air India Cargo', 'Transporting human remains', 'https://cargo.airindia.com/content/cargo/in/en/personal-cargo/human-remains.html'),
}

export const fields = {
  country: ['Where did the death occur?', { SG: 'Singapore', GB: 'United Kingdom · England', other: 'Other or unknown', conflict: 'Conflicting locations' }],
  service: ['Family preference', { local: 'Local burial or cremation', return: 'Return the body to India by air', undecided: 'Still deciding' }],
  status: ['Local authority update', { confirmed: 'Release confirmed', investigation: 'Investigation or release pending', conflict: 'Instructions disagree', unknown: 'No update yet' }],
}

export function emergencyRefs(country) {
  return ['SG', 'GB'].includes(country) ? [country] : []
}

function fresh(record, now) {
  const age = now - Date.parse(record?.verified)
  return !!record?.verified && validDate(record.verified) && age >= 0 && age < 90 * day
}

export function safety(country, now = Date.now()) {
  if (!emergencyRefs(country).length) return 'If someone may still be alive and needs urgent help, seek emergency care where they are now.'
  if (!fresh(sources[country], now)) return 'Source review overdue. For immediate danger, seek emergency medical help locally.'
  return country === 'SG'
    ? 'For a medical emergency in Singapore, call 995 from Singapore.'
    : 'For a life-threatening emergency in England, call 999 from England.'
}

/** @param {CaseInput} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!input || Object.entries(fields).some(([id, [, choices]]) =>
    typeof input[id] !== 'string' || !Object.hasOwn(choices, input[id]))) return null
  const { country, service, status } = input
  const refs = emergencyRefs(country)
  const supported = refs.length > 0
  const warnings = []
  if (!supported) warnings.push(country === 'conflict'
    ? 'Conflicting locations. Confirm which authority has the record before using any local process.'
    : 'Local route unavailable. Ask the Indian mission which local authority to contact.')
  if (status === 'conflict') warnings.push('Instructions disagree. Keep both responses and request written clarification before booking.')
  else if (status !== 'confirmed') warnings.push('Release is unresolved. Check with the local authority before making arrangements.')
  /** @type {Evidence[]} */
  const tasks = [
    { text: 'Record the date of the hospital or local authority update.', id: '' },
    { text: 'Record the next family discussion or follow-up date. Keep identifying details separately.', id: '' },
  ]
  const add = (text, id) => {
    refs.push(id)
    if (fresh(catalog[id], now)) tasks.push({ text, id })
  }
  if (country === 'SG') add('Singapore · Once a doctor certifies the death online, registration is automatic. Check how the next of kin can obtain the digital death certificate.', 'sgRegister')
  if (country === 'GB') add('England · Check the register office instructions promptly. If a coroner is involved, ask which steps must wait.', 'gbRegister')
  add('Notify the Indian embassy or consulate responsible for the place of death. For consular assistance, review MADAD.', 'mission')
  add('Ask the mission who can authorise arrangements and what written family consent is needed for burial, cremation or transport.', 'consent')
  add('Indian records · Section 20 covers qualifying consular registrations. Ask the mission how to obtain the record and whether any further Indian registration step applies.', 'india')
  if (supported && status === 'confirmed') {
    if (service === 'local') add('Local funeral · Check burial or cremation permissions with the local authority and discuss arrangements with a funeral director.', country === 'SG' ? 'sgFuneral' : 'gbFuneral')
    if (service === 'return') {
      add('India arrival · Ask the funeral director to check eCARe clearance, including death, embalming and packaging certificates. Confirm departure permissions separately with local authorities.', 'airport')
      add('Carrier example · For Air India Cargo, check packaging, documents and the named receiver before booking. For another airline, obtain its own written acceptance conditions.', 'cargo')
    }
    if (service === 'undecided') tasks.push({ text: 'Compare written estimates for local arrangements and transport before choosing.', id: '' })
  }
  if (refs.some(id => !fresh(catalog[id], now))) warnings.push('Source review overdue or missing. Confirm current guidance with the issuer.')
  return {
    jurisdiction: fields.country[1][country], refs, warnings,
    title: fields.service[1][service] + ' · family checklist',
    detail: 'Local authorities control registration and release. The Indian mission handles consular records. Airport health officials decide clearance. Airlines decide carriage and providers confirm their services. Employers confirm any assistance separately.',
    steps: tasks.map(task => task.text), links: tasks.map(task => task.id),
  }
}

export function validDate(value) {
  if (value === '') return true
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function resume(raw, now = Date.now()) {
  const saved = JSON.parse(raw)
  const current = plan(saved?.input, now)
  const count = plan(saved?.input, saved?.time)?.steps.length
  if (!current || saved.version !== version || !Number.isSafeInteger(saved.time) ||
      now < saved.time || now - saved.time >= day ||
      !Array.isArray(saved.done) || saved.done.length !== count || !saved.done.every(v => typeof v === 'boolean') ||
      !Array.isArray(saved.dates) || saved.dates.length !== count || !saved.dates.every(validDate)) throw Error('Invalid or expired plan')
  const input = Object.fromEntries(Object.keys(fields).map(name => [name, saved.input[name]]))
  return { input, done: count === current.steps.length ? saved.done : [], dates: count === current.steps.length ? saved.dates : [] }
}

export function timeline(input, result, done, dates) {
  const entries = result.steps.map((step, i) => ({
    date: dates[i] || '', text: (done[i] ? '[x] ' : '[ ] ') + 'Task ' + (i + 1) + ' · ' + step,
  })).sort((a, b) => (a.date || 'z').localeCompare(b.date || 'z'))
  return [
    'Private checklist · v' + version,
    ...Object.entries(fields).map(([id, [label, choices]]) => label + ': ' + choices[input[id]]),
    result.title, ...result.warnings, result.detail,
    ...entries.map(entry => (entry.date || 'Undated') + ' · ' + entry.text),
    ...result.refs.map(id => {
      const s = sources[id]
      return s.authority + ' · ' + s.name + ' · effective: ' + s.effective + ' · verified: ' + s.verified + ' · ' + s.url
    }),
  ].join('\n')
}
