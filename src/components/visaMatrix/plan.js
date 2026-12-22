/**
 * @typedef {'US'|'GB'|'other'} Country
 * @typedef {'United States'|'United Kingdom'|'Unknown'} Jurisdiction
 * @typedef {'tourism'|'study'|'work'|'business'|'family'|'transit'|'other'} Category
 * @typedef {'US Department of State'|'UK Government'} Authority
 * @typedef {{authority:Authority,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{origin:Country,category:Category,status:'check'|'conflict'|'unknown'}} Intake
 * @typedef {{topic:string,text:string,id:string}} Evidence
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[],rows:Evidence[]}} Workflow
 */
export const key = 'civic.visaMatrix.v1'
export const version = '1.0'
const day = 86400000
const us = (name, path) => ({
  authority: 'US Department of State', name,
  url: 'https://travel.state.gov/content/travel/en/us-visas/' + path + '.html',
})
const uk = (name, path) => ({ authority: 'UK Government', name, url: 'https://www.gov.uk/' + path })

/** @type {Record<string, Source>} */
export const sources = Object.fromEntries(Object.entries({
  visitor: us('Visitor visa', 'tourism-visit/visitor'),
  student: us('Student visa', 'study/student-visa'),
  worker: us('Temporary worker', 'employment/temporary-worker-visas'),
  transit: us('Transit visa', 'other-visa-categories/transit'),
  standard: uk('Standard Visitor', 'standard-visitor'),
  business: uk('Business visits', 'standard-visitor/visit-on-business'),
  documents: uk('Visitor supporting documents', 'government/publications/visitor-visa-guide-to-supporting-documents/guide-to-supporting-documents-visiting-the-uk'),
  study: uk('Student documents', 'student-visa/documents-you-must-provide'),
  skilled: uk('Skilled Worker documents', 'skilled-worker-visa/documents-you-must-provide'),
  connection: uk('Transit application', 'transit-visa/apply'),
  identity: uk('Visa application steps', 'apply-to-come-to-the-uk'),
}).map(([id, entry]) => [id, { ...entry, effective: 'Effective date not established', verified: '2026-12-22' }]))

export const fields = {
  origin: ['Destination', { US: 'United States', GB: 'United Kingdom', other: 'Other or unknown' }],
  category: ['Visa purpose', { tourism: 'Tourism', study: 'Study', work: 'Work', business: 'Business visit', family: 'Family visit', transit: 'Transit', other: 'Other or unknown' }],
  status: ['Official instructions', { check: 'Explore requirements', conflict: 'Sources disagree', unknown: 'Unsure which route applies' }],
}

const routes = {
  US: {
    tourism: ['visitor', 'B-2 tourism · Prepare your trip purpose and plans to leave after the visit.'],
    family: ['visitor', 'B-2 family visit · Explain the visit and return plans. An invitation letter is not required for this route.'],
    business: ['visitor', 'B-1 business · Check the activity, such as negotiating a contract. Keep evidence of its purpose.'],
    study: ['student', 'F/M student · Prepare the signed Form I-20 and academic records if requested.'],
    work: ['worker', 'Petition-based temporary work · Prepare the approved petition receipt number from Form I-129 or I-797. Check subclass exceptions.'],
    transit: ['transit', 'C transit · Prepare onward booking details and evidence of permission to enter the next country if requested.'],
  },
  GB: {
    tourism: ['standard', 'Standard Visitor · Check your holiday plans and evidence that you will leave after the visit.'],
    family: ['standard', 'Standard Visitor · Explain whom you will visit and how you will leave after the stay.'],
    business: ['business', 'Standard Visitor · Check that the activity is permitted, such as a meeting or conference.'],
    study: ['study', 'Student · Obtain a Confirmation of Acceptance for Studies (CAS) from your course provider.'],
    work: ['skilled', 'Skilled Worker · Prepare the sponsorship reference, job details and evidence of English ability.'],
    transit: ['connection', 'Transit visa · Check your route through the airport. You may need proof of a confirmed onward journey.'],
  },
}

/** @returns {Evidence[]} */
function requirements(origin, category) {
  const [id, purpose] = routes[origin][category]
  const american = origin === 'US'
  const visitor = ['family', 'business', 'tourism'].includes(category)
  const rows = []
  function add(topic, text, source = id) {
    rows.push({ topic, text, id: source })
  }
  function ask(topic, question) {
    add(topic, 'Unconfirmed · ' + question, '')
  }
  add('Purpose', purpose)
  add('Identity', american ? 'Prepare a passport and DS-160 confirmation page. Check photo instructions.'
    : 'Prepare a valid passport or travel document.', american ? id : 'identity')
  if (visitor) {
    add('Financial proof', american ? 'Be ready to show how trip costs will be covered if asked.'
      : 'Show how you can cover the stay and return or onward travel.', american ? id : 'documents')
  } else if (category === 'study') {
    add('Financial proof', american ? 'Be ready to explain tuition, living and travel funding if asked.'
      : 'Check whether you need proof of course fees and living funds.')
  } else if (!american && category === 'work') {
    add('Financial proof', 'Check savings evidence and any sponsor maintenance exception.')
  } else if (american && category === 'transit') {
    add('Financial proof', 'You may need to show how transit expenses will be covered.')
  } else ask('Financial proof', 'Confirm whether funds or sponsorship records are needed.')
  if (!american && visitor) add('Translation', 'Include a full, independently verifiable translation for documents outside English or Welsh.', 'documents')
  else if (!american && category === 'work') add('Translation', 'Provide certified translations for documents outside English or Welsh.')
  else ask('Translation', 'Confirm accepted languages and translator credentials.')
  ask('Notarisation', 'Check whether copies must be notarised before paying for certification.')
  ask('Insurance', 'Ask whether proof of cover is needed for this application.')
  add('Biometrics', american ? 'Check local fingerprint arrangements. Collection usually happens at interview but can vary.'
    : 'Check instructions for fingerprints and a photograph.', american ? id : 'identity')
  if (american) add('Appointment', 'Check the consulate’s current interview and scheduling instructions for your case.')
  else if (category === 'transit') add('Appointment', 'Attend the visa application centre appointment for this route.')
  else ask('Appointment', 'Confirm how to prove identity and whether to book a centre visit.')
  return rows
}

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, choices]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(choices, input[name]))) return null
  const { origin, category, status } = input
  const supported = origin !== 'other' && category !== 'other'
  const evidence = supported ? requirements(origin, category) : []
  const refs = [...new Set(evidence.map(row => row.id).filter(Boolean))]
  const stale = refs.some(id => {
    const age = now - Date.parse(catalog[id]?.verified)
    return !(age >= 0 && age < 90 * day)
  })
  const warnings = [
    !supported && 'Unsupported destination or purpose. Identify the relevant immigration authority.',
    status === 'conflict' && 'Conflicting instructions. Ask the issuing office for written clarification before proceeding.',
    status === 'unknown' && 'Route uncertain. Confirm your exact visa category with the destination authority.',
    stale && 'Source review overdue or date invalid. Recheck current official guidance.',
  ].filter(Boolean)
  const rows = warnings.length ? [] : evidence
  return {
    jurisdiction: origin === 'US' ? 'United States' : origin === 'GB' ? 'United Kingdom' : 'Unknown',
    title: warnings.length ? 'Confirm before proceeding' : fields.category[1][category] + ' checklist',
    detail: 'Only the destination authority decides your case. Unconfirmed items need verification, even if absent from a published list.',
    refs, warnings, rows,
    steps: rows.length ? rows.map(row => row.topic + ' · ' + row.text)
      : ['Confirm the exact visa route and obtain its current official document list.', 'Resolve outstanding questions with the issuing authority.'],
    links: rows.map(row => row.id),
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
    'Visa document checklist · v' + version,
    ...Object.entries(fields).map(([id, [label, choices]]) => label + ': ' + choices[input[id]]),
    result.title, ...result.warnings, result.detail,
    ...entries.map(entry => (entry.date || 'Undated') + ' · ' + entry.text),
    ...result.refs.map(id => {
      const s = sources[id]
      return s.authority + ' · ' + s.name + ' · effective: ' + s.effective + ' · verified: ' + s.verified + ' · ' + s.url
    }),
  ].join('\n')
}

export function reminder(date, done, now = Date.now()) {
  if (done || !date || !validDate(date)) return ''
  const days = Math.floor(Date.parse(date) / day) - Math.floor(now / day)
  if (days < 0) return 'Past target'
  if (!days) return 'Today'
  return days <= 7 ? 'Due in ' + days + (days === 1 ? ' day' : ' days') : ''
}

export function calendar(dates, done, now = Date.now()) {
  const stamp = new Date(now).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Civic Help Setu//VisaMatrix//EN']
  dates.forEach((date, i) => {
    if (!date || !validDate(date) || done[i] || reminder(date, false, now) === 'Past target') return
    lines.push('BEGIN:VEVENT', 'UID:' + crypto.randomUUID() + '@civic.local', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + date.replaceAll('-', ''), 'SUMMARY:Review verification task ' + (i + 1),
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Review verification task',
      'END:VALARM', 'END:VEVENT')
  })
  return lines.length === 3 ? '' : [...lines, 'END:VCALENDAR', ''].join('\r\n')
}
