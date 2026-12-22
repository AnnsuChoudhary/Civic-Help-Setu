/**
 * @typedef {'GB'|'US'|'other'} Country
 * @typedef {'oxford'|'stanford'|'other'} Institution
 * @typedef {'nos'|'fulbright'|'other'} Funder
 * @typedef {'clear'|'missing'|'conflict'|'exception'} Evidence
 * @typedef {{origin:Country,host:Institution,award:Funder,status:'offered'|'active'|'extension'|'return'|'service'|'unknown',evidence:Evidence}} Intake
 * @typedef {{authority:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,source:string}} Obligation
 * @typedef {{title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[],start:number}} Workflow
 */
export const key = 'civic.scholarship.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, url, effective = 'Not established') =>
  ({ authority, url, effective, verified: '2026-12-21' })

/** @type {Record<string, Source>} */
export const sources = {
  nos: source('Ministry of Social Justice and Empowerment · National Overseas Scholarship for SC etc.',
    'https://socialjustice.gov.in/writereaddata/UploadFile/68641776927848.pdf', '2026–27 scheme year'),
  fulbright: source('USIEF · Fulbright-Nehru Master’s',
    'https://usief.org.in/fulbright-fellowships/fellowships-for-indian-citizen/fulbright-nehru-masters-fellowships/', '2026–27 round'),
  GB: source('UK Home Office · Student sponsor duties',
    'https://www.gov.uk/government/publications/student-sponsor-guidance/sponsorship-duties-accessible'),
  US: source('US Department of Homeland Security · Form I-20 instructions',
    'https://studyinthestates.dhs.gov/assets/sample_formi20.pdf#page=3'),
  exchange: source('US Department of State · Exchange visitor visas',
    'https://travel.state.gov/content/travel/en/us-visas/study/exchange.html'),
  oxford: source('University of Oxford · Degree certificates and letters',
    'https://www.ox.ac.uk/students/graduation/certificates'),
  stanford: source('Stanford Student Services · Certifications and verifications',
    'https://studentservices.stanford.edu/my-academics/request-transcripts-certifications/certifications-and-verifications'),
}

export const fields = {
  origin: ['Study destination', { GB: 'United Kingdom', US: 'United States', other: 'Other or unsure' }],
  award: ['Funding programme', {
    nos: 'Social Justice Ministry · NOS for SC etc. 2026–27',
    fulbright: 'USIEF · Fulbright-Nehru Master’s 2026–27', other: 'Another scheme or year',
  }],
  host: ['Institution', { oxford: 'University of Oxford', stanford: 'Stanford University', other: 'Other or unknown' }],
  status: ['Stage', { offered: 'Award and bond', active: 'Studying abroad', extension: 'Deferment or exception',
    return: 'Completion and return', service: 'Service and release', unknown: 'Not sure' }],
  evidence: ['Award and bond terms', { clear: 'Checked and consistent', missing: 'Incomplete or uncertain',
    conflict: 'Conflicting instructions', exception: 'Exceptional case or potential default' }],
}

const locations = { oxford: 'GB', stanford: 'US' }

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, options]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(options, input[name]))) return null
  const { origin, award, host, status, evidence } = input
  const nos = award === 'nos'
  const visa = origin === 'US' && award === 'fulbright' ? 'exchange' : origin
  const refs = [award, host, visa].filter(id => id !== 'other')
  const warnings = [
    refs.some(id => {
      const age = now - Date.parse(catalog[id]?.verified)
      return !(age >= 0 && age < 90 * day)
    }) && 'Source review overdue or date invalid. Recheck current terms.',
    origin === 'other' && 'Destination outside reviewed coverage.',
    award === 'other' && 'Unknown award or round. Do not import another scheme’s clauses.',
    award === 'fulbright' && origin === 'GB' && 'This Fulbright-Nehru round covers US study.',
    host !== 'other' && origin !== 'other' && locations[host] !== origin && 'Institution and destination do not match.',
    status === 'unknown' && 'Confirm your stage with the award administrator.',
    evidence === 'missing' && 'Obtain the signed terms and amendments.',
    evidence === 'conflict' && 'Request written clarification of conflicting instructions from the funder and institution.',
    evidence === 'exception' && 'Seek urgent funder and qualified legal review before relying on a waiver or assuming liability.',
  ].filter(Boolean)
  /** @type {Obligation[]} */
  const items = []
  const add = (text, source = '') => items.push({ text, source })
  const stages = { offered: 0 }
  if (warnings.length) {
    add('Preparation · Gather the award, signed bond, service agreement and any written decisions privately.')
    add('Preparation · Confirm time-sensitive obligations with the responsible authorities now.')
  } else {
    add(nos
      ? 'Scheme · Check the award confirmation specimens. The guidelines call for two notarised bonds covering two sureties. Keep the undertaking and solvency evidence privately.'
      : 'Funder · Review the award letter for funding limits, return commitments and any separate employer bond. Confirm any service clause in writing.', award)
    add('Planning · Record acceptance, study leave and funding dates from your documents. Keep copies of any amendments.')
    stages.active = items.length
    add(nos
      ? 'Scheme · The Indian mission obtains twice-yearly progress reports from the institution. Maintenance payments depend on reporting. Confirm the next reporting date and retain acknowledgement.'
      : 'Planning · Ask USIEF and your adviser for the reporting schedule, required academic evidence and submission receipts.', award)
    add(origin === 'GB'
      ? 'UK immigration · If on the Student route, check sponsorship and reporting implications with the university before changing or interrupting study.'
      : nos ? 'US immigration · If on F-1 status, check the I-20 end date and consult the designated school official before any extension. Confirm other visa types separately.'
        : 'US immigration · This award includes J-1 support. Ask the sponsor about programme changes and whether the separate two-year home-country presence rule applies.', visa)
    stages.extension = items.length
    add(nos
      ? 'Scheme · An essential study extension needs institution and Indian mission recommendations. India’s government decides. The extension provision excludes funding except return airfare.'
      : 'Planning · Ask USIEF whether deferment or an exception is available. Confirm sponsor and university approval separately.', award)
    add('Planning · Record the reason, requested dates, supporting evidence, request receipt and written decision privately. A request alone is not approval.')
    stages.return = items.length
    if (host === 'other') add('Host unknown · Ask the registrar for acceptable completion proof and confirm recognition with the funder.')
    else add(host === 'oxford'
      ? 'Host · Check Oxford’s digital degree confirmation letter option. Confirm the funder accepts it before relying on it.'
      : 'Host · Request the appropriate Stanford degree certification. Check whether interim completion evidence is acceptable.', host)
    add(nos
      ? 'Scheme · Return to India within 30 days of course completion. Confirm the completion date and travel arrangements with the mission. Retain completion and arrival proof.'
      : 'Funder · The programme expects a return and contribution to India. Confirm the specific travel and reporting dates in your signed undertaking.', award)
    stages.service = items.length
    if (nos) {
      add('Scheme · Stay in India for at least one year and look for government service opportunities. This clause does not promise a job.', award)
      add('Conditional service · A prior government servant continuing in government service on return must serve the government. Check any separate employer bond and release terms.', award)
    } else add('Planning · Confirm whether a separate employer service period applies. Do not use the NOS residence period.')
    add('Planning · Request written closure from the funder and any employer. Keep service records and bond release evidence if applicable.')
  }
  return {
    title: warnings.length ? 'Verification needed' : fields.status[1][status],
    detail: warnings.length ? 'Standard milestones paused.' : 'Scheme terms apply to the named round. Planning prompts are recommendations. Verify your signed award and any approved changes.',
    steps: items.map(item => item.text), links: items.map(item => item.source), start: stages[status] ?? 0,
    refs, warnings,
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
    'Scholarship obligations · v' + version,
    ...Object.entries(fields).map(([id, [label, choices]]) => label + ': ' + choices[input[id]]),
    result.title, ...result.warnings, result.detail,
    ...entries.map(entry => (entry.date || 'Undated') + ' · ' + entry.text),
    ...result.refs.map(id => {
      const s = sources[id]
      return s.authority + ' · effective: ' + s.effective + ' · verified: ' + s.verified + ' · ' + s.url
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
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Civic Help Setu//Scholarship//EN']
  dates.forEach((date, i) => {
    if (!date || !validDate(date) || done[i] || reminder(date, false, now) === 'Past target') return
    lines.push('BEGIN:VEVENT', 'UID:' + crypto.randomUUID() + '@civic.local', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + date.replaceAll('-', ''), 'SUMMARY:Review scholarship task ' + (i + 1),
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Review scholarship task',
      'END:VALARM', 'END:VEVENT')
  })
  return lines.length === 3 ? '' : [...lines, 'END:VCALENDAR', ''].join('\r\n')
}
