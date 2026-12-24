/**
 * @typedef {'GB'|'US'|'other'} Country
 * @typedef {'applicant'|'offered'|'active'|'extension'|'return'|'unknown'} Status
 * @typedef {'clear'|'missing'|'conflict'|'exception'} Evidence
 * @typedef {{origin:Country,award:'newton'|'fulbright'|'other',host:'oxford'|'stanford'|'other',status:Status,evidence:Evidence}} Intake
 * @typedef {{authority:string,url:string,effective:string,verified:string}} Source
 * @typedef {{title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[],start:number}} Workflow
 */
export const key = 'civic.fellowship.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, url, effective = 'Not established') =>
  ({ authority, url, effective, verified: '2026-12-21' })

/** @type {Record<string, Source>} */
export const sources = {
  india: source('Indian Ministry of External Affairs · MADAD consular assistance',
    'https://www.mea.gov.in/Uploads/PublicationDocs/36286_MEA_Annual_Report_2022_English_web.pdf#page=259'),
  newton: source('Royal Society · Newton International Fellowship scheme notes',
    'https://www.royalsociety.org/-/media/grants/newton-fellowships/newton-international-fellowships-scheme-notes.pdf', '2026 call'),
  terms: source('Royal Society · Core grant conditions',
    'https://royalsociety.org/-/media/grants/standard-conditions-of-award.pdf', 'March 2026 edition · check award terms'),
  fulbright: source('USIEF · Fulbright-Nehru Postdoctoral Research Fellowship',
    'https://usief.org.in/fulbright-fellowships/fellowships-for-indian-citizen/fulbright-nehru-postdoctoral-research-fellowships/', '2027–28 call'),
  return: source('USIEF · General prerequisites', 'https://usief.org.in/contact-us/general-prerequisites/', '2026–27 application cycle'),
  GB: source('UK Government · Visa checker', 'https://www.gov.uk/check-uk-visa'),
  atas: source('UK Government · ATAS', 'https://www.gov.uk/guidance/academic-technology-approval-scheme'),
  US: source('US Department of State · Exchange visitor visas', 'https://travel.state.gov/content/travel/en/us-visas/study/exchange.html'),
  oxford: source('University of Oxford · CUREC ethics decision flowchart',
    'https://researchsupport.admin.ox.ac.uk/files/decision-flowchart-curec'),
  stanford: source('Stanford University · IRB submission guide',
    'https://irb.stanford.edu/for-researchers/irb-application-submission-guide'),
}

export const fields = {
  origin: ['Destination', { GB: 'United Kingdom', US: 'United States', other: 'Other or unknown' }],
  award: ['Fellowship round', { newton: 'Newton International 2026', fulbright: 'Fulbright-Nehru Postdoctoral 2027–28', other: 'Different or uncertain' }],
  host: ['Host institution', { oxford: 'University of Oxford', stanford: 'Stanford University', other: 'Another host or undecided' }],
  status: ['Current milestone', { applicant: 'Considering an application', offered: 'Offer received', active: 'Research underway', extension: 'Change or extension', return: 'Returning to India', unknown: 'Unsure' }],
  evidence: ['Official instructions', { clear: 'Consistent', missing: 'Missing or unclear', conflict: 'Conflicting', exception: 'Exceptional circumstances' }],
}

const locations = { newton: 'GB', fulbright: 'US', oxford: 'GB', stanford: 'US' }

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, choices]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(choices, input[name]))) return null
  const { origin, award, host, status, evidence } = input
  const uk = origin === 'GB'
  const refs = ['india']
  if (origin !== 'other') refs.push(origin)
  if (uk) refs.push('atas')
  if (award !== 'other') refs.push(award, award === 'newton' ? 'terms' : 'return')
  if (host !== 'other') refs.push(host)
  const warnings = [
    refs.some(id => {
      const age = now - Date.parse(catalog[id]?.verified)
      return !(age >= 0 && age < 90 * day)
    }) && 'Source review overdue or date invalid. Confirm current requirements directly.',
    origin === 'other' && 'Destination not covered. Check the local immigration authority.',
    award === 'other' && 'Confirm your exact award and round with the funder.',
    origin !== 'other' && award !== 'other' && locations[award] !== origin && 'Fellowship and destination do not match.',
    origin !== 'other' && host !== 'other' && locations[host] !== origin && 'Host and destination do not match.',
    status === 'unknown' && 'Confirm your current award stage.',
    evidence === 'missing' && 'Request the missing written terms.',
    evidence === 'conflict' && 'Ask the funder, host and immigration authority to clarify conflicting instructions in writing.',
    evidence === 'exception' && 'Request an individual assessment from the relevant authority or qualified adviser.',
  ].filter(Boolean)
  const steps = []
  const links = []
  const add = (text, id = '') => {
    steps.push(text)
    links.push(id)
  }
  if (warnings.length) {
    add('Confirm the correct jurisdiction, award letter and signed host agreement.')
    add('Check urgent deadlines directly before travel, spending or a project change.')
    return { title: 'Verification needed', detail: 'Standard milestones paused.', steps, links, refs, warnings, start: 0 }
  }
  const funder = uk ? 'terms' : 'fulbright'
  add(uk ? 'Eligibility · Check doctoral and overseas residence conditions, round availability and UK sponsor support.'
    : 'Eligibility · Check the doctorate window and employment exclusions. USIEF excludes Indian central and state government employees from this round.', award)
  add(uk ? 'Application · Agree the proposal and responsibilities with the UK sponsor before applying.'
    : 'Application · Confirm one US host affiliation. USIEF recommends advance contact. Check invitation and employer endorsement instructions.', award)
  add('Acceptance · Check the written acceptance process, start date, approved costs, overlapping funding and reporting calendar before committing.', funder)
  add('Host agreement · Obtain written confirmation of dates, supervision, facilities, intellectual property and data responsibilities.')
  add(uk ? 'Immigration · Use the UK visa checker for the actual work and duration. Confirm the route with the host.'
    : 'Immigration · USIEF lists J-1 support. Confirm the sponsor, DS-2019 details and visa procedure before travel.', origin)
  if (uk) add('UK screening · Check ATAS with the host. If required, obtain clearance before conducting research.', 'atas')
  add('Insurance and tax · Check cover dates, exclusions and dependants with the insurer. Ask payroll and a cross-border tax adviser about withholding, residence and filing in both countries. Do not assume a stipend exemption.')
  if (host === 'other') add('Host unverified · Ask your own ethics office which approvals or exemptions apply before starting. Do not use another university’s process.')
  else add(uk ? 'Oxford ethics · Use the CUREC decision flowchart for projects involving people or personal data. Confirm the review route before starting.'
    : 'Stanford ethics · Submit human-subject research for IRB review before it takes place. Ask the office about any exception.', host)
  const active = steps.length
  add('Progress · Confirm report frequency, evidence of spending and supervisor sign-off. Record each submission receipt privately.', funder)
  add('Indian consular support · Use MADAD for consular assistance. Keep grant and immigration decisions with the responsible authorities.', 'india')
  const extension = steps.length
  add(uk ? 'Changes · Check the applicable award conditions and request written decisions before changing dates, budget or host. Verify visa and ATAS implications separately.'
    : 'Changes · This Fulbright-Nehru round does not permit extensions or transfer of visa sponsorship. Contact USIEF promptly if plans change.', funder)
  const close = steps.length
  add('Closeout · Confirm final research and financial reports, unspent funds, data handover and the last eligible expense date.', funder)
  if (!uk) add('Return · USIEF requires an undertaking to return to India on completion. Confirm arrangements with USIEF.', 'return')
  add(uk ? 'Return · Confirm permitted stay, departure and any home-institution obligations. Keep completion and expense records.'
    : 'Return · Ask the sponsor about the separate US two-year home-country physical presence rule under §212(e). Applicability requires individual review.', origin)
  return {
    title: fields.status[1][status],
    detail: host === 'other' ? 'Host policy unknown. Only general host questions are shown.' : 'Review earlier milestones and confirm every date against your signed terms.',
    steps, links, refs, warnings, start: { applicant: 0, offered: 2, active, extension, return: close }[status],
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
    date: dates[i] || '', text: (done[i] ? '[x] ' : '[ ] ') + step,
  })).sort((a, b) => (a.date || 'z').localeCompare(b.date || 'z'))
  return [
    'Fellowship preparation · v' + version,
    ...Object.entries(fields).map(([id, [label, choices]]) => label + ': ' + choices[input[id]]),
    result.title, ...result.warnings, result.detail,
    ...entries.map(entry => (entry.date || 'Undated') + ' · ' + entry.text),
    ...result.refs.map(id => {
      const s = sources[id]
      return s.authority + ' · effective: ' + s.effective + ' · verified: ' + s.verified + ' · ' + s.url
    }),
  ].join('\n')
}
