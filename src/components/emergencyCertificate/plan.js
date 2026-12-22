/**
 * @typedef {'GB'|'AE'|'other'|'conflict'} Country
 * @typedef {'UK · London mission'|'UAE · Abu Dhabi mission'|'Other or unsure'|'Conflicting instructions'} Jurisdiction
 * @typedef {'lost'|'damaged'|'expired'|'valid'|'unknown'} DocumentStatus
 * @typedef {'india'|'other'|'unknown'} Destination
 * @typedef {{country:Country,citizen:'indian'|'other'|'unknown',passport:DocumentStatus,destination:Destination,transit:'direct'|'SG'|'UK'|'other',urgency:'urgent'|'routine'}} CaseInput
 * @typedef {'Passport Seva, MEA'|'High Commission of India, London'|'Embassy of India, Abu Dhabi'|'Singapore ICA'|'UK Government'|'Air India'} Authority
 * @typedef {{authority:Authority,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,id:string}} Evidence
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 * @typedef {{version:string,time:number,input:CaseInput,done:boolean[],dates:string[],note:string}} Snapshot
 */
export const key = 'civic.emergencyCertificate.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, name, url) => ({
  authority, name, url, effective: 'Effective date not established', verified: '2026-12-22',
})

/** @type {Record<string,Source>} */
export const sources = {
  passport: source('Passport Seva, MEA', 'Lost and damaged passports', 'https://services1.passportindia.gov.in/psp/FaqLostDamagedPassports'),
  GB: source('High Commission of India, London', 'Emergency Certificate', 'https://www.hcilondon.gov.in/page/emergency-certificate/'),
  AE: source('Embassy of India, Abu Dhabi', 'Emergency Certificate', 'https://www.indembassyuae.gov.in/page/emergency-certificate/'),
  SG: source('Singapore ICA', 'Transit through Singapore', 'https://www.ica.gov.sg/information-and-e-services/entry-and-departure/entering-singapore/transit-through-singapore/visa-free-transit-facility'),
  UK: source('UK Government', 'Transit visa guidance', 'https://www.gov.uk/transit-visa/overview'),
  carrier: source('Air India', 'Conditions of carriage', 'https://www.airindia.com/content/dam/air-india/pdfs/air-india-coc.pdf'),
}
export const notes = ['No note', 'Waiting for mission reply', 'Appointment arranged', 'Evidence requested', 'Transit check pending', 'Airline reply pending', 'Follow-up needed']
export const fields = {
  country: ['Current country and responsible Indian mission', { GB: 'UK · London mission', AE: 'UAE · Abu Dhabi mission', other: 'Other or unsure', conflict: 'Conflicting instructions' }],
  citizen: ['Citizenship', { indian: 'Indian citizen', other: 'Other citizenship', unknown: 'Unsure' }],
  passport: ['Passport status', { lost: 'Lost or stolen', damaged: 'Damaged', expired: 'Expired', valid: 'Valid and available', unknown: 'Other or unclear' }],
  destination: ['Final destination', { india: 'India', other: 'Another country', unknown: 'Undecided' }],
  transit: ['Connection', { direct: 'Direct journey', SG: 'Singapore', UK: 'United Kingdom', other: 'Other, multiple or unsure' }],
  urgency: ['Travel timing', { urgent: 'Urgent travel', routine: 'Planning ahead' }],
}

function fresh(record, now) {
  const age = now - Date.parse(record?.verified)
  return !!record?.verified && validDate(record.verified) && age >= 0 && age < 90 * day
}

export function safety(input, now = Date.now()) {
  if (!fresh(sources.passport, now)) return 'Source review overdue. Confirm current travel document guidance with the issuing authority.'
  if (input.citizen === 'other') return 'Ask your passport authority for urgent travel document assistance.'
  if (input.citizen === 'indian' && input.passport === 'lost')
    return 'Report a lost or stolen Indian passport immediately to local police and the Indian mission.'
  return 'If an Indian passport is lost abroad, report it immediately to local police and the Indian mission.'
}

/** @param {CaseInput} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!input || Object.entries(fields).some(([id, [, choices]]) =>
    typeof input[id] !== 'string' || !Object.hasOwn(choices, input[id]))) return null
  const { country, citizen, passport, destination, transit, urgency } = input
  const refs = []
  const warnings = []
  /** @type {Evidence[]} */
  const tasks = []
  const add = (text, id = '') => {
    if (id && !refs.includes(id)) refs.push(id)
    if (!id || fresh(catalog[id], now)) tasks.push({ text, id })
  }
  const supported = country === 'GB' || country === 'AE'
  if (!supported) warnings.push(country === 'conflict'
    ? 'Conflicting instructions. Ask the missions to confirm jurisdiction and resolve differences in writing.'
    : 'Mission route unavailable. Confirm which office covers your current location.')
  if (citizen !== 'indian') warnings.push(citizen === 'unknown'
    ? 'Citizenship unresolved. Ask the appropriate consular authority to confirm your status.'
    : 'Ask your own passport authority about travel documents. Indian EC steps are withheld.')
  if (destination !== 'india') warnings.push('This guide covers return to India only. Confirm entry and document requirements for your destination.')
  const returning = citizen === 'indian' && destination === 'india'
  const needsReview = returning && ['lost', 'damaged', 'expired'].includes(passport)
  if (urgency === 'urgent') add('Prioritise contacting your passport authority about imminent travel. Record the reply date.')
  else add('Record the planned travel date and allow time to confirm current instructions.')
  add('Note the date of your next follow-up. Keep personal records separately.')
  if (citizen === 'indian' && passport === 'lost') add('Keep the local police report reference privately and confirm the loss was reported to the Indian mission.', 'passport')
  if (returning) {
    if (needsReview) {
      add('Ask the mission whether a replacement passport or an Emergency Certificate is appropriate. Prepare identity and Indian nationality evidence for verification.', 'passport')
      if (country === 'GB') add('London · Ask about a one-way EC if a replacement cannot be issued immediately. Check the document list for your passport situation.', 'GB')
      if (country === 'AE') add('Abu Dhabi · Check the EC application form, proof of nationality and Emirates ID or UAE visa copy guidance.', 'AE')
    } else if (passport === 'valid') add('Confirm whether your existing passport covers this itinerary before requesting another document.')
    else warnings.push('Document status unclear. Confirm usability with the passport authority.')
    if (transit === 'UK' && country === 'GB') warnings.push('Check the itinerary. Your departure and transit countries are both the UK.')
    else if (transit === 'UK') add('UK connection · Check transit visa rules for crossing border control or staying airside. Confirm acceptance of the exact document separately.', 'UK')
    else if (transit === 'SG') add('Singapore connection · Check whether baggage collection or check-in requires immigration clearance. Confirm acceptance of your document separately.', 'SG')
    else if (transit === 'other') warnings.push('Transit unresolved. Check each connection with the relevant immigration authority and airline.')
    add('Ask the operating airline to confirm boarding documents for every leg. Air India’s conditions apply only to its services.', 'carrier')
  }
  if (refs.some(id => !fresh(catalog[id], now))) warnings.push('Source review overdue or missing. Confirm current guidance with the issuer.')
  return {
    jurisdiction: fields.country[1][country], refs, warnings,
    title: needsReview && supported && fresh(catalog[country], now) ? 'Discuss an Emergency Certificate with the mission' : 'Confirm your travel document options',
    detail: 'The mission decides issuance after verification. Border authorities decide entry or transit. The airline decides boarding. An appointment or certificate cannot guarantee travel.',
    steps: tasks.map(task => task.text), links: tasks.map(task => task.id),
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
  if (!current || !notes.includes(saved.note) || saved.version !== version || !Number.isSafeInteger(saved.time) ||
      now < saved.time || now - saved.time >= day ||
      !Array.isArray(saved.done) || saved.done.length !== count || !saved.done.every(v => typeof v === 'boolean') ||
      !Array.isArray(saved.dates) || saved.dates.length !== count || !saved.dates.every(validDate)) throw Error('Invalid or expired plan')
  const input = Object.fromEntries(Object.keys(fields).map(name => [name, saved.input[name]]))
  return { input, note: saved.note, done: count === current.steps.length ? saved.done : [], dates: count === current.steps.length ? saved.dates : [] }
}

export function timeline(input, result, done, dates, note = notes[0]) {
  const entries = result.steps.map((step, i) => ({
    date: dates[i] || '', text: (done[i] ? '[x] ' : '[ ] ') + 'Task ' + (i + 1) + ' · ' + step,
  })).sort((a, b) => (a.date || 'z').localeCompare(b.date || 'z'))
  return [
    'Private checklist · v' + version,
    ...Object.entries(fields).map(([id, [label, choices]]) => label + ': ' + choices[input[id]]),
    result.title, notes.includes(note) ? note : notes[0], ...result.warnings, result.detail,
    ...entries.map(entry => (entry.date || 'Undated') + ' · ' + entry.text),
    ...result.refs.map(id => {
      const s = sources[id]
      return s.authority + ' · ' + s.name + ' · effective: ' + s.effective + ' · verified: ' + s.verified + ' · ' + s.url
    }),
  ].join('\n')
}
