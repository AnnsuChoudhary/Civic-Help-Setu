/**
 * @typedef {'SG'|'GB'|'other'|'unknown'|'conflict'} Country
 * @typedef {'Singapore'|'United Kingdom'|'Other country'|'Unknown'|'Conflicting locations'} Jurisdiction
 * @typedef {'abuse'|'confinement'|'wages'|'contract'|'exit'|'conflict'} Situation
 * @typedef {{origin:Country,category:Situation}} WorkerCase
 * @typedef {{authority:string,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,id:string}} Evidence
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.checklist3925.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, name, url) => ({
  authority, name, url, effective: 'Effective date not established', verified: '2026-12-22',
})
const mom = (name, path) => source('Singapore Ministry of Manpower', name, 'https://www.mom.gov.sg/' + path)

/** @type {Record<string, Source>} */
export const sources = {
  SG: mom('Domestic worker distress contacts', 'faq/work-permit-for-fdw/i-am-an-mdw-in-distress'),
  SGwages: mom('Unpaid salary', 'faq/work-permit-for-fdw/how-can-an-fdw-report-that-her-salary-has-not-been-paid'),
  SGcontract: mom('Contracts and safety agreements', 'passes-and-permits/work-permit-for-foreign-domestic-worker/employers-guide/contracts-and-safety-agreement'),
  SGsupport: source('Singapore Ministry of Home Affairs', 'Report human trafficking', 'https://www.mha.gov.sg/what-we-do/combating-trafficking-in-persons/report-human-trafficking/'),
  GB: source('UK Government', 'Contact police', 'https://www.gov.uk/contact-police'),
  GBrights: source('UK Government', 'Overseas Domestic Worker visa rights', 'https://www.gov.uk/overseas-domestic-worker-visa/your-employment-rights'),
  GBsupport: source('Unseen UK', 'Modern Slavery & Exploitation Helpline', 'https://www.modernslaveryhelpline.org/'),
  acas: source('Acas', 'Employment advice', 'https://www.acas.org.uk/contact'),
  india: source('Ministry of External Affairs, India', 'MADAD consular grievances', 'https://www.madad.gov.in/'),
  GBmission: source('High Commission of India, London', 'Contact directory', 'https://www.hcilondon.gov.in/page/contact-us-sub/'),
  SGmission: source('High Commission of India, Singapore', 'Consular services', 'https://www.hcisingapore.gov.in/'),
  planning: source('Safer Derbyshire', 'General safety measures', 'https://www.saferderbyshire.gov.uk/what-we-do/domestic-abuse/staff-guidance/adults/safety-measures/safety-measures.aspx'),
}

export const fields = {
  origin: ['Where are you now?', { SG: 'Singapore', GB: 'United Kingdom', other: 'Other country', unknown: 'Unknown', conflict: 'Conflicting locations' }],
  category: ['Main concern', {
    abuse: 'Abuse or threats', confinement: 'Prevented from leaving', wages: 'Withheld wages',
    contract: 'Contract or duty changes', exit: 'Planning a safer exit', conflict: 'Conflicting instructions',
  }],
}

const fresh = (s, now) => {
  const age = now - Date.parse(s?.verified)
  return age >= 0 && age < 90 * day
}

export function safety(now = Date.now()) {
  return ['SG', 'GB'].map(id => ({ id, text: fresh(sources[id], now)
    ? fields.origin[1][id] + ' · Call police on 999 in immediate danger.'
    : fields.origin[1][id] + ' · Emergency source review overdue. Confirm locally.' }))
}

/** @param {WorkerCase} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, choices]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(choices, input[name]))) return null
  const { origin, category } = input
  const local = origin === 'SG' || origin === 'GB'
  const pay = category === 'wages'
  const labour = pay || category === 'contract'
  const disputed = category === 'conflict'
  const refs = ['india', 'planning']
  if (local) {
    refs.push(origin, origin + 'mission', origin + 'support')
    if (labour && origin === 'SG') refs.push(origin + category)
    if (labour && origin === 'GB') refs.push('GBrights', 'acas')
  }
  const stale = refs.some(id => !fresh(catalog[id], now))
  const warnings = [
    origin === 'other' && 'Unsupported country. Ask the Indian mission serving your area to identify local services.',
    origin === 'unknown' && 'Location uncertain. Ask a trusted person or local emergency service for help identifying your location if safe.',
    origin === 'conflict' && 'Conflicting locations. Verify the country where you are physically present before using local procedures.',
    disputed && 'Conflicting instructions. Seek independent advice before relying on agency or employer instructions.',
    stale && 'Source review overdue or date invalid. Confirm current details directly.',
  ].filter(Boolean)
  /** @type {Evidence[]} */
  const tasks = []
  const add = (text, id = '') => tasks.push({ text, id })
  if (category === 'confinement') add('If you cannot leave, tell emergency responders where you are and that you cannot get out, if safe to communicate. Do not risk collecting evidence.')
  if (category === 'abuse') add('Tell a trusted support worker about any urgent injuries or threats when it is safe. Ask for a private conversation and an interpreter if needed.')
  if (!stale) {
    if (local && origin === 'SG') {
      add('Singapore · Call the Ministry of Manpower domestic worker helpline on 1800 339 5505 when safe. Check operating hours and mobile charges.', 'SG')
      if (pay) add('Ask the Ministry’s Foreign Manpower Management Division about an unpaid salary claim and conciliation.', 'SGwages')
      if (category === 'contract') add('Singapore · Employment contract terms must be mutually agreed. Ask the Ministry about changed duties and the separate safety agreement.', 'SGcontract')
      add('If you suspect forced labour, review Singapore’s official trafficking reporting options with a trusted helper.', 'SGsupport')
    }
    if (local && origin === 'GB') {
      if (!labour) add('UK police · For non-emergency reporting, call 101 if it is safe to do so. Use emergency help for immediate danger.', 'GB')
      add('Independent UK support · If safe, call Unseen on 08000 121 700 about exploitation or safety planning. Check current hours and confidentiality limits.', 'GBsupport')
      if (labour) {
        add(pay ? 'UK Overseas Domestic Worker visa · The agreed rate must meet the national minimum wage. Confirm your route and rate with an adviser.'
          : 'UK Overseas Domestic Worker visa · Your employer needs your agreement to change employment conditions. Confirm which rules apply to your status.', 'GBrights')
        add('In Great Britain, ask Acas about employment advice and next steps. Confirm the correct local service if based in Northern Ireland.', 'acas')
      }
    }
    add('When safe, identify a trusted contact and a place you could reach in an emergency. Discuss a safe way to get there. Keep the details off this page.', 'planning')
    if (local) add('Indian mission · Ask the office serving your location about welfare support, safe accommodation referrals and travel document questions.', origin + 'mission')
    add('Indian government · Check MADAD for consular follow-up. Do not wait for an online reply in an emergency.', 'india')
  }
  if (category === 'exit') add('Ask an independent adviser about safe transport, medication, documents, immigration status and accommodation before arranging a move, if time permits.')
  add(labour ? 'Only if safe, keep the agreed terms, hours, payments and outstanding amounts privately. Ask an adviser what evidence is useful.'
    : 'Only if safe, keep existing messages and dates privately. Avoid confronting anyone or risking your safety to obtain records.')
  add('Agree on a safe time and method for replies. Ask who will receive your information before sharing it.')
  return {
    jurisdiction: fields.origin[1][origin], title: fields.category[1][category],
    detail: 'Local authorities and courts decide legal remedies. Indian missions offer consular assistance. Independent services control their own referrals. This guide cannot file, contact anyone or guarantee shelter, travel or repayment.',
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
