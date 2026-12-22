/**
 * @typedef {'US'|'GB'|'other'} Country
 * @typedef {'United States'|'United Kingdom · England only'|'Other or unknown'} Jurisdiction
 * @typedef {'hospital'|'discharge'|'flight'|'transfer'|'unknown'} Service
 * @typedef {{origin:Country,category:Service,access:'confirmed'|'unknown'|'conflict',carrier?:'airIndia'|'other'}} CareCase
 * @typedef {{authority:string,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,id:string}} Evidence
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.medicalReturn.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, name, url) => ({
  authority, name, url, effective: 'Effective date not established', verified: '2026-12-22',
})

/** @type {Record<string,Source>} */
export const sources = {
  USsafe: source('National 911 Program', 'Emergency help', 'https://www.911.gov/calling-911/frequently-asked-questions/'),
  GBsafe: source('NHS', 'When to call 999', 'https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/'),
  US: source('US Department of Health and Human Services', 'HIPAA and family communication',
    'https://www.hhs.gov/hipaa/for-professionals/faq/does-hipaa-allow-a-health-care-provider-to-communicate-with-a-patients-family-friends-or-other-persons-who-are-involved-in-the-patient-care.html'),
  GB: source('NHS', 'Hospital discharge in England', 'https://www.nhs.uk/nhs-services/hospitals/going-into-hospital/being-discharged-from-hospital/'),
  GBmission: source('High Commission of India, London', 'Consular contacts', 'https://www.hcilondon.gov.in/page/contact-us-sub/'),
  USmission: source('Embassy of India, Washington DC', 'Consular contacts', 'https://www.indianembassyusa.gov.in/'),
  india: source('Ministry of External Affairs, India', 'MADAD consular grievances', 'https://www.madad.gov.in/'),
  aviation: source('UK Civil Aviation Authority', 'Medical clearance and carers', 'https://www.caa.co.uk/air-passengers/about-your-trip/health-and-medical/getting-medical-clearance-to-fly/'),
  airIndia: source('Air India', 'Medical needs clearance', 'https://www.airindia.com/in/en/travel-information/health-medical-assistance/medical-needs-clearance.html'),
}

export const fields = {
  origin: ['Patient location', { US: 'United States', GB: 'United Kingdom · England only', other: 'Other or unknown' }],
  category: ['Situation', {
    hospital: 'In hospital', discharge: 'Local discharge and ongoing care',
    flight: 'Scheduled flight to India', transfer: 'Specialist medical transfer to India', unknown: 'Next step unclear',
  }],
  access: ['Care team instructions', {
    confirmed: 'Sharing permissions confirmed with hospital',
    unknown: 'Permission or decision-maker unclear', conflict: 'Conflicting instructions',
  }],
  carrier: ['Operating carrier', { airIndia: 'Air India', other: 'Other or unconfirmed' }],
}

const fresh = (s, now) => {
  const age = now - Date.parse(s?.verified)
  return age >= 0 && age < 90 * day
}

export function safety(country, now = Date.now()) {
  if (!['US', 'GB'].includes(country)) return null
  const id = country + 'safe'
  return { id, text: !fresh(sources[id], now) ? 'Emergency source review overdue. Confirm locally.'
    : country === 'US' ? 'If you are in the US, call 911 for emergency assistance.'
      : 'In England, call 999 for a life-threatening emergency.' }
}

export const active = (input, name) => name !== 'carrier' || input?.category === 'flight'

/** @param {CareCase} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, options]]) => !active(input, name) ||
    (typeof input?.[name] === 'string' && Object.hasOwn(options, input[name])))) return null
  const { origin, category, access, carrier } = input
  const known = origin !== 'other'
  const flight = category === 'flight'
  const refs = ['india']
  if (known) refs.push(origin + 'safe', origin, origin + 'mission')
  if (flight && origin === 'GB') refs.push('aviation')
  if (flight && carrier === 'airIndia') refs.push('airIndia')
  const stale = refs.some(id => !fresh(catalog[id], now))
  const warnings = [
    !known && 'Location unsupported. Confirm local emergency procedures and privacy requirements with the hospital.',
    category === 'unknown' && 'Ask the treating team which care setting is appropriate before planning transport.',
    access === 'unknown' && 'Ask the hospital who may make decisions and receive information. Keep records private until confirmed.',
    access === 'conflict' && 'Conflicting instructions. Ask the treating team and relevant providers to reconcile them before sharing records or arranging travel.',
    flight && carrier === 'other' && 'Carrier requirements unknown. Confirm with each operating airline directly.',
    stale && 'Source review overdue or date invalid. Recheck current guidance directly.',
  ].filter(Boolean)
  /** @type {Evidence[]} */
  const tasks = []
  const add = (text, id = '') => tasks.push({ text, id })
  add('Hospital liaison · Identify the ward contact, treating clinician and care coordinator. Ask about interpreter support and agree a time for updates.')
  add('Consent · Confirm the patient’s wishes, authorised contacts and what may be shared. Ask the hospital about its representative process if the patient cannot decide.')
  if (!stale && known) add(origin === 'GB'
    ? 'NHS discharge planning · Ask how the patient can involve family or carers with permission.'
    : 'US privacy · For providers covered by HIPAA, ask what relevant details may be discussed with family. Do not assume access to the full record.', origin)
  add('Insurance · Use the assistance contact on the policy. Ask about hospital billing, prior approval, transport, escorts, exclusions and payment arrangements. Keep written replies privately.')
  if (!stale) {
    if (known) add('Indian mission · Check which office serves the hospital and ask what welfare or liaison support is available. Do not assume funding or transport.', origin + 'mission')
    add('Indian consular follow-up · Review MADAD for consular grievances. Use local emergency services for urgent help.', 'india')
  }
  if (access === 'confirmed' && category !== 'unknown') {
    add('Records · Ask the hospital how authorised recipients can obtain a summary, relevant tests, medication list, bills and discharge instructions securely.')
    if (flight || category === 'transfer') {
      add('Clinical assessment · Ask the treating team to assess travel suitability, timing, escort qualifications, equipment and support throughout the journey. Keep the assessment private.')
      if (flight) {
        add('Carrier · Ask each operating airline about clearance, forms, connections, equipment and companion arrangements. Confirm acceptance before committing to travel.')
        if (!stale && origin === 'GB') add('UK aviation guidance · Check whether medical proof or a carer is needed for this flight.', 'aviation')
        if (!stale && carrier === 'airIndia') add('Air India only · Check whether the Medical Information Form (MEDIF) applies. Review physician certification and submission instructions with the airline.', 'airIndia')
      } else add('Specialist transport · Ask the clinical teams and transfer provider to agree staffing, ground transfers, equipment, contingency arrangements and costs.')
    }
    if (category !== 'hospital') {
      add('Receiving care · Confirm the receiving clinician or facility, acceptance, arrival arrangements and follow-up. Ask both teams to agree a secure handover with permission.')
      add('Continuity · Ask who will coordinate onward transport and care if plans change. Confirm the contact for questions after discharge.')
    }
  }
  return {
    jurisdiction: fields.origin[1][origin],
    title: warnings.length ? 'Confirm outstanding questions' : fields.category[1][category],
    detail: 'Clinicians assess fitness to travel. The carrier decides whether it can transport the patient. Completing this checklist provides no medical clearance, booking or insurance approval.',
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
  const input = Object.fromEntries(Object.keys(fields).filter(id => active(saved.input, id)).map(name => [name, saved.input[name]]))
  return { input, done: count === current.steps.length ? saved.done : [], dates: count === current.steps.length ? saved.dates : [] }
}

export function timeline(input, result, done, dates) {
  const entries = result.steps.map((step, i) => ({
    date: dates[i] || '', text: (done[i] ? '[x] ' : '[ ] ') + 'Task ' + (i + 1) + ' · ' + step,
  })).sort((a, b) => (a.date || 'z').localeCompare(b.date || 'z'))
  return [
    'Care coordination checklist · v' + version,
    ...Object.entries(fields).filter(([id]) => active(input, id)).map(([id, [label, choices]]) => label + ': ' + choices[input[id]]),
    result.title, ...result.warnings, result.detail,
    ...entries.map(entry => (entry.date || 'Undated') + ' · ' + entry.text),
    ...result.refs.map(id => {
      const s = sources[id]
      return s.authority + ' · ' + s.name + ' · effective: ' + s.effective + ' · verified: ' + s.verified + ' · ' + s.url
    }),
  ].join('\n')
}
