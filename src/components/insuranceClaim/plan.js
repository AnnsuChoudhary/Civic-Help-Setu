/**
 * @typedef {'US'|'GB'|'other'} Country
 * @typedef {'India'|'Other'|'Unknown'} Jurisdiction
 * @typedef {'medical'|'baggage'|'theft'|'delay'|'other'} Service
 * @typedef {{origin:Country,category:Service,policy:'indian'|'foreign'|'unknown',stage:'prepare'|'dispute'|'conflict'}} Claim
 * @typedef {{authority:string,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,id:string}} Evidence
 * @typedef {{date:string,event:string,channel:string}} LogEntry
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.insuranceClaim.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, name, url) => ({
  authority, name, url, effective: 'Effective date not established', verified: '2026-12-22',
})

/** @type {Record<string,Source>} */
export const sources = {
  US: source('National 911 Program', 'Emergency assistance', 'https://www.911.gov/calling-911/frequently-asked-questions/'),
  GB: source('NHS', 'Life-threatening emergencies', 'https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/'),
  police: source('UK Government', 'Police reporting', 'https://www.gov.uk/contact-police'),
  GBbag: source('UK Civil Aviation Authority', 'Baggage reporting', 'https://www.caa.co.uk/air-passengers/about-your-trip/baggage/lost-delayed-or-damaged-baggage/'),
  USbag: source('US Department of Transportation', 'Mishandled baggage', 'https://www.transportation.gov/lost-delayed-or-damaged-baggage'),
  india: source('IRDAI', 'Bima Bharosa grievance guidance', 'https://bimabharosa.irdai.gov.in/Home/FAQ'),
  cio: source('Council for Insurance Ombudsmen', 'Complaint conditions under the 2017 Rules as amended', 'https://www.cioins.co.in/Complaint/Online'),
}

export const fields = {
  origin: ['Incident country', { US: 'United States', GB: 'United Kingdom', other: 'Other or unknown' }],
  category: ['Incident', { medical: 'Medical care', baggage: 'Lost or delayed baggage', theft: 'Theft', delay: 'Trip delay or cancellation', other: 'Other or unclear' }],
  policy: ['Policy issuer', { indian: 'Indian regulated insurer', foreign: 'Other insurer', unknown: 'Unsure' }],
  stage: ['Situation', { prepare: 'Preparing a claim', dispute: 'Disputed or unanswered claim', conflict: 'Instructions disagree' }],
}
export const actions = ['Incident occurred', 'Insurer notified', 'Evidence sent', 'Reply received', 'More documents requested', 'Complaint raised', 'Follow-up']
export const channels = ['In person', 'Phone', 'Email', 'Portal', 'Letter', 'Not applicable']
export const validEvent = item => !!item?.date && validDate(item.date) && actions.includes(item.event) &&
  channels.includes(item.channel) && Object.keys(item).length === 3

const fresh = (source, now) => {
  const age = now - Date.parse(source?.verified)
  return age >= 0 && age < 90 * day
}

export function safety(country, now = Date.now()) {
  if (!['US', 'GB'].includes(country)) return null
  return { id: country, text: !fresh(sources[country], now) ? 'Emergency source review overdue. Confirm locally.'
    : country === 'US' ? 'If currently in the US, call 911 for emergency assistance.'
      : 'If currently in the UK, call 999 for a life-threatening emergency.' }
}

/** @param {Claim} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, options]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(options, input[name]))) return null
  const { origin, category, policy, stage } = input
  const local = origin !== 'other'
  const refs = local ? [origin] : []
  if (local && category === 'baggage') refs.push(origin + 'bag')
  if (origin === 'GB' && category === 'theft') refs.push('police')
  if (policy === 'indian' && stage !== 'prepare') refs.push('india', 'cio')
  const stale = refs.some(id => !fresh(catalog[id], now))
  const warnings = [
    !local && 'Unsupported country. Check local reporting procedures with the relevant authority.',
    category === 'other' && 'Incident unclear. Ask which benefit and evidence list apply.',
    policy === 'unknown' && 'Confirm the issuing entity and regulator before escalating.',
    policy === 'foreign' && 'Foreign policy. Check the complaints body in the policy wording. Indian escalation is not assumed.',
    stage === 'conflict' && 'Conflicting instructions. Keep both versions and request written clarification of the clause and any deadlines promptly.',
    stale && 'Source review overdue or date invalid. Recheck the official guidance directly.',
  ].filter(Boolean)
  /** @type {Evidence[]} */
  const tasks = []
  const add = (text, id = '') => tasks.push({ text, id })
  add('Policy · Compare the incident date, territory and activity with the schedule, benefit clause and endorsements.')
  add('Exclusions · Check the exact wording for relevant exclusions, including prior conditions, unattended property or excluded activities. Do not assume they apply.')
  add('Costs · Check the benefit limit, deductible, currency and any other reimbursement. Keep itemised bills and proof of payment privately.')
  add('Contact · Use the assistance details in your policy. Confirm notification deadlines, prior approval conditions, report requirements and acceptable copies in writing.')
  if (category === 'medical') add('Hospital · Keep the treatment summary, discharge paperwork, prescriptions and hospital invoices privately. Ask which records the insurer needs.')
  if (category === 'theft') add('Theft · Record the items and proof of ownership privately. Ask local police about a report and keep the reference securely.')
  if (category === 'delay') add('Disruption · Keep the original itinerary, carrier explanation, cancellation notice, refund statement and extra expense receipts.')
  if (category === 'baggage') add('Baggage · Keep bag tags, boarding pass, airline correspondence, delivery time and receipts for replacement essentials.')
  if (!stale && stage !== 'conflict') {
    if (local && category === 'baggage') add(origin === 'GB'
      ? 'For flights covered by UK guidance, report the issue at the airport and retain the Property Irregularity Report.'
      : 'For flights covered by US guidance, check the airline’s mishandled baggage process and keep receipts for valuable items.', origin + 'bag')
    if (category === 'theft' && origin === 'GB') add('For a non-emergency in the UK, check police reporting options including 101.', 'police')
  }
  if (stage !== 'prepare') {
    add('Dispute · Compare the written reasons and calculation with the quoted clauses. Prepare the missing evidence, disputed items and requested resolution.')
    if (!stale && stage === 'dispute' && policy === 'indian') {
      add('India · Complain in writing to the insurer’s grievance officer with supporting records. Keep acknowledgement and check Bima Bharosa for escalation.', 'india')
      add('India · Check Ombudsman eligibility, prior complaint, response conditions, time limits and territorial jurisdiction before applying.', 'cio')
    }
  }
  return {
    jurisdiction: policy === 'indian' ? 'India' : policy === 'foreign' ? 'Other' : 'Unknown',
    title: warnings.length ? 'Confirm unresolved questions' : fields.category[1][category] + ' evidence',
    detail: 'Your policy governs coverage. The insurer decides the claim initially. A competent dispute body may review it. Airline remedies and local reporting are separate. This tool predicts no outcome.',
    refs, warnings, steps: tasks.map(t => t.text), links: tasks.map(t => t.id),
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
      !Array.isArray(saved.log) || !saved.log.every(validEvent) ||
      !Array.isArray(saved.done) || saved.done.length !== count || !saved.done.every(v => typeof v === 'boolean') ||
      !Array.isArray(saved.dates) || saved.dates.length !== count || !saved.dates.every(validDate)) throw Error('Invalid or expired plan')
  const input = Object.fromEntries(Object.keys(fields).map(name => [name, saved.input[name]]))
  return { input, log: saved.log, done: count === current.steps.length ? saved.done : [], dates: count === current.steps.length ? saved.dates : [] }
}

export function timeline(input, result, done, dates, log = []) {
  const entries = result.steps.map((step, i) => ({
    date: dates[i] || '', text: (done[i] ? '[x] ' : '[ ] ') + 'Task ' + (i + 1) + ' · ' + step,
  })).concat(log.map(item => ({ date: item.date, text: item.event + ' · ' + item.channel }))).sort((a, b) => (a.date || 'z').localeCompare(b.date || 'z'))
  return [
    'Claim evidence checklist · v' + version,
    ...Object.entries(fields).map(([id, [label, choices]]) => label + ': ' + choices[input[id]]),
    result.title, ...result.warnings, result.detail,
    ...entries.map(entry => (entry.date || 'Undated') + ' · ' + entry.text),
    ...result.refs.map(id => {
      const s = sources[id]
      return s.authority + ' · ' + s.name + ' · effective: ' + s.effective + ' · verified: ' + s.verified + ' · ' + s.url
    }),
  ].join('\n')
}
