/**
 * @typedef {'US'|'GB'|'other'} Country
 * @typedef {'United States'|'United Kingdom'|'Unknown'} Jurisdiction
 * @typedef {'visit'|'study'|'other'} Category
 * @typedef {'US Department of State'|'UK Government'} Authority
 * @typedef {'214b'|'missing'|'processing'|'funds'|'purpose'|'unknown'|'conflict'|'sensitive'} Evidence
 * @typedef {{origin:Country, category:Category, reason:Evidence, review:'yes'|'no'|'unknown'}} Intake
 * @typedef {{authority:Authority,url:string,effective:string,verified:string}} Source
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.visaRefusal.v1'
export const version = '1.0'
const day = 86400000
const us = 'US Department of State'
const uk = 'UK Government'
const source = (authority, name, url) => ({
  authority, name, url, effective: 'No effective date established', verified: '2026-12-21',
})

/** @type {Record<string, Source & {name:string}>} */
export const sources = {
  US: source(us, 'Visa denials', 'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/visa-denials.html'),
  USvisit: source(us, 'Visitor visa', 'https://travel.state.gov/content/travel/en/us-visas/tourism-visit/visitor.html'),
  USstudy: source(us, 'Student visa', 'https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html'),
  GB: source(uk, 'Administrative review outside the UK', 'https://www.gov.uk/ask-for-a-visa-administrative-review/if-youre-outside-the-uk'),
  appeal: source(uk, 'Tribunal appeal routes', 'https://www.gov.uk/immigration-asylum-tribunal'),
  GBvisit: source(uk, 'Standard Visitor', 'https://www.gov.uk/standard-visitor'),
  GBstudy: source(uk, 'Student visa', 'https://www.gov.uk/student-visa'),
}

export const fields = {
  origin: ['Destination', { US: 'United States', GB: 'United Kingdom', other: 'Other or unknown' }],
  category: ['Visa purpose', { visit: 'Visit (US B or UK Standard Visitor)', study: 'Study (US F/M or UK Student)', other: 'Other or unclear' }],
  reason: ['What does the notice say?', {
    '214b': 'US · 214(b) qualifications or ties',
    missing: 'US · 221(g) documents requested',
    processing: 'US · 221(g) administrative processing only',
    funds: 'UK · Insufficient financial evidence',
    purpose: 'UK · Purpose of stay questioned',
    unknown: 'Other or unclear reason', conflict: 'Multiple or conflicting instructions',
    sensitive: 'Deception, ban or another sensitive issue',
  }],
  review: ['UK only · Applied outside the UK, still outside and letter offers administrative review?', {
    yes: 'Yes to all three', no: 'No or outside this route', unknown: 'Unsure',
  }],
}

export const evidence = {
  USvisit: 'B visitor · Check the trip purpose, ability to cover costs and plans to leave after the visit.',
  USstudy: 'F/M student · Check Form I-20, academic preparation, costs and plans after study.',
  GBvisit: 'Standard Visitor · Compare the permitted activity, trip costs and plans to leave at the end of the visit.',
  GBstudy: 'Student · Check the licensed sponsor’s course offer and funds for tuition and living costs.',
}

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, choices]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(choices, input[name]))) return null
  const { origin, category, reason, review } = input
  const british = origin === 'GB'
  const supported = origin !== 'other' && category !== 'other'
  const categoryId = origin + category
  const refs = origin === 'other' ? [] : [origin]
  if (british) refs.push('appeal')
  if (supported) refs.push(origin + 'visit', origin + 'study')
  const stale = refs.some(id => {
    const age = now - Date.parse(catalog[id]?.verified)
    return !(age >= 0 && age < 90 * day)
  })
  const mismatch = british ? ['214b', 'missing', 'processing'].includes(reason)
    : ['funds', 'purpose'].includes(reason)
  const warnings = [
    !supported && 'Unsupported country or category. Check the issuing immigration authority’s own guidance.',
    supported && (mismatch || reason === 'conflict' || (british && review === 'yes' && category === 'visit')) &&
      'Conflicting instructions or route. Ask the issuing authority to reconcile them immediately.',
    reason === 'unknown' && 'Reason unclear. Request the exact grounds from the issuing office.',
    reason === 'sensitive' && 'Seek qualified immigration advice urgently before responding or applying again.',
    stale && 'Source review overdue or date invalid. Confirm current instructions directly.',
  ].filter(Boolean)
  const steps = []
  const links = []
  function add(text, id = '') {
    steps.push(text)
    links.push(id)
  }
  add('Keep the original decision privately. Note the issue date, receipt date and every stated deadline separately. Check urgent dates now.')
  if (!warnings.length) {
    if (reason === '214b') {
      add('Section 214(b) can mean qualifications or intent to leave were not established. There is no appeal for this refusal.', 'US')
      add('Before reapplying, identify new information or significant changes. A fresh application and fee are needed.', 'US')
    } else if (reason === 'missing') {
      add('Section 221(g) · Follow the consulate’s instructions for supplying the missing items so it can reassess the case.', 'US')
      add('Submit requested information within one year of refusal. After that window a new application and fee are required.', 'US')
    } else if (reason === 'processing') {
      add('Section 221(g) · Additional checks are pending. Timing varies. Monitor consular messages and follow any further requests.', 'US')
    } else {
      add('Tribunal appeals are limited to specific decisions. Check your notice and the tribunal’s list before assuming you can appeal.', 'appeal')
      add(reason === 'funds' ? 'Match each questioned expense to its funding source and explain any gaps in the record.'
        : 'Compare the stated purpose with your original dates and activities. Identify any inconsistencies.')
      if (review === 'yes') {
        add('For an eligible overseas administrative review, apply within 28 days of receiving the decision. Verify the instructions in your letter immediately.', 'GB')
        add('Another immigration or visa application cancels a pending administrative review. Check your options before reapplying.', 'GB')
      } else {
        add('Review availability is unconfirmed. Check the letter immediately for administrative review instructions. This overseas route may not apply.', 'GB')
      }
    }
    add(evidence[categoryId], categoryId)
  }
  add('Check the notice for any appeal, review, waiting period or restriction before taking action. Seek qualified advice if unclear. Do not assume a right to reapply.')
  add('Keep an accurate refusal history and answer future questions truthfully. Never conceal a refusal or alter evidence.')
  return {
    jurisdiction: british ? 'United Kingdom' : origin === 'US' ? 'United States' : 'Unknown',
    title: warnings.length ? 'Confirm the decision before proceeding' : 'Review your next steps',
    detail: 'Dates you choose are planning targets. No general waiting period is assumed. Only the destination authority decides your case.',
    steps, links, refs, warnings,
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
    'Visa refusal checklist · v' + version,
    ...Object.entries(fields).filter(([id]) => id !== 'review' || input.origin === 'GB').map(([id, [label, choices]]) => label + ': ' + choices[input[id]]),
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
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Civic Help Setu//VisaRefusal//EN']
  dates.forEach((date, i) => {
    if (!date || !validDate(date) || done[i] || reminder(date, false, now) === 'Past target') return
    lines.push('BEGIN:VEVENT', 'UID:' + crypto.randomUUID() + '@civic.local', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + date.replaceAll('-', ''), 'SUMMARY:Review verification task ' + (i + 1),
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Review verification task',
      'END:VALARM', 'END:VEVENT')
  })
  return lines.length === 3 ? '' : [...lines, 'END:VCALENDAR', ''].join('\r\n')
}
