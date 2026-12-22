/**
 * @typedef {'SG'|'GB'|'other'|'conflict'} Country
 * @typedef {'Singapore'|'UK · London (Met Police area)'|'Other or unknown'|'Conflicting locations'} Jurisdiction
 * @typedef {'wages'|'contract'|'unsafe'|'coercion'} Situation
 * @typedef {'fixed'|'hourly'|'piece'|'unknown'|'none'} Pay
 * @typedef {{country:Country,issue:Situation,promised:Pay,actual:Pay,terms:'same'|'changed'|'unknown'|'conflict'}} CaseInput
 * @typedef {'Indian Ministry of External Affairs'|'Singapore Police Force'|'Singapore Ministry of Manpower'|'Metropolitan Police'|'UK Government'|'Health and Safety Executive'} Authority
 * @typedef {{authority:Authority,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,id:string}} Evidence
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.workerCase.v1'
export const version = '1.0'
const day = 86400000
const mom = 'Singapore Ministry of Manpower'
const source = (authority, name, url) => ({
  authority, name, url, effective: 'Effective date not established', verified: '2026-12-22',
})

/** @type {Record<string,Source>} */
export const sources = {
  india: source('Indian Ministry of External Affairs', 'MADAD consular support', 'https://www.madad.gov.in/'),
  SG: source('Singapore Police Force', 'Emergency contacts', 'https://www.police.gov.sg/contact-us'),
  GB: source('Metropolitan Police', 'Modern slavery and emergency help', 'https://www.met.police.uk/advice/advice-and-information/ms/report-modern-slavery-and-human-trafficking/'),
  salary: source(mom, 'Salary claims', 'https://www.mom.gov.sg/employment-practices/salary/paying-salary'),
  report: source(mom, 'Safety and trafficking reports', 'https://www.mom.gov.sg/eservices/services/report-an-infringement'),
  contact: source(mom, 'Employment enquiries', 'https://www.mom.gov.sg/contact-us'),
  advice: source('UK Government', 'Acas employment advice', 'https://www.gov.uk/pay-and-work-rights'),
  hazard: source('Health and Safety Executive', 'Workplace concerns', 'https://www.hse.gov.uk/contact/tell-us-about-a-health-and-safety-issue.htm'),
}
const pay = { fixed: 'Fixed salary', hourly: 'Hourly', piece: 'Per item', unknown: 'Unclear' }
export const fields = {
  country: ['Work location', { SG: 'Singapore', GB: 'UK · London (Met Police area)', other: 'Other or unknown', conflict: 'Conflicting locations' }],
  issue: ['Main concern', { wages: 'Unpaid wages', contract: 'Contract replaced', unsafe: 'Unsafe work', coercion: 'Coercion or forced labour' }],
  promised: ['Contract pay basis', pay],
  actual: ['Actual pay basis', { ...pay, none: 'No payment received' }],
  terms: ['Duties, hours or deductions', { same: 'As agreed', changed: 'Different in practice', unknown: 'Unclear', conflict: 'Sources disagree' }],
}

const evidence = {
  wages: ['Pay period and date payment was expected', 'Payslip, hours worked and amount received compared with the amount owed'],
  contract: ['Original signed terms and date agreed', 'Replacement terms and date of change, including changes to duties or deductions'],
  unsafe: ['Date and type of hazard or injury', 'Existing safety reports or care records, if already available'],
  coercion: ['Date of a threat, restraint or document withholding, only if safe', 'Previous requests for help, only if safe to keep'],
}
const routes = {
  SG: {
    wages: ['Review the ministry’s salary claim options and ask TADM whether it can assist.', 'salary'],
    contract: ['Ask the Ministry of Manpower about changed employment terms.', 'contact'],
    unsafe: ['Review the ministry’s workplace safety reporting channel.', 'report'],
    coercion: ['If safe, review the ministry’s suspected labour trafficking channel.', 'report'],
  },
  GB: {
    wages: ['Ask Acas for advice about missing pay.', 'advice'],
    contract: ['Ask Acas for advice on disputed terms.', 'advice'],
    unsafe: ['Check the Health and Safety Executive reporting route for this workplace.', 'hazard'],
    coercion: ['If safe, review the Metropolitan Police modern slavery reporting options.', 'GB'],
  },
}

function fresh(record, now) {
  const age = now - Date.parse(record?.verified)
  return !!record?.verified && validDate(record.verified) && age >= 0 && age < 90 * day
}

export function safety(country, now = Date.now()) {
  if (!Object.hasOwn(routes, country)) return 'Immediate danger? Seek local emergency help as soon as it is safe. No local number confirmed here.'
  if (!fresh(sources[country], now)) return 'Source review overdue. Seek local emergency help using a confirmed channel.'
  return country === 'SG'
    ? 'In Singapore, call 999 for immediate police help. If unsafe to speak, send an emergency SMS to 70999.'
    : 'In the London Met area, call 999 for immediate danger to life or threats of violence. Report suspected forced labour when safe.'
}

/** @param {CaseInput} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!input || Object.entries(fields).some(([id, [, choices]]) =>
    typeof input[id] !== 'string' || !Object.hasOwn(choices, input[id]))) return null
  const { country, issue, promised, actual, terms } = input
  const route = routes[country]?.[issue]
  const refs = route ? [...new Set([country, route[1], 'india'])] : ['india']
  const warnings = []
  if (!route) warnings.push(country === 'conflict'
    ? 'Conflicting locations. Ask a qualified adviser which jurisdiction applies.'
    : 'Local route unavailable. Confirm the local labour authority independently.')
  if (terms === 'conflict') warnings.push('Sources disagree. Keep both versions if safe and seek independent advice before relying on either.')
  if (terms === 'changed') warnings.push('Working conditions differ from the contract.')
  if (actual === 'none') warnings.push('No payment recorded.')
  else if (actual !== 'unknown' && promised !== 'unknown' && actual !== promised) warnings.push('Pay basis differs from the contract.')
  if ([actual, promised, terms].includes('unknown')) warnings.push('Comparison incomplete. Leave uncertain details unresolved.')
  /** @type {Evidence[]} */
  const tasks = evidence[issue].map(text => ({ text, id: '' }))
  tasks.push({ text: 'Record any advice received and follow-up date privately.', id: '' })
  if (refs.some(id => !fresh(catalog[id], now))) {
    warnings.push('Source review overdue or missing. Confirm support channels directly.')
  } else {
    if (route) tasks.push({ text: route[0], id: route[1] })
    tasks.push({ text: 'India · Consider MADAD for consular assistance from the Indian mission.', id: 'india' })
  }
  return {
    jurisdiction: fields.country[1][country], refs, warnings,
    title: fields.issue[1][issue] + ' · private record',
    detail: 'Local authorities or courts decide disputes within their powers. The Indian mission offers consular support. Employer policies are private procedures. Advice and checklist completion do not decide entitlement.',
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
