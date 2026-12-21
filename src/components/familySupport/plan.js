/**
 * @typedef {'GB'|'AU'|'other'} Jurisdiction
 * @typedef {'maintenance'|'custody'|'abuse'|'guardian'|'move'} FamilyIssue
 * @typedef {'none'|'order'|'unknown'|'conflict'} Evidence
 * @typedef {{origin:Jurisdiction, event:FamilyIssue, evidence:Evidence}} Intake
 * @typedef {{authority:string, url:string, effective:string, verified:string}} Source
 * @typedef {{title:string, detail:string, warnings:string[], steps:string[], refs:string[], links:string[]}} Workflow
 */
export const key = 'civic.resources.v1'
export const version = '1.0'
const day = 86400000
const uk = 'https://www.gov.uk/'
const source = (authority, url, effective = 'not stated') =>
  ({ authority, url, effective, verified: '2026-12-21' })

export const emergencies = ['india', 'britain', 'australia']
/** @type {Record<string, Source>} */
export const sources = {
  india: source('India · ERSS 112', 'https://112.gov.in/'),
  britain: source('UK · Home Office 999 and domestic abuse support', uk + 'guidance/domestic-abuse-how-to-get-help'),
  australia: source('Australia · Triple Zero 000', 'https://www.triplezero.gov.au/'),
  court: source('India Code · Family Courts Act §7', 'https://www.indiacode.nic.in/handle/123456789/1844', 'varies by area'),
  aid: source('India · National Legal Services Authority', 'https://nalsa.gov.in/legal-aid/'),
  GB: source('GOV.UK · Legal aid', uk + 'legal-aid'),
  AU: source('Legal Aid NSW · Family support', 'https://www.legalaid.nsw.gov.au/my-problem-is-about/my-family-or-relationship'),
  gbSupport: source('GOV.UK · Maintenance abroad', uk + 'child-maintenance-if-one-parent-lives-abroad'),
  gbChild: source('GOV.UK · Child arrangements', uk + 'looking-after-children-divorce'),
  gbGuardian: source('GOV.UK · Special guardianship', uk + 'apply-special-guardian'),
  gbTravel: source('GOV.UK · Travel permission', uk + 'permission-take-child-abroad'),
  auSupport: source('Services Australia · International child support',
    'https://www.servicesaustralia.gov.au/child-support-when-parents-and-children-live-outside-australia'),
  auGuardian: source('NSW Department of Communities and Justice · Guardianship orders',
    'https://dcj.nsw.gov.au/children-and-families/guardianship/guardianship-orders.html'),
  auChild: source('Federal Circuit and Family Court of Australia · Children',
    'https://www.fcfcoa.gov.au/fl/children/overview'),
  auSafety: source('Australia · 1800RESPECT', 'https://1800respect.org.au/'),
  auTravel: source('Australian Attorney-General’s Department · International parental child abduction',
    'https://www.ag.gov.au/families-and-marriage/international-family-law-and-children/international-parental-child-abduction'),
  treaty: source('HCCH · 1980 Child Abduction Convention status',
    'https://www.hcch.net/en/instruments/conventions/status-table/?cid=24', 'UK 1986-08-01 · Australia 1987-01-01'),
}

export const fields = {
  origin: ['Jurisdiction connected with India', {
    GB: 'UK · England and Wales', AU: 'Australia · New South Wales', other: 'Other or unsure',
  }],
  event: ['Support needed', {
    maintenance: 'Maintenance', custody: 'Child custody', abuse: 'Domestic violence',
    guardian: 'Guardianship', move: 'International child relocation',
  }],
  evidence: ['Orders or official instructions', {
    none: 'No known order', order: 'Existing order', unknown: 'Unsure or private', conflict: 'Conflicting directions',
  }],
}

const routes = {
  maintenance: ['gbSupport', 'auSupport', 'Ask about child support across borders. For spousal maintenance, request separate advice on payment and enforcement.'],
  custody: ['gbChild', 'auChild', 'Ask a family lawyer about parenting arrangements, safe contact and which court can hear the case.'],
  abuse: ['britain', 'auSafety', 'Use a safe device to contact a specialist domestic abuse service about safety planning and protective options.'],
  guardian: ['gbGuardian', 'auGuardian', 'Ask whether guardianship or another care arrangement fits and who can make decisions abroad.'],
  move: ['gbTravel', 'auTravel', 'Seek urgent advice about consent, travel restrictions and existing orders before any move.'],
}

export function overdue(record, now) {
  const elapsed = now - Date.parse(record?.verified)
  return !(elapsed >= 0 && elapsed < 90 * day)
}

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, options]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(options, input[name]))) return null
  const { origin, event, evidence } = input
  const supported = origin !== 'other'
  const [gb, au, advice] = routes[event]
  const local = origin === 'GB' ? gb : au
  const refs = ['aid']
  if (event !== 'abuse') refs.push('court')
  if (supported) {
    refs.push(origin)
    if (local !== origin) refs.push(local)
    if (event === 'move') refs.push('treaty')
  }
  const warnings = [
    !supported && 'Unsupported area. Ask local legal aid for a cross-border specialist.',
    evidence === 'unknown' && 'Order status unclear. Seek confidential advice before acting.',
    evidence === 'conflict' && 'Conflicting directions. Seek urgent advice from counsel in both places before acting.',
    refs.some(id => overdue(catalog[id], now)) && 'Source review overdue or date invalid. Confirm current instructions directly.',
  ].filter(Boolean)
  const steps = []
  const links = []
  function add(text, id = '') {
    steps.push(text)
    links.push(id)
  }
  if (event === 'abuse' || event === 'move') add(advice, supported ? local : '')
  if (!warnings.length) {
    if (event !== 'abuse' && event !== 'move') add(advice, local)
    if (event === 'move') {
      add('The HCCH table lists the UK and Australia but does not list India for the 1980 Child Abduction Convention. Ask about other remedies. This does not decide custody.', 'treaty')
    }
    if (event !== 'abuse') add('Indian law · Ask Indian counsel whether a Family Court has jurisdiction under section 7.', 'court')
  } else {
    add('Ask a qualified local adviser to clarify the uncertainties above. Do not delay urgent safety help.')
  }
  if (evidence === 'order') add('If safe, ask counsel to review the order, dates and restrictions and check recognition separately in each place.')
  if (supported) add('Local support · Ask about legal aid, safe contact arrangements and any urgent deadlines.', origin)
  add('India · Ask NALSA about assistance through the relevant State or District Legal Services Authority.', 'aid')
  add('If safe, prepare a private chronology and a list of available records for your adviser. Do not upload them here.')
  return {
    title: warnings.length ? 'Verify with a specialist' : fields.event[1][event],
    detail: 'Where people live, where a child usually lives and existing court proceedings can affect jurisdiction. Ask counsel in each place.',
    warnings, refs, steps, links,
  }
}

export function resume(raw, now = Date.now()) {
  const saved = JSON.parse(raw)
  const current = plan(saved?.input, now)
  if (!current || saved.version !== version || !Number.isSafeInteger(saved.time) ||
      now < saved.time || now - saved.time >= day ||
      !Array.isArray(saved.done) || saved.done.length !== plan(saved.input, saved.time)?.steps.length ||
      !saved.done.every(value => typeof value === 'boolean')) throw Error('Invalid or expired plan')
  const input = Object.fromEntries(Object.keys(fields).map(name => [name, saved.input[name]]))
  return { input, done: current.title === saved.title && current.steps.length === saved.done.length ? saved.done : [] }
}

export function timeline(input, result, done) {
  return [
    'India · Preparation only · v' + version,
    ...Object.entries(fields).map(([id, [label, choices]]) => label + ': ' + choices[input[id]]),
    result.title, ...result.warnings, result.detail,
    ...result.steps.map((step, i) => (i + 1) + (done[i] ? '. [x] ' : '. [ ] ') + step),
    ...result.refs.map(id => {
      const s = sources[id]
      return s.authority + ' · effective: ' + s.effective + ' · verified: ' + s.verified + ' · ' + s.url
    }),
  ].join('\n')
}
