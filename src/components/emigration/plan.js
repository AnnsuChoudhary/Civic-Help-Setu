/**
 * @typedef {'AE'|'SA'|'other'|'conflict'} Country
 * @typedef {'United Arab Emirates'|'Saudi Arabia'|'Other or unknown'|'Conflicting destinations'} Jurisdiction
 * @typedef {'direct'|'agent'|'unknown'|'conflict'} Service
 * @typedef {{country:Country,passport:'ecr'|'non'|'unknown',occupation:'general'|'nurse'|'domestic'|'other',employer:'company'|'household'|'hospital'|'unknown',route:Service}} Intake
 * @typedef {{authority:string,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,id:string}} Evidence
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.emigration.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, name, url, effective = 'Effective date not established') => ({
  authority, name, url, effective, verified: '2026-12-22',
})
const riyadh = (name, path) => source('Embassy of India, Riyadh', name, 'https://www.eoiriyadh.gov.in/page/' + path + '/')

/** @type {Record<string,Source>} */
export const sources = {
  safety: source('Ministry of External Affairs, India', 'Illegal recruitment advisory', 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=1985025'),
  portal: source('Ministry of External Affairs, India', 'eMigrate', 'https://emigrate.gov.in/'),
  passport: riyadh('ECR and non-ECR passport guidance', 'faqs-on-ecr-and-non-ecr-ecnr'),
  SA: riyadh('Employment in Saudi Arabia', 'employment-in-saudi-arabia-faqs'),
  AE: source('Consulate General of India, Dubai', 'Labour contract FAQs', 'https://www.cgidubai.gov.in/new/page/faqs-for-labour-contract/'),
  nursing: source('Ministry of Overseas Indian Affairs, India', 'Historical nursing clearance notice',
    'https://www.pib.gov.in/newsite/PrintRelease.aspx?lang=2&reg=48&relid=117677', 'Notice effective 2015-04-30 · confirm current arrangements'),
  AEwork: source('UAE Government', 'Labour and visa fraud checks',
    'https://u.ae/en/information-and-services/visa-and-emirates-id/Visa-information/tips-to-avoid-labour-and-visa-fraud'),
  SAwork: source('Saudi Ministry of Human Resources and Social Development', 'Employment of non-Saudis · Article 33',
    'https://www.hrsd.gov.sa/en/' + encodeURIComponent('توظيف-غير-السعوديين')),
}

export const fields = {
  country: ['Country of employment', { AE: 'United Arab Emirates', SA: 'Saudi Arabia', other: 'Other or unknown', conflict: 'Conflicting destinations' }],
  passport: ['Indian passport category', { ecr: 'ECR marked', non: 'Non-ECR (ECNR)', unknown: 'Not sure' }],
  occupation: ['Occupation', { general: 'Skilled company job', nurse: 'Nursing', domestic: 'Domestic service', other: 'Other or unclear' }],
  employer: ['Employer on contract', { company: 'Company', household: 'Private household', hospital: 'Hospital', unknown: 'Unverified or unclear' }],
  route: ['Recruitment route', { agent: 'Recruiting agent', direct: 'Direct foreign employer', unknown: 'Other or unclear', conflict: 'Documents or instructions disagree' }],
}

const fresh = (s, now) => {
  const age = now - Date.parse(s?.verified)
  return age >= 0 && age < 90 * day
}

export function safety(now = Date.now()) {
  return fresh(sources.safety, now)
    ? 'Pause if asked to travel for work on a tourist visa. Verify a recruiting agent’s registration through eMigrate before paying or handing over documents.'
    : 'Advisory review overdue. Confirm current recruitment safeguards directly with the Ministry.'
}

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, options]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(options, input[name]))) return null
  const { country, passport, occupation, employer, route } = input
  const known = country === 'AE' || country === 'SA'
  const ordinary = occupation === 'general'
  const mismatch = employer !== 'unknown' && occupation !== 'other' &&
    employer !== ({ general: 'company', nurse: 'hospital', domestic: 'household' })[occupation]
  const refs = ['safety', 'portal', 'passport']
  if (known) {
    refs.push(country)
    if (country === 'AE' || ordinary) refs.push(country + 'work')
    if (occupation === 'nurse') refs.push('nursing')
  }
  const stale = refs.some(id => !fresh(catalog[id], now))
  const warnings = [
    country === 'other' && 'Destination unsupported. Check the current ECR country list and work rules with the Protector of Emigrants and the destination authority.',
    country === 'conflict' && 'Conflicting destinations. Confirm the actual work country and contract before proceeding.',
    passport === 'unknown' && 'Confirm your passport category with the passport authority. Do not infer it from qualifications alone.',
    occupation === 'other' && 'Occupation outside this guide. Ask the Protector of Emigrants about special rules.',
    employer === 'unknown' && 'Verify the legal employer and sponsor independently before committing.',
    mismatch && 'Employer and occupation combination outside this guide. Clarify the sponsor and work setting.',
    route === 'unknown' && 'Recruitment route unclear. Confirm authorisation with the Indian mission.',
    route === 'conflict' && 'Conflicting instructions. Ask the Protector of Emigrants and mission to reconcile the records before travel.',
    stale && 'Source review overdue or date invalid. Recheck current guidance directly.',
  ].filter(Boolean)
  const scoped = known && !warnings.length
  const tasks = []
  const add = (text, id = '') => tasks.push({ text, id })
  if (!stale) {
    add('Passport · Check the ECR marking. Class 10 or higher normally supports non-ECR eligibility. If marked ECR, ask the passport authority about reissue instead of assuming an exemption.', 'passport')
    if (scoped) {
      if (ordinary && passport === 'non') {
        add('India · The ordinary ECR passport clearance step generally does not apply to this non-ECR route. Confirm any notified occupation or special recruitment conditions with the Protector of Emigrants.', 'passport')
      }
      if (ordinary && passport === 'ecr') {
        add(country === 'AE'
          ? 'India to UAE · The Dubai consulate describes attestation and Protector of Emigrants clearance for skilled ECR workers. Confirm the applicable mission and document set.'
          : 'India to Saudi Arabia · ECR employment requires Protector of Emigrants clearance. Check the eMigrate recruitment process with the Indian mission.', country)
      }
      if (occupation === 'nurse') {
        add('Nursing · A notice effective 30 April 2015 covered nursing jobs in both destinations. Ask the Protector of Emigrants to confirm current clearance and authorised channels even with non-ECR status.', 'nursing')
        add(country === 'SA' ? 'Saudi hospitals · Verify the designated recruitment channel for the specific hospital and sponsor with the Riyadh mission.'
          : 'UAE hospital · Ask the mission which contract attestations apply to this hospital and role.', country)
      }
      if (occupation === 'domestic') {
        add(country === 'SA' ? 'Saudi household · The mission describes special eMigrate and recognised agency procedures for female domestic workers. Confirm applicability before accepting a direct offer.'
          : 'UAE household · Ask the mission to verify the household sponsor and domestic worker attestation process separately from company employment.', country)
      }
      if (route === 'direct') add('Direct offer · Ask the Indian mission to confirm whether direct hiring is permitted and which employer registration, permits or attestation apply.', country)
      if (country === 'AE') add('UAE · Verify the offer and work authorisation with the responsible authority. A visit or tourist visa does not authorise employment.', 'AEwork')
      else if (ordinary) add('Saudi Arabia · For employment covered by Article 33, verify the Ministry work permit before starting work.', 'SAwork')
      else add('Confirm destination work permission and any professional licensing with the competent local authority.')
    }
    if (route === 'agent') add('Recruiting agent · Match the licence number and agency identity against the active registration on eMigrate. Keep receipts privately.', 'safety')
    add('Indian process · Use the official eMigrate portal to check the relevant recruitment or clearance service. Confirm any unresolved requirement with the Protector of Emigrants.', 'portal')
  }
  add('Private contract · Compare employer, job, worksite, pay, deductions, hours, accommodation and return terms against the offer. Keep signed copies securely.')
  add('Before departure · Check passport validity, employment visa, contract, applicable insurance and clearance records privately. Record dates only here.')
  return {
    jurisdiction: fields.country[1][country],
    title: !scoped ? 'Confirm unresolved questions' : !ordinary ? 'Special occupation review' :
      passport === 'ecr' ? 'Prepare for emigration clearance' : 'Check the non-ECR route',
    detail: 'The Protector of Emigrants decides Indian clearance where applicable. Destination authorities decide permission to work. Employer and agency assurances cannot guarantee either outcome.',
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
