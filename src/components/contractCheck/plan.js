/**
 * @typedef {'SG'|'GB'|'other'|'conflict'} Country
 * @typedef {'Singapore'|'UK · Great Britain only'|'Other or unknown'|'Conflicting locations'} Jurisdiction
 * @typedef {'employee'|'domestic'|'unknown'} Service
 * @typedef {{country:Country,service:Service}} Offer
 * @typedef {{a:Offer,b:Offer}} Comparison
 * @typedef {{authority:string,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{a:string,b:string,date:string,done:boolean}} Evidence
 * @typedef {{version:string,time:number,input:Comparison,rows:Evidence[]}} Workflow
 */
export const key = 'civic.contractCheck.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, name, url, effective = 'Effective date not established') => ({
  authority, name, url, effective, verified: '2026-12-22',
})
const mom = (name, path, effective) => source('Singapore Ministry of Manpower', name, 'https://www.mom.gov.sg/' + path, effective)

/** @type {Record<string,Source>} */
export const sources = {
  india: source('Ministry of External Affairs, India', 'Recruitment fraud advisory', 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=1985025'),
  SG: mom('Key employment terms', 'employment-practices/contract-of-service/key-employment-terms'),
  scope: mom('Contract of service', 'employment-practices/contract-of-service/what-is-a-contract-of-service', 'Contract start threshold 2016-04-01'),
  passport: mom('Passport custody', 'faq/work-pass-general/can-an-employer-keep-a-workers-passport'),
  SGdomestic: mom('Domestic work agreements', 'passes-and-permits/work-permit-for-foreign-domestic-worker/employers-guide/contracts-and-safety-agreement'),
  GB: source('UK Government', 'Written employment particulars', 'https://www.gov.uk/employment-contracts-and-conditions/written-statement-of-employment-particulars'),
  GBdomestic: source('UK Government', 'Overseas Domestic Worker visa rights', 'https://www.gov.uk/overseas-domestic-worker-visa/your-employment-rights'),
  acas: source('Acas', 'Employment advice', 'https://www.acas.org.uk/contact'),
  tadm: source('Tripartite Alliance for Dispute Management', 'Employment dispute support', 'https://www.tal.sg/tadm'),
}

export const countries = { SG: 'Singapore', GB: 'UK · Great Britain only', other: 'Other or unknown', conflict: 'Conflicting locations' }
export const services = { employee: 'Employee', domestic: 'Migrant domestic worker', unknown: 'Other or uncertain' }
export const sides = ['a', 'b']
export const clauses = [
  ['Salary', 'Compare guaranteed pay in the same currency and pay period. Separate bonuses from basic pay.', 'Fixed pay', 'Variable pay', 'Check the minimum guaranteed amount and bonus conditions.'],
  ['Deductions', 'Ask for a sample payslip showing every charge and take-home pay.', 'Itemised', 'Open-ended', 'Uncapped charges can reduce take-home pay. Request limits and reasons.'],
  ['Hours', 'Compare daily and weekly hours, rest days and the overtime rate.', 'Fixed hours', 'Variable shifts', 'Ask how much notice you get and how extra hours are paid.'],
  ['Leave', 'Compare paid days, sick leave and approval rules.', 'Paid leave', 'Unpaid only', 'Check local minimum rights before accepting unpaid-only wording.'],
  ['Accommodation', 'Check the address privately, room sharing, utilities and move-out terms.', 'Included', 'Worker pays', 'Include rent, deposits and utilities in your budget.'],
  ['Insurance', 'Check the policy, covered treatment, exclusions and start date.', 'Employer plan', 'Self-arranged', 'Confirm who pays and whether there is a gap before coverage starts.'],
  ['Termination', 'Compare probation, notice, final pay and early-exit penalties.', 'Mutual notice', 'One-sided', 'Ask a local adviser about unequal notice and penalties.'],
  ['Dispute resolution', 'Identify the complaint office, governing law, language and costs.', 'Local process', 'Foreign forum', 'Check whether distance or cost could prevent a complaint.'],
  ['Passport custody', 'Check who holds the original and whether you have unrestricted access.', 'Worker keeps', 'Employer holds', 'Seek independent guidance about restricted access before handing over an original.'],
  ['Repatriation', 'Check who pays for return travel after illness, dismissal or contract completion.', 'Employer pays', 'Worker pays', 'Ask which return costs you may face if employment ends early.'],
]

export const choices = i => ({
  '': 'Not checked', first: clauses[i][2], second: clauses[i][3], missing: 'Missing or vague', conflict: 'Versions disagree',
})
export const emptyRows = () => clauses.map(() => ({ a: '', b: '', done: false, date: '' }))
const member = (choices, value) => typeof value === 'string' && Object.hasOwn(choices, value)
const fresh = (s, now) => {
  const age = now - Date.parse(s?.verified)
  return age >= 0 && age < 90 * day
}

export function safety(now = Date.now()) {
  return fresh(sources.india, now)
    ? 'India · If using a recruiting agent, check their active registration through eMigrate before paying.'
    : 'Recruitment advisory review overdue. Verify the current advice directly.'
}

/** @param {Offer} offer */
export function plan(offer, now = Date.now(), catalog = sources) {
  if (!member(countries, offer?.country) || !member(services, offer?.service)) return null
  const { country, service } = offer
  const notes = []
  const add = (id, text) => notes.push({ id, text })
  if (country === 'conflict') add('', 'Locations disagree. Confirm the actual workplace and applicable law with a qualified adviser.')
  else if (country === 'other') add('', 'Unsupported destination. Ask the local labour authority which rules apply.')
  else if (service === 'unknown') add('', 'Employment status unclear. Confirm the legal relationship before relying on employee rules.')
  else if (country === 'SG') {
    if (service === 'domestic') {
      add('SGdomestic', 'Migrant domestic workers have separate arrangements outside the Employment Act. Check mutually agreed terms and the safety agreement.')
    } else {
      add('scope', 'Written key terms apply to Employment Act employees with contracts starting on or after 1 April 2016 lasting at least 14 days.')
      add('SG', 'Compare basic salary, fixed deductions, hours and applicable overtime terms.')
      add('tadm', 'Check whether dispute advice or mediation is available for your case.')
    }
    add('passport', 'The Ministry advises against employers keeping migrant workers’ passports. Contact it if an employer insists.')
  } else {
    if (service === 'domestic') add('GBdomestic', 'For the Overseas Domestic Worker visa, changes to employment conditions need your agreement. Check that this visa route applies.')
    else add('GB', 'Compare the written statement of particulars with your offer, including pay, hours, holiday and notice. The statement is distinct from the full contract.')
    add('acas', 'Ask Acas for employment advice in Great Britain.')
  }
  return notes.map(note => note.id && !fresh(catalog[note.id], now)
    ? { ...note, text: 'Source review overdue or date invalid. Confirm current wording directly.' } : note)
}

export function risk(value, i) {
  if (value === 'second') return clauses[i][4]
  if (value === 'missing') return 'Request the missing terms in writing.'
  if (value === 'conflict') return 'Resolve conflicting versions before signing.'
  return ''
}

export function validDate(value) {
  if (value === '') return true
  return typeof value === 'string' && /^[1-9]\d{3}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
}

export function edit(rows, index, field, value) {
  return rows.map((row, i) => i !== index ? row : {
    ...row, [field]: value, ...(sides.includes(field) ? { done: false, date: '' } : {}),
  })
}

export function resume(raw, now = Date.now()) {
  const saved = JSON.parse(raw)
  if (saved?.version !== version || !Number.isSafeInteger(saved.time) || saved.time > now ||
    now - saved.time >= day || !sides.every(side => plan(saved.input?.[side], now)) ||
    !Array.isArray(saved.rows) || saved.rows.length !== clauses.length ||
    !saved.rows.every((row, i) => typeof row?.done === 'boolean' && validDate(row.date) &&
      sides.every(side => member(choices(i), row[side])))) throw Error('Invalid or expired comparison')
  const input = Object.fromEntries(sides.map(side => {
    const { country, service } = saved.input[side]
    return [side, { country, service }]
  }))
  return { input, rows: saved.rows.map(({ a, b, done, date }) => ({ a, b, done, date })) }
}

export function timeline(input, rows, now = Date.now()) {
  const refs = new Set(['india'])
  const entries = rows.map((row, i) => ({
    date: row.date || 'Undated',
    text: [(row.done ? '[x] ' : '[ ] ') + clauses[i][0], clauses[i][1],
      ...sides.map(side => side.toUpperCase() + ' · ' + choices(i)[row[side]] + ' ' + risk(row[side], i))].join('\n'),
  })).sort((a, b) => a.date.localeCompare(b.date))
  return ['Private comparison · v' + version, safety(now), ...sides.flatMap(side => {
    const offer = input[side]
    const notes = plan(offer, now)
    notes.forEach(note => { if (note.id) refs.add(note.id) })
    return [side.toUpperCase() + ' · ' + countries[offer.country] + ' · ' + services[offer.service], ...notes.map(n => n.text)]
  }), ...entries.map(item => item.date + ' · ' + item.text), ...Array.from(refs, id => {
    const s = sources[id]
    return [s.authority, s.name, s.effective, 'Verified ' + s.verified, s.url].join(' · ')
  })].join('\n')
}
