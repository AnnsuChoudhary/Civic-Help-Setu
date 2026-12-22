/**
 * @typedef {'GB'|'US'|'other'} Country
 * @typedef {'oxford'|'stanford'|'other'} Institution
 * @typedef {'sbi'|'loan'|'family'|'sponsor'|'unknown'} Funder
 * @typedef {'clear'|'missing'|'conflict'|'fraud'} Evidence
 * @typedef {{origin:Country,host:Institution,programme:'taught'|'research'|'other',funding:Funder,payer:'resident'|'minor'|'institution'|'unknown',status:'invoice'|'funds'|'transfer'|'receipt'|'unknown',evidence:Evidence}} Intake
 * @typedef {{authority:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,source:string}} Obligation
 * @typedef {{title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[],start:number}} Workflow
 */
export const key = 'civic.feeReadiness.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, url, effective = 'Not established') =>
  ({ authority, url, effective, verified: '2026-12-21' })

/** @type {Record<string, Source>} */
export const sources = {
  rbi: source('Reserve Bank of India · LRS Master Direction',
    'https://www.rbi.org.in/scripts/BS_ViewMasterDirections.aspx?id=10192', 'Not stated here · updated 2024-09-06'),
  sbi: source('State Bank of India · Global Ed-Vantage terms',
    'https://sbi.bank.in/documents/16012/49183003/MITC-Global%2BEd-Vantage-%2BNov%272024.pdf/5df57fed-7229-40ca-b367-ccfd7d267264?t=1734939448211',
    'November 2024 edition · check sanction letter'),
  GB: source('UK Home Office · Student route guidance',
    'https://www.gov.uk/government/publications/student-route-caseworker-guidance/student-and-child-student'),
  US: source('US Department of Homeland Security · Form I-20 evidence',
    'https://studyinthestates.dhs.gov/assets/sevp_ask_the_experts_form_i20_webinar_script_10_5_17.pdf#page=14'),
  oxford: source('University of Oxford · Graduate payments and refunds',
    'https://www.ox.ac.uk/admissions/graduate/fees-and-funding/fees-and-other-charges/payments-and-refunds'),
  stanford: source('Stanford Student Services · Student bill',
    'https://studentservices.stanford.edu/my-finances/understand-your-student-bill-and-payment-system'),
  contract: source('Stanford Student Services · Third-party invoicing',
    'https://studentservices.stanford.edu/my-finances/other-funding-sources/third-party-contract-invoicing'),
  oxSafety: source('Oxford · Fraud awareness', 'https://www.ox.ac.uk/students/fees-funding/assistance/scams-fraud'),
  usSafety: source('Stanford Bechtel International Center · Fraud alert',
    'https://bechtel.stanford.edu/resources/fraud-alert-scams-targeting-international-students-and-scholars'),
}

export const fields = {
  origin: ['Destination', { GB: 'United Kingdom', US: 'United States', other: 'Other or unsure' }],
  host: ['Institution', { oxford: 'University of Oxford', stanford: 'Stanford University', other: 'Other or unverified' }],
  programme: ['Graduate programme', { taught: 'Taught graduate course', research: 'Research degree', other: 'Other or unknown' }],
  funding: ['Funding', { sbi: 'SBI Global Ed-Vantage', loan: 'Another education loan', family: 'Personal or family funds', sponsor: 'Direct institutional sponsorship', unknown: 'Unconfirmed or mixed' }],
  payer: ['Who remits the funds?', { resident: 'Resident individual in India', minor: 'Resident minor in India', institution: 'Institution paying directly', unknown: 'Non-resident or unclear' }],
  status: ['Current stage', { invoice: 'Invoice review', funds: 'Arrange funding', transfer: 'Prepare remittance', receipt: 'Reconcile payment', unknown: 'Unsure' }],
  evidence: ['Payment instructions', { clear: 'Independently verified', missing: 'Missing or unchecked', conflict: 'Conflicting', fraud: 'Suspicious or changed payee' }],
}

const locations = { oxford: 'GB', stanford: 'US' }

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, options]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(options, input[name]))) return null
  const { origin, host, programme, funding, payer, status, evidence } = input
  const uk = origin === 'GB'
  const sponsor = funding === 'sponsor'
  const safety = host === 'oxford' ? 'oxSafety' : host === 'stanford' ? 'usSafety' : ''
  const refs = ['rbi']
  if (origin !== 'other') refs.push(origin)
  if (host !== 'other') refs.push(host, safety)
  if (funding === 'sbi') refs.push('sbi')
  if (host === 'stanford' && sponsor) refs.push('contract')
  const warnings = [
    evidence === 'fraud' && 'Possible fraud. Stop the transfer. Contact the bank and official fees office independently. Preserve messages and receipts privately.',
    evidence === 'conflict' && 'Conflicting instructions. Request written clarification from both the bank and the institution.',
    evidence === 'missing' && 'Verify the original invoice and beneficiary independently before paying.',
    refs.some(id => {
      const age = now - Date.parse(catalog[id]?.verified)
      return !(age >= 0 && age < 90 * day)
    }) && 'Source review overdue or date invalid. Confirm current requirements directly.',
    origin === 'other' && 'Unsupported destination. Check the local immigration authority.',
    host === 'other' && 'Unknown institution. Verify recognition and payment instructions directly with the relevant authorities.',
    host !== 'other' && origin !== 'other' && locations[host] !== origin && 'Institution and destination do not match.',
    programme === 'other' && 'Programme outside this graduate guide. Request the correct fee schedule.',
    funding === 'unknown' && 'Confirm each funding source and the portion it covers.',
    payer === 'unknown' && 'Ask an authorised bank to determine the applicable remittance route and residence status.',
    sponsor !== (payer === 'institution') && 'Confirm who is sending the funds and whether the sponsor pays directly.',
    status === 'unknown' && 'Confirm the transaction stage, especially whether a transfer is pending.',
  ].filter(Boolean)
  /** @type {Obligation[]} */
  const items = []
  const add = (text, source = '') => items.push({ text, source })
  const stages = { invoice: 0 }
  if (warnings.length) {
    add('Safety · Avoid pressure, unofficial discounts and payment links in unexpected messages. Never share login codes.', safety)
    add('Confirm the status of any earlier payment before retrying. Seek qualified advice on disputed liability.')
  } else {
    add(uk ? 'Institution · Oxford graduate fees usually go to the college. Confirm whether your course instead bills through Saïd Business School or Continuing Education.'
      : 'Institution · Check the official Axess student bill and the payment instructions in Stanford’s billing system.', host)
    add(programme === 'research'
      ? 'Planning · Confirm the research fee period, thesis submission date and any continuation charges with the department.'
      : 'Planning · Match the offer, deposit credits, term invoice, currency, due date and student reference. Confirm refund terms.', host)
    stages.funds = items.length
    if (funding === 'sbi') {
      add('Lender · Check the signed sanction, margin contribution and release schedule. SBI may consider early disbursement when required by the university or visa authority. Its cited terms require the visa before the second release.', 'sbi')
    } else if (funding === 'loan') {
      add('Lender terms unknown · Ask your bank for its sanction conditions, margin, invoice requirements and instalment release dates. Do not assume another lender’s policy.')
    } else if (sponsor) {
      add(uk ? 'Planning · Confirm sponsor billing instructions with the college and obtain written acceptance of covered charges.'
        : 'Institution · Stanford may invoice eligible third-party sponsors separately. Confirm contract acceptance and uncovered charges.', uk ? host : 'contract')
    } else add('Planning · Agree the payer, available funds and payment schedule with your family before initiating a transfer.')
    if (funding === 'loan' || funding === 'sbi') add('Planning · Coordinate the disbursement request with the branch and fees office. Confirm who pays any shortfall and retain the release advice.')
    stages.transfer = items.length
    add('Fraud check · Verify beneficiary changes through a known official contact. Reject requests for credentials or discounted payments through strangers.', safety)
    if (!sponsor) {
      add('Indian rules · For a resident individual using LRS, confirm the authorised dealer branch, Form A2 and PAN requirements with the bank. Keep the institution estimate for education remittance review.', 'rbi')
      if (payer === 'minor') add('RBI · For a minor remitter, the natural guardian must countersign Form A2.', 'rbi')
      add('Planning · Ask the authorised dealer about remaining annual capacity, the education estimate route, exchange rate, intermediary deductions and the net amount credited.', 'rbi')
    } else add('Planning · Confirm the sponsor’s payment route and proof of transfer. Do not apply individual LRS instructions to an institutional payer.')
    add('Private provider · Confirm quote expiry, settlement time, charges and refund handling in writing. Ask a qualified adviser about tax collection and reporting for your circumstances.')
    stages.receipt = items.length
    add('Reconcile · Match the bank reference and debit advice to the university ledger. Obtain an official receipt and resolve shortfalls before paying again.', host)
    add(uk ? 'UK Student route · For course fees already paid, check confirmation on the CAS or obtain the sponsor’s receipt showing the amount paid.'
      : 'US student route · For Form I-20, confirm the financial support evidence with the designated school official. A payment receipt alone does not guarantee a visa.', origin)
  }
  return {
    title: warnings.length ? 'Verification needed' : fields.status[1][status],
    detail: warnings.length ? 'Payment instructions paused.' : 'Check the applicable rules and signed terms. Planning prompts are recommendations.',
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
    'Fee readiness · v' + version,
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
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Civic Help Setu//Fees//EN']
  dates.forEach((date, i) => {
    if (!date || !validDate(date) || done[i] || reminder(date, false, now) === 'Past target') return
    lines.push('BEGIN:VEVENT', 'UID:' + crypto.randomUUID() + '@civic.local', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + date.replaceAll('-', ''), 'SUMMARY:Review study task ' + (i + 1),
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Review study task',
      'END:VALARM', 'END:VEVENT')
  })
  return lines.length === 3 ? '' : [...lines, 'END:VCALENDAR', ''].join('\r\n')
}
