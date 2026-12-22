/**
 * @typedef {'US'|'GB'|'other'} Country
 * @typedef {'United States'|'United Kingdom'|'Other or unknown'} Jurisdiction
 * @typedef {'airline'|'entry'|'removal'|'transit'|'unknown'|'conflict'} Service
 * @typedef {{origin:Country,category:Service,transit?:Country}} TravelCase
 * @typedef {{authority:string,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,id:string}} Evidence
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.travelResponse.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, name, url) => ({
  authority, name, url, effective: 'Effective date not established', verified: '2026-12-22',
})
const uk = (name, path) => source('UK Government', name, 'https://www.gov.uk/' + path)
const us = (name, path) => source('US Department of State', name, 'https://travel.state.gov/content/travel/en/us-visas/' + path + '.html')

/** @type {Record<string, Source>} */
export const sources = {
  GBsafe: uk('Emergency police assistance', 'contact-police'),
  USsafe: source('National 911 Program', 'Emergency assistance', 'https://www.911.gov/calling-911/frequently-asked-questions/'),
  GBmission: source('High Commission of India, London', 'Emergency contacts', 'https://www.hcilondon.gov.in/page/emergency/'),
  USmission: source('Embassy of India, Washington DC', 'Consular contacts', 'https://www.indianembassyusa.gov.in/'),
  india: source('Ministry of External Affairs, India', 'MADAD consular grievances', 'https://www.madad.gov.in/'),
  airline: source('Air India', 'Customer support', 'https://www.airindia.com/in/en/contact-us.html'),
  GBentry: uk('At border control', 'uk-border-control/at-border-control'),
  USentry: us('Admission at the port of entry', 'visa-information-resources/visa-expiration-date'),
  GBtransit: uk('Transit routes', 'transit-visa'),
  UStransit: us('Transit visas', 'other-visa-categories/transit'),
  GBcentre: uk('Removal centre contact options', 'immigration-removal-centre'),
  GBremoval: uk('Enforced removal notices', 'government/publications/returns-preparation/enforced-removals-notice-periods-accessible-version'),
  GBlegal: uk('Find an immigration adviser', 'find-an-immigration-adviser'),
  USremoval: source('USAGov', 'Deportation and detention resources', 'https://www.usa.gov/deportation'),
  USlegal: source('US Department of Justice', 'Immigration court legal service providers', 'https://www.justice.gov/eoir/list-pro-bono-legal-service-providers'),
}

const countries = { US: 'United States', GB: 'United Kingdom', other: 'Other or unknown' }
export const fields = {
  origin: ['Where are you now?', countries],
  category: ['What happened?', {
    airline: 'Airline refused boarding or questioned documents',
    entry: 'Immigration refused entry here',
    removal: 'Detention, removal or deportation here',
    transit: 'Connection or transit document problem',
    unknown: 'Unclear who made the decision',
    conflict: 'Instructions disagree',
  }],
  transit: ['Where do you change flights?', countries],
}

const fresh = (s, now) => {
  const age = now - Date.parse(s?.verified)
  return age >= 0 && age < 90 * day
}

export function safety(country, now = Date.now()) {
  const id = country + 'safe'
  if (!sources[id]) return null
  return { id, text: !fresh(sources[id], now) ? 'Emergency source review overdue. Confirm locally.'
    : country === 'US' ? 'In the US, call 911 for emergency assistance.' : 'In the UK, call 999 for police if someone is in immediate danger.' }
}

const active = (input, name) => name !== 'transit' || input?.category === 'transit'

/** @param {TravelCase} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, choices]]) => !active(input, name) ||
    (typeof input?.[name] === 'string' && Object.hasOwn(choices, input[name])))) return null
  const { origin, category, transit } = input
  const local = origin !== 'other'
  const route = category === 'transit' ? transit : origin
  const refs = ['india']
  if (local) refs.push(origin + 'mission', origin + 'safe')
  if (category === 'airline') refs.push('airline')
  if (route !== 'other' && ['entry', 'transit'].includes(category)) refs.push(route + category)
  if (local && ['entry', 'removal'].includes(category)) {
    if (category === 'removal') refs.push(origin + 'removal')
    if (category === 'removal' && origin === 'GB') refs.push('GBcentre')
    refs.push(origin + 'legal')
  }
  const stale = refs.some(id => !fresh(catalog[id], now))
  const warnings = [
    !local && 'Current location unsupported. Confirm local emergency and consular contacts directly.',
    category === 'transit' && transit === 'other' && 'Transit country unknown. Confirm the exact connecting airport and its border rules before rebooking.',
    category === 'unknown' && 'Ask who issued the instruction and whether it concerns carriage, admission or removal.',
    category === 'conflict' && 'Conflicting instructions. Keep both versions and ask each issuer for written clarification urgently.',
    stale && 'Source review overdue or date invalid. Confirm instructions directly with the issuer.',
  ].filter(Boolean)
  /** @type {Evidence[]} */
  const tasks = []
  const add = (text, id = '') => tasks.push({ text, id })
  if (!stale) {
    if (category === 'airline') {
      add('Ask the operating carrier’s supervisor which document or check failed. Request the reason in writing and ask about rebooking, baggage and costs under your ticket terms.')
      add('Use your carrier’s official support channel. For Air India only, use its customer support page. Prepare the flight, airport, date and booking reference privately.', 'airline')
    }
    if (category === 'transit') {
      add('Ask the airline to confirm the terminals, baggage collection and whether the connection involves crossing border control.')
      if (transit === 'GB') add('UK connection · Check the separate airside and border-control transit routes and any exemptions.', 'GBtransit')
      if (transit === 'US') add('US connection · Check the State Department’s immediate and continuous transit conditions and exceptions for your itinerary.', 'UStransit')
    }
    if (category === 'entry' && origin === 'GB') add('UK Border Force provides written reasons, whether an appeal is available and when removal is planned. Check these immediately.', 'GBentry')
    if (category === 'entry' && origin === 'US') add('A US visa does not guarantee admission. The Department of Homeland Security officer decides entry. Ask for the decision record and next instructions.', 'USentry')
    if (category === 'removal' && origin === 'US') add('Identify the agency and any removal paperwork. USAGov links to information on the deportation process and locating people held by ICE.', 'USremoval')
    if (category === 'removal' && origin === 'GB') add('Ask which Home Office notice applies. Distinguish notice of liability from actual removal arrangements. Have the notice checked urgently.', 'GBremoval')
    if (category === 'removal' && origin === 'GB') add('If held in a UK removal centre, check which phone, email or video contact options the centre allows for family communication.', 'GBcentre')
    if (local && ['entry', 'removal'].includes(category)) {
      add(origin === 'GB' ? 'Seek urgent advice from a regulated UK immigration adviser about the exact notice and any time limits.'
        : 'Seek qualified local immigration counsel urgently. For US immigration court proceedings, check the Justice Department provider list. Availability varies.', origin + 'legal')
    }
    if (local) add('Indian consular support · Check the mission serving your location. Ask about welfare assistance and help reaching a trusted person.', origin + 'mission')
    add('For consular follow-up, review the Ministry’s MADAD portal. Do not wait for a portal response in an emergency.', 'india')
  }
  add('Keep the notice, boarding pass, itinerary and receipts privately if permitted. Record the local time, time zone, desk, issuing office and exact wording.')
  add('Ask for an explanation in a language you understand. Check any deadline on the notice directly with its issuer. Keep a private copy of replies.')
  return {
    jurisdiction: countries[origin],
    title: warnings.length ? 'Clarify the situation' : fields.category[1][category],
    detail: 'The carrier decides carriage under its policies. Local immigration authorities and courts determine entry and removal. Indian consular staff can assist with welfare but cannot overturn those decisions.',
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
    'Travel response checklist · v' + version,
    ...Object.entries(fields).filter(([id]) => active(input, id)).map(([id, [label, choices]]) => label + ': ' + choices[input[id]]),
    result.title, ...result.warnings, result.detail,
    ...entries.map(entry => (entry.date || 'Undated') + ' · ' + entry.text),
    ...result.refs.map(id => {
      const s = sources[id]
      return s.authority + ' · ' + s.name + ' · effective: ' + s.effective + ' · verified: ' + s.verified + ' · ' + s.url
    }),
  ].join('\n')
}
