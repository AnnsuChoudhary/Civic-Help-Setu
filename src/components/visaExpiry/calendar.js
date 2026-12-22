/**
 * @typedef {'US'|'GB'|'other'} Country
 * @typedef {'visit'|'study'|'work'|'other'} Category
 * @typedef {'United States'|'United Kingdom'|'Unknown'} Jurisdiction
 * @typedef {'US Department of State'|'USAGov'|'UK Government'} Authority
 * @typedef {{authority:Authority,name:string,url:string,verified:string,effective:string}} Source
 * @typedef {{country:Country,purpose:Category,kind:'visa'|'stay'|'work'|'renewal',status:'dated'|'unknown'|'conflict',date:string,lead:string,notice:string}} Evidence
 * @typedef {{entry:Evidence,at:number,done:boolean}} Revision
 * @typedef {Revision[][]} Workflow
 */
export const key = 'civic.visaExpiry.v1'
export const version = '1.0'
export const day = 86400000
export const fields = {
  country: ['Destination', { US: 'United States', GB: 'United Kingdom', other: 'Other or unknown' }],
  purpose: ['Visa purpose', { visit: 'Visit', study: 'Study', work: 'Work', other: 'Other or uncertain' }],
  kind: ['Record', { visa: 'Visa expiry', stay: 'Residence permit or authorised stay', work: 'Work authorisation', renewal: 'Renewal deadline' }],
  status: ['Date evidence', { dated: 'Date confirmed in official record', unknown: 'Unknown or no fixed date', conflict: 'Records disagree' }],
}
export const blank = { country: '', purpose: '', kind: 'visa', status: 'dated', date: '', lead: '14', notice: '30' }
const source = (authority, name, url) => ({
  authority, name, url, verified: '2026-12-22', effective: 'Effective date not established',
})
const uk = (name, path) => source('UK Government', name, 'https://www.gov.uk/' + path)

/** @type {Record<string,Source>} */
export const sources = {
  US: source('US Department of State', 'Visa expiry and authorised stay',
    'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/visa-expiration-date.html'),
  ead: source('USAGov', 'Employment Authorization Document', 'https://www.usa.gov/work-permit-ead'),
  GB: uk('Check eVisa status and rights', 'evisa/view-evisa-get-share-code-prove-immigration-status'),
  visit: uk('Standard Visitor extension', 'standard-visitor/extend-your-stay'),
  study: uk('Student extension', 'student-visa/extend-your-visa'),
  work: uk('Skilled Worker extension', 'skilled-worker-visa/extend-your-visa'),
}

const instructions = {
  US: 'A visa expiry date does not set the end of authorised stay. Check the I-94 admission record for an admitted-until date or D/S (duration of status).',
  ead: 'If you have an Employment Authorization Document (EAD), check its renewal instructions separately. Confirm your category with USCIS.',
  GB: 'Check your eVisa for immigration status and rights, including work conditions. Report discrepancies to UKVI.',
  visit: 'Standard Visitor extensions are limited. If eligible, apply while in the UK before current permission expires.',
  study: 'For an eligible in-country Student extension, apply before the current visa expires. Check course timing and sponsorship separately.',
  work: 'For a Skilled Worker extension, check the job, occupation code and sponsor conditions before relying on this route.',
}

export function guidance(entry, now = Date.now(), catalog = sources) {
  const { country, purpose, kind, status } = entry
  const supported = ['US', 'GB'].includes(country) && ['visit', 'study', 'work'].includes(purpose)
  const ids = supported ? [country] : []
  if (supported && country === 'GB') ids.push(purpose)
  if (supported && country === 'US' && (purpose === 'work' || kind === 'work')) ids.push('ead')
  const stale = ids.some(id => {
    const age = now - Date.parse(catalog[id]?.verified)
    return !(age >= 0 && age < 90 * day)
  })
  const warnings = [
    !supported && 'Unsupported destination or purpose. Confirm the route with the immigration authority.',
    status === 'conflict' && 'Conflicting records. Ask the issuing authority to reconcile them urgently.',
    status === 'unknown' && 'No confirmed date. Check your status directly. Do not estimate an end date.',
    stale && 'Source review overdue or date invalid. Check current instructions directly.',
  ].filter(Boolean)
  /** @type {Jurisdiction} */
  const jurisdiction = country === 'US' ? 'United States' : country === 'GB' ? 'United Kingdom' : 'Unknown'
  return { jurisdiction, warnings, refs: ids.map(id => ({
    ...catalog[id], text: stale || status === 'conflict' ? '' : instructions[id],
  })) }
}

export function valid(entry) {
  if (!entry || Object.keys(entry).length !== Object.keys(blank).length ||
    !Object.entries(fields).every(([name, [, options]]) =>
      typeof entry[name] === 'string' && Object.hasOwn(options, entry[name]))) return false
  if (entry.status !== 'dated') return entry.date === '' && entry.lead === '' && entry.notice === ''
  return typeof entry.date === 'string' && /^[1-9]\d{3}-\d\d-\d\d$/.test(entry.date) &&
    Number.isFinite(Date.parse(entry.date)) && new Date(entry.date).toISOString().slice(0, 10) === entry.date &&
    [entry.lead, entry.notice].every(v => typeof v === 'string' && /^\d{1,3}$/.test(v) && Number(v) <= 365)
}

export const iso = ms => new Date(ms).toISOString().slice(0, 10)
export const label = entry => ['country', 'purpose', 'kind'].map(k => fields[k][1][entry[k]]).join(' · ')

/** @param {Workflow} records @param {Evidence} entry */
export function revise(records, entry, index = records.length, done = false, at = Date.now()) {
  if (!valid(entry) || !Number.isInteger(index) || index < 0 || index > records.length) throw Error('Invalid record')
  const next = records.slice()
  next[index] = [...(records[index] || []), { entry, at, done }]
  return next
}

export function resume(raw, now = Date.now()) {
  const data = JSON.parse(raw)
  if (data?.version !== version || !Number.isSafeInteger(data.time) || data.time > now || now - data.time >= day ||
    !Array.isArray(data.records) || !data.records.length || !data.records.every(history =>
      Array.isArray(history) && history.length && history.every(r => valid(r?.entry) &&
        typeof r.done === 'boolean' && Number.isSafeInteger(r.at) && r.at >= 0 && r.at <= data.time))) {
    throw Error('Invalid or expired snapshot')
  }
  return data.records
}

/** @param {Workflow} records */
export function events(records, now = Date.now()) {
  return records.flatMap((history, index) => {
    const { entry } = history.at(-1)
    if (!entry.date) return []
    return [['Reminder', entry.notice], ['Appointment planning', entry.lead], [fields.kind[1][entry.kind], '0']]
      .map(([topic, offset]) => {
        const time = Date.parse(entry.date) - Number(offset) * day
        return { topic, index, date: iso(time), days: Math.floor(time / day) - Math.floor(now / day) }
      })
  }).sort((a, b) => a.date.localeCompare(b.date))
}

export function timeline(records, now = Date.now()) {
  return ['Personal calendar · UTC · No extension or grace period assumed',
    ...events(records, now).map(e => e.date + ' · #' + (e.index + 1) + ' · ' + e.topic),
    ...records.flatMap((history, i) => {
      const { entry, done } = history.at(-1)
      const { warnings, refs } = guidance(entry, now)
      return ['#' + (i + 1) + ' ' + label(entry), done ? 'Record checked' : 'Check record', ...warnings,
        ...refs.map(s => [s.authority, s.name, s.effective, 'Verified ' + s.verified, s.url].join(' · '))]
    }),
  ].join('\n')
}

export function calendar(records, now = Date.now()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Civic Help Setu//Personal Calendar//EN']
  const stamp = new Date(now).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  for (const e of events(records, now)) {
    if (e.days < 0 || e.topic !== 'Reminder') continue
    lines.push('BEGIN:VEVENT', 'UID:' + crypto.randomUUID() + '@civic.local', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + e.date.replaceAll('-', ''), 'SUMMARY:Review record ' + (e.index + 1),
      'BEGIN:VALARM', 'TRIGGER:PT0S', 'ACTION:DISPLAY', 'DESCRIPTION:Review record',
      'END:VALARM', 'END:VEVENT')
  }
  return lines.length === 3 ? '' : [...lines, 'END:VCALENDAR', ''].join('\r\n')
}
