/**
 * @typedef {'AU'|'GB'|'other'|'conflict'} Country
 * @typedef {'Australia'|'United Kingdom · England'|'Other or unknown'|'Conflicting locations'} Jurisdiction
 * @typedef {'danger'|'medical'|'harassment'|'housing'|'fees'|'registration'|'academic'} Situation
 * @typedef {{country:Country,issue:Situation,campus:'mel'|'ucl'|'other'|'conflict'}} CaseInput
 * @typedef {'MEA India'|'UK Government'|'NHS'|'Australian Government'|'University of Melbourne'|'University College London'|'National Student Ombudsman'|'Office of the Independent Adjudicator'} Authority
 * @typedef {{authority:Authority,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,id:string}} Evidence
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.studentCrisis.v1'
export const version = '1.0'
const day = 86400000
const mel = 'University of Melbourne'
const ucl = 'University College London'
const source = (authority, name, url) => ({
  authority, name, url, effective: 'Effective date not established', verified: '2026-12-22',
})

/** @type {Record<string,Source>} */
export const sources = {
  india: source('MEA India', 'MADAD consular support', 'https://www.madad.gov.in/madad/'),
  AU: source('Australian Government', 'Triple Zero', 'https://www.triplezero.gov.au/'),
  GB: source('UK Government', 'Police emergencies', 'https://www.gov.uk/contact-police'),
  medical: source('NHS', 'Medical emergencies', 'https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/'),
  mel: source(mel, 'Stop 1', 'https://students.unimelb.edu.au/support-and-wellbeing/stop-1'),
  ucl: source(ucl, 'askUCL', 'https://www.ucl.ac.uk/study/current-students/askucl'),
  international: source(ucl, 'International student appointments', 'https://www.ucl.ac.uk/study/international/international-support/international-student-drop-ins-and-appointments'),
  melFunding: source(mel, 'Scholarship enquiries', 'https://scholarships.unimelb.edu.au/faq'),
  uclFunding: source(ucl, 'Contact Student Funding', 'https://www.ucl.ac.uk/scholarships/contact-student-funding'),
  nso: source('National Student Ombudsman', 'Complaint options', 'https://www.nso.gov.au/complaints'),
  oia: source('Office of the Independent Adjudicator', 'Complaint scope', 'https://www.oiahe.org.uk/students/can-you-complain-to-us'),
}

export const fields = {
  country: ['Where are you right now?', { AU: 'Australia', GB: 'United Kingdom · England', other: 'Other or unknown', conflict: 'Conflicting locations' }],
  issue: ['What do you need help with?', {
    danger: 'Immediate danger', medical: 'Medical emergency', harassment: 'Harassment or discrimination',
    housing: 'Housing crisis', fees: 'Fees or financial distress', registration: 'Registration or enrolment', academic: 'Academic dispute',
  }],
  campus: ['University', { mel, ucl, other: 'Other or unknown', conflict: 'Conflicting instructions' }],
}

const topics = {
  danger: ['Incident and help received, only when safe', 'campus safety and a safe place to stay'],
  medical: ['Care date and any missed classes, without medical details', 'wellbeing support and absence arrangements'],
  harassment: ['Incident dates and any messages already held safely', 'confidential support and reporting choices for discrimination or harassment'],
  housing: ['Accommodation notice and date housing ends', 'emergency accommodation and housing advice'],
  fees: ['Fee invoice, due date and award correspondence', 'financial hardship support and fee arrangements'],
  registration: ['Enrolment notice and date access stopped', 'registration status and how to correct records'],
  academic: ['Decision date and any appeal instructions', 'academic review procedures and applicable deadlines'],
}
const emergency = { AU: ['AU'], GB: ['GB', 'medical'] }
export function emergencyRefs(country) {
  return Object.hasOwn(emergency, country) ? emergency[country] : []
}

function fresh(record, now) {
  const age = now - Date.parse(record?.verified)
  return !!record?.verified && validDate(record.verified) && age >= 0 && age < 90 * day
}

export function safety(country, now = Date.now()) {
  const refs = emergencyRefs(country)
  if (!refs.length) return 'In immediate danger or a medical emergency? Seek local emergency help now. No local number confirmed here.'
  if (refs.some(id => !fresh(sources[id], now))) return 'Source review overdue. Seek immediate help through a confirmed local emergency service.'
  return country === 'AU'
    ? 'Australia · Call 000 for urgent police, fire or ambulance help.'
    : 'England · Call 999 for immediate danger or a life-threatening medical emergency.'
}

/** @param {CaseInput} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!input || Object.entries(fields).some(([id, [, choices]]) =>
    typeof input[id] !== 'string' || !Object.hasOwn(choices, input[id]))) return null
  const { country, issue, campus } = input
  const local = emergencyRefs(country)
  const warnings = []
  const matched = (country === 'AU' && campus === 'mel') || (country === 'GB' && campus === 'ucl')
  if (!local.length) warnings.push(country === 'conflict'
    ? 'Conflicting locations. Confirm your physical location before using local services.'
    : 'Local route unavailable. Confirm emergency services locally.')
  if (campus === 'conflict') warnings.push('Sources disagree. Ask the university to clarify its current procedure in writing.')
  else if (campus === 'other') warnings.push('University unverified. Find the international office through your university’s official directory.')
  else if (!matched) warnings.push('Location and university differ. Confirm which campus handles your situation.')
  const [record, request] = topics[issue]
  /** @type {Evidence[]} */
  const tasks = [{ text: record, id: '' }, { text: 'Date of a reply or next follow-up. Keep private details elsewhere.', id: '' }]
  const referrals = []
  const add = (text, id) => referrals.push({ text, id })
  if (matched) {
    add((campus === 'mel' ? 'Ask Stop 1' : 'Use askUCL to ask') + ' about ' + request + '.', campus)
    if (campus === 'ucl') add('Check international student appointment availability for additional support.', 'international')
    if (issue === 'fees') add(campus === 'mel'
      ? 'Check your specific scholarship page for the award contact.'
      : 'For UCL funding questions, contact Student Funding.', campus + 'Funding')
    if (['academic', 'harassment', 'registration', 'housing', 'fees'].includes(issue)) {
      add('For a university complaint, check whether independent review covers your issue. The review body decides which complaints it can consider.', country === 'AU' ? 'nso' : 'oia')
    }
  } else tasks.push({ text: 'When safe, prepare questions about ' + request + '.', id: '' })
  add('India · For consular assistance from an Indian mission, review MADAD.', 'india')
  const refs = [...local, ...referrals.map(item => item.id)]
  if (refs.some(id => !fresh(catalog[id], now))) warnings.push('Source review overdue or missing. Confirm support channels directly.')
  tasks.push(...referrals.filter(item => fresh(catalog[item.id], now)))
  return {
    jurisdiction: fields.country[1][country], refs, warnings,
    title: fields.issue[1][issue] + ' · follow-up when safe',
    detail: 'Emergency services handle urgent response. Universities decide internal requests. Scholarship providers decide awards. The Indian mission provides consular support. Private housing agreements have separate terms.',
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
