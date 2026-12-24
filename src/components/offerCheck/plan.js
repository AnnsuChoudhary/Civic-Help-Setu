/**
 * @typedef {'GB'|'US'|'other'} Country
 * @typedef {'India'|'England'|'United States'|'Unknown'} Jurisdiction
 * @typedef {'oxford'|'stanford'|'other'} Institution
 * @typedef {'nos'|'loan'|'family'|'other'} Funder
 * @typedef {'match'|'unknown'|'conflict'} Evidence
 * @typedef {{origin:Country,host:Institution,programme:'graduate'|'engineering'|'regulated',funding:Funder,campus:Evidence,agent:'direct'|'confirmed'|'unknown',payment:'verified'|'unknown'|'risk'}} Intake
 * @typedef {{authority:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,source:string}} Obligation
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.offerCheck.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, url, effective = 'Not established') =>
  ({ authority, url, effective, verified: '2026-12-21' })

/** @type {Record<string, Source>} */
export const sources = {
  india: source('University Grants Commission · Equivalence guidance',
    'https://www.ugc.gov.in/pdfnews/0775288_Public-Notice---Equivalence-Regulations.pdf', '2025 regulations · notice dated 2025-04-04'),
  nos: source('Ministry of Social Justice and Empowerment · National Overseas Scholarship for SC etc.',
    'https://socialjustice.gov.in/writereaddata/UploadFile/68641776927848.pdf', '2026–27 scheme year'),
  GB: source('Office for Students · England provider register',
    'https://www.officeforstudents.org.uk/for-providers/registering-with-the-ofs/the-ofs-register/'),
  degree: source('UK Government · Degree awarding bodies', 'https://www.gov.uk/check-university-award-degree'),
  sponsors: source('UK Home Office · Licensed student sponsors',
    'https://www.gov.uk/government/publications/register-of-licensed-sponsors-students'),
  US: source('US Department of Education · DAPIP accreditation database', 'https://ope.ed.gov/dapip/'),
  sevp: source('US Department of Homeland Security · School Search', 'https://studyinthestates.dhs.gov/school-search'),
  engineering: source('Engineering Council · Accreditation database', 'https://acad.engc.org.uk/public/'),
  abet: source('ABET · Programme accreditation', 'https://www.abet.org/accreditation/'),
  oxford: source('University of Oxford · Graduate offers and contracts',
    'https://www.ox.ac.uk/admissions/graduate/after-you-apply/your-offer-and-contract'),
  oxFees: source('Oxford · Graduate payments and refunds',
    'https://www.ox.ac.uk/admissions/graduate/fees-and-funding/fees-and-other-charges/payments-and-refunds'),
  oxSafety: source('Oxford · Fraud awareness', 'https://www.ox.ac.uk/students/fees-funding/assistance/scams-fraud'),
  stanford: source('Stanford Graduate Admissions · Offer response',
    'https://gradadmissions.stanford.edu/admitted-students/respond-offer-admission'),
  stanFees: source('Stanford Student Services · Official bill',
    'https://studentservices.stanford.edu/my-finances/understand-your-student-bill-and-payment-system'),
  refund: source('Stanford · Tuition refund schedule',
    'https://studentservices.stanford.edu/my-finances/refunds-and-direct-deposits/2026-2027-tuition-refund-schedule', '2026–27 only'),
  stanSafety: source('Stanford Bechtel International Center · Scam alerts',
    'https://bechtel.stanford.edu/resources/fraud-alert-scams-targeting-international-students-and-scholars'),
}

export const fields = {
  origin: ['Destination', { GB: 'UK · England only', US: 'United States', other: 'Other or unknown' }],
  host: ['Institution named in the offer', { oxford: 'University of Oxford', stanford: 'Stanford University', other: 'Other or uncertain' }],
  programme: ['Programme', { graduate: 'General graduate degree', engineering: 'Graduate engineering · accreditation claimed', regulated: 'Other or regulated profession' }],
  funding: ['Funding context', { nos: 'Social Justice Ministry · NOS 2026–27', loan: 'Education loan', family: 'Self or family', other: 'Other or uncertain' }],
  campus: ['Legal name, campus and programme records', { match: 'Independently matched', unknown: 'Not yet checked', conflict: 'Conflicting or missing listing' }],
  agent: ['Agent involvement', { direct: 'Direct application', confirmed: 'University confirmed agent role', unknown: 'Agent authority uncertain' }],
  payment: ['Payee and refund terms', { verified: 'Independently confirmed in writing', unknown: 'Not confirmed', risk: 'Changed account, personal payee or pressure' }],
}

const locations = { oxford: 'GB', stanford: 'US' }

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, choices]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(choices, input[name]))) return null
  const { origin, host, programme, funding, campus, agent, payment } = input
  const uk = origin === 'GB'
  const known = origin !== 'other'
  const matched = known && locations[host] === origin
  const fees = uk ? 'oxFees' : 'stanFees'
  const safety = uk ? 'oxSafety' : 'stanSafety'
  const accreditor = uk ? 'engineering' : 'abet'
  const refs = ['india']
  if (known) {
    refs.push(origin, uk ? 'sponsors' : 'sevp')
    if (uk) refs.push('degree')
    if (programme === 'engineering') refs.push(accreditor)
  }
  if (matched) {
    refs.push(host, fees, safety)
    if (!uk) refs.push('refund')
  }
  if (funding === 'nos') refs.push('nos')
  const stale = refs.some(id => {
    const age = now - Date.parse(catalog[id]?.verified)
    return !(age >= 0 && age < 90 * day)
  })
  const warnings = [
    payment === 'risk' && 'Possible fraud. Stop payment and verify the beneficiary through a separately obtained university contact.',
    payment === 'unknown' && 'Confirm the payee and refund terms before paying.',
    agent === 'unknown' && 'Ask admissions to confirm the agent’s appointment and permitted role directly.',
    campus === 'conflict' && 'Conflicting records. Request clarification from the regulator and awarding body. A missing listing alone does not establish fraud.',
    campus === 'unknown' && 'Check the campus, programme and awarding body independently.',
    !known && 'Unsupported destination. Identify the local education regulator.',
    host === 'other' && 'Institution outside this guide. Request confirmation directly from its registrar.',
    known && host !== 'other' && !matched && 'Institution and destination mismatch. Verify any branch or partner arrangement.',
    programme === 'regulated' && 'Confirm programme recognition with the relevant Indian and destination professional regulators.',
    funding === 'other' && 'Request the applicable funding conditions from the sponsor.',
    stale && 'Source review overdue or date invalid. Recheck current official records.',
  ].filter(Boolean)
  /** @type {Obligation[]} */
  const items = []
  const add = (text, source = '') => items.push({ text, source })
  add('Compare the legal institution name, campus address, degree issuer, course title, delivery mode and intake with independently obtained records.')
  if (!stale && known) {
    if (uk) {
      add('England · Search the OfS register using the provider’s legal name. Inspect degree-awarding powers.', 'GB')
      add('Confirm who awards the degree if a different college teaches the course.', 'degree')
    } else {
      add('United States · Search DAPIP for the institution and programme. Match the location and dates and confirm discrepancies with the accrediting agency.', 'US')
    }
    if (programme === 'engineering') {
      add(uk ? 'Engineering · Match the exact course, award, location and entry year in the Engineering Council database.'
        : 'Engineering · ABET accredits programmes. Check the exact programme and campus rather than relying on the university name.', accreditor)
    }
    add(uk ? 'Visa check · For the Student route, check the sponsor separately on the Home Office register.'
      : 'Visa check · For F or M study, check the relevant campus in SEVP School Search separately from accreditation.', uk ? 'sponsors' : 'sevp')
  }
  if (!stale && matched) {
    add(uk ? 'Offer · Compare the graduate letter with Oxford Self-Service and your entry-year contract. Confirm outstanding conditions directly.'
      : 'Offer · Use Stanford Graduate Admissions to check the exact programme and entry term against the offer.', host)
    add('Safety · Treat guaranteed admission, pressure to pay or requests for login codes as warning signs. Keep the messages privately.', safety)
    add(uk ? 'Fees · Oxford graduate fees usually go to the college, with course exceptions. Confirm the invoice issuer and written cancellation and refund terms.'
      : 'Fees · Compare the invoice and beneficiary with the official Stanford Axess bill. Verify differences with Student Services.', fees)
    if (!uk) add('Refunds · Check the schedule for your actual year and quarter. The linked 2026–27 tuition schedule may not cover a separate deposit.', 'refund')
  }
  if (agent !== 'direct') add('Agent · Check whether the university permits the agent to collect money. Get a separate contract and written refund policy for agent fees.')
  if (!stale && funding === 'nos') add('Indian scheme · Check the unconditional offer, 2026 QS campus ranking and applicable selection round in the NOS guidelines. Funding criteria do not establish recognition.', 'nos')
  if (funding === 'loan') add('Lender policy · Ask your bank to confirm the campus, programme and disbursement conditions in writing. Loan approval is not a recognition decision.')
  if (funding === 'family') add('Family planning · Agree who checks the invoice and keeps the receipt. Confirm where any refund would go.')
  if (!stale) add('Indian use · Check whether UGC equivalence applies to the qualification. Ask the intended employer, university or professional regulator separately.', 'india')
  add('Record the source, written response and date privately. Confirm deposit deductions, withdrawal deadlines and visa refusal terms before committing.')
  return {
    jurisdiction: uk ? 'England' : known ? 'United States' : 'Unknown',
    title: warnings.length ? 'Pause before paying' : 'Review your evidence',
    detail: 'These checks are recommendations. Consult the applicable scheme guidelines and your university contract for binding terms. Completing the list does not authenticate an offer.',
    steps: items.map(item => item.text), links: items.map(item => item.source), refs, warnings,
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
    'Offer checks · v' + version,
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
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Civic Help Setu//Offer//EN']
  dates.forEach((date, i) => {
    if (!date || !validDate(date) || done[i] || reminder(date, false, now) === 'Past target') return
    lines.push('BEGIN:VEVENT', 'UID:' + crypto.randomUUID() + '@civic.local', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + date.replaceAll('-', ''), 'SUMMARY:Review verification task ' + (i + 1),
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Review verification task',
      'END:VALARM', 'END:VEVENT')
  })
  return lines.length === 3 ? '' : [...lines, 'END:VCALENDAR', ''].join('\r\n')
}
