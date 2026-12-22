/**
 * @typedef {'AE'|'SG'|'other'|'conflict'} Country
 * @typedef {'United Arab Emirates'|'Singapore'|'Other or unknown'|'Conflicting destinations'} Jurisdiction
 * @typedef {'Indian Ministry of External Affairs'|'UAE Government'|'Singapore Ministry of Manpower'} Authority
 * @typedef {'match'|'unknown'|'conflict'} Finding
 * @typedef {{country:Country,agent:Finding|'direct'|'disputed',employer:Finding,offer:Finding|'visit',fees:Finding|'none'}} CaseInput
 * @typedef {{authority:Authority,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,id:string}} Evidence
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.jobVerification.v1'
export const version = '1.0'
const day = 86400000
const india = 'Indian Ministry of External Affairs'
const source = (authority, name, url, effective = 'Effective date not stated') => ({
  authority, name, url, effective, verified: '2026-12-22',
})

/** @type {Record<string,Source>} */
export const sources = {
  safety: source(india, 'Recruitment advisory', 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=1985025', 'Published 11 Dec 2023 · effective date not stated'),
  portal: source(india, 'eMigrate', 'https://emigrate.gov.in/'),
  faq: source(india, 'Overseas employment FAQ', 'https://mea.gov.in/Images/attach/18_FAQs.pdf'),
  AE: source('UAE Government', 'Labour and visa fraud precautions', 'https://u.ae/en/information-and-services/visa-and-emirates-id/Visa-information/tips-to-avoid-labour-and-visa-fraud'),
  SG: source('Singapore Ministry of Manpower', 'Check work pass and application status', 'https://www.mom.gov.sg/eservices/services/check-work-pass-and-application-status'),
}

export const fields = {
  country: ['Where will you work?', { AE: 'United Arab Emirates', SG: 'Singapore', other: 'Other or unknown', conflict: 'Conflicting destinations' }],
  agent: ['Indian recruiting agent', { match: 'Active record matches', unknown: 'Record unverified', conflict: 'Details differ', direct: 'Direct employer offer', disputed: 'Official sources disagree' }],
  employer: ['Independent employer confirmation', { match: 'Employer confirmed the job', unknown: 'No confirmation yet', conflict: 'Details differ' }],
  offer: ['Offer compared with contract', { match: 'Terms match', unknown: 'Missing or unclear terms', conflict: 'Terms changed', visit: 'Asked to work on a visit visa' }],
  fees: ['Recruitment payment', { match: 'Itemised and checked', unknown: 'Amount or payee unclear', conflict: 'Pressure or unexpected payee', none: 'No fee requested' }],
}

function fresh(record, now) {
  const age = now - Date.parse(record?.verified)
  return !!record?.verified && validDate(record.verified) && age >= 0 && age < 90 * day
}

export function safety(now = Date.now()) {
  return fresh(sources.safety, now)
    ? 'Under pressure to pay? Pause. Check the agent independently before sending money. A chat message alone cannot establish who is recruiting you.'
    : 'Source review overdue. Confirm the latest safety advice directly with the ministry.'
}

/** @param {CaseInput} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!input || Object.entries(fields).some(([id, [, choices]]) =>
    typeof input[id] !== 'string' || !Object.hasOwn(choices, input[id]))) return null
  const { country, agent, employer, offer, fees } = input
  const local = country === 'AE' || country === 'SG'
  const refs = ['safety', 'portal', 'faq', ...(local ? [country] : [])]
  const warnings = []
  if (!local) warnings.push(country === 'conflict'
    ? 'Conflicting destinations. Resolve the work location in writing before using local rules.'
    : 'Destination guidance unavailable. Confirm work permission with the relevant local authority.')
  if (agent === 'disputed') warnings.push('Conflicting official records. Keep copies of both and ask the Indian ministry to resolve the agent status before proceeding.')
  if (agent === 'unknown' || agent === 'conflict') warnings.push('Agent identity unresolved. A copied licence number can be misleading.')
  if (employer !== 'match') warnings.push('Employer or job unconfirmed. Obtain independent confirmation.')
  if (offer === 'visit') warnings.push('Work permission unclear. Check with the destination authority before travelling.')
  else if (offer !== 'match') warnings.push('Contract terms unresolved. Request a corrected written offer.')
  if (fees === 'conflict' || fees === 'unknown') warnings.push('Payment risk. Resolve the payee and charges before paying.')

  /** @type {Evidence[]} */
  const tasks = []
  const add = (text, id = '') => tasks.push({ text, id })
  if (refs.some(id => !fresh(catalog[id], now))) {
    warnings.push('Source review overdue or missing. Check current official guidance before relying on any record.')
    add('Record when you obtained updated guidance.')
  } else {
    if (agent === 'disputed') add('Record the dates of both official responses. Leave agent status unresolved.', 'portal')
    else if (agent === 'direct') add('Direct hire · Check the employer record where available and ask the ministry which recruitment procedures apply.', 'portal')
    else {
      add('India · Find the list of active recruiting agents on eMigrate. Compare the licence number, legal name, office and contact details.', 'portal')
      add('Use the registered contact to confirm who sent the offer and whether they represent the agency.', 'safety')
    }
    add('Employer · Use an independently obtained contact to confirm the company, worksite, role and promised salary.', 'faq')
    add('Private terms · Compare the offer and final contract for currency, deductions, hours, housing, travel and cancellation terms. Keep both versions privately.', 'faq')
    if (fees !== 'none') add('India · Check current agent service charge limits with the ministry. Compare the itemised amount and payee. Keep a receipt for any payment.', 'safety')
    if (country === 'AE') add('UAE · For jobs covered by MoHRE, verify the offer reference with the ministry. A tourist or visit visa does not authorise work.', country)
    if (country === 'SG') add('Singapore · Check application status with the Ministry of Manpower. Compare available job and salary details with the offer and query differences before departure.', country)
    add('Keep a dated record of replies and unresolved questions somewhere private.')
  }
  return {
    jurisdiction: fields.country[1][country], refs, warnings,
    title: warnings.length ? 'Pause and resolve open questions' : 'Review your evidence',
    detail: 'India’s ministry handles agent registration. Destination authorities decide work permission. An employer confirms its own offer. If sources disagree, pause and ask the responsible authority for written clarification.',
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
