/**
 * @typedef {'GB'|'AU'|'other'|'unknown'|'conflict'} Country
 * @typedef {'United Kingdom'|'Australia'|'Other country'|'Unknown'|'Conflicting reports'} Jurisdiction
 * @typedef {'adult'|'child'|'trafficking'|'location'} Situation
 * @typedef {{origin:Country,category:Situation}} ReferralCase
 * @typedef {{authority:string,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,id:string}} Evidence
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.safeReferral.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, name, url) => ({
  authority, name, url, effective: 'Effective date not established', verified: '2026-12-22',
})

/** @type {Record<string, Source>} */
export const sources = {
  INsafe: source('Ministry of Home Affairs, India', 'Emergency response', 'https://www.mha.gov.in/emergency-response-support-system-erss/'),
  GBsafe: source('UK Government', 'Police emergencies', 'https://www.gov.uk/contact-police'),
  AUsafe: source('Australian Government', 'Triple Zero', 'https://www.triplezero.gov.au/'),
  cross: source('INTERPOL', 'International reports through local police', 'https://www.interpol.int/What-you-can-do/If-you-need-help'),
  india: source('Ministry of External Affairs, India', 'MADAD consular grievances', 'https://www.madad.gov.in/'),
  GBmission: source('High Commission of India, London', 'Contact directory', 'https://www.hcilondon.gov.in/page/contact-us-sub/'),
  AUmission: source('Australian Department of Foreign Affairs and Trade', 'Indian consulates', 'https://protocol.dfat.gov.au/Public/Consulates/91/State'),
  GB: source('UK Government', 'Report a missing person', 'https://www.gov.uk/report-missing-person'),
  child: source('Police.uk', 'Missing children and vulnerable people', 'https://www.police.uk/advice/advice-and-information/missing-person/missing-persons/what-to-do-when-someone-goes-missing/'),
  AU: source('National Missing Persons Coordination Centre', 'Reporting in Australia', 'https://www.missingpersons.gov.au/report'),
  slavery: source('Australian Attorney-General’s Department', 'Modern slavery support', 'https://www.ag.gov.au/crime/modern-slavery/modern-slavery-support-services'),
  safeguard: source('Suffolk County Council', 'Modern slavery safety guidance', 'https://www.suffolk.gov.uk/community-and-safety/communities/community-safety/modern-slavery'),
  helpline: source('Unseen UK', 'Modern Slavery & Exploitation Helpline', 'https://www.modernslaveryhelpline.org/'),
}

export const fields = {
  origin: ['Last confirmed country', { GB: 'United Kingdom', AU: 'Australia', other: 'Other country', unknown: 'Unknown', conflict: 'Conflicting reports' }],
  category: ['Situation', { adult: 'Missing adult', child: 'Missing child', trafficking: 'Suspected trafficking or exploitation', location: 'Location unknown · age or circumstances unclear' }],
}

const fresh = (s, now) => {
  const age = now - Date.parse(s?.verified)
  return age >= 0 && age < 90 * day
}

export function safety(now = Date.now()) {
  return Object.entries({
    INsafe: 'In India · 112 for emergencies',
    GBsafe: 'In the UK · 999 for immediate danger',
    AUsafe: 'In Australia · 000 for emergencies',
  }).map(([id, text]) => ({ id, text: fresh(sources[id], now) ? text : 'Emergency source review overdue. Confirm locally.' }))
}

/** @param {ReferralCase} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, options]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(options, input[name]))) return null
  const { origin, category } = input
  const known = origin === 'GB' || origin === 'AU'
  const trafficking = category === 'trafficking'
  const refs = ['cross', 'india']
  if (known) {
    refs.push(origin + 'mission')
    if (trafficking) refs.push(origin === 'GB' ? 'helpline' : 'slavery')
    else refs.push(origin)
    if (category === 'child' && origin === 'GB') refs.push('child')
  }
  if (trafficking) refs.push('safeguard')
  const stale = refs.some(id => !fresh(catalog[id], now))
  const warnings = [
    origin === 'other' && 'Unsupported country. Confirm reporting procedures with local police.',
    origin === 'unknown' && 'Country unknown. Report the last reliable contact without guessing a destination.',
    origin === 'conflict' && 'Conflicting reports. Keep each account separate and tell police which facts are unverified.',
    category === 'location' && 'Current location unclear. Treat the selected country only as a lead.',
    stale && 'Source review overdue or date invalid. Recheck current instructions directly.',
  ].filter(Boolean)
  /** @type {Evidence[]} */
  const tasks = []
  const add = (text, id = '') => tasks.push({ text, id })
  if (!stale) {
    add('Report to police where you are, including when the person may be abroad. Ask them to coordinate internationally. Do not wait for a consular response.', 'cross')
    if (known && !trafficking) add(origin === 'GB'
      ? 'In the UK, contact local police about the missing person. There is no 24-hour waiting period.'
      : 'In Australia, report to your local police station without waiting 24 hours. State and territory police investigate.', origin)
    if (origin === 'GB' && category === 'child') add('In the UK, call 999 now for a missing young child or someone in immediate danger or vulnerable to harm.', 'child')
    if (known && trafficking) add(origin === 'GB'
      ? 'Independent support in the UK · If safe, call the Modern Slavery & Exploitation Helpline on 08000 121 700. Check current hours and ask about confidentiality limits, especially for children.'
      : 'In Australia, report suspected modern slavery to the Australian Federal Police on 131 237. The official guide also lists independent support options.', origin === 'GB' ? 'helpline' : 'slavery')
  }
  if (category === 'adult') {
    add('Protect the adult’s privacy. Ask police to pass on a safe contact option. Do not publish a location or pressure anyone to reconnect.')
    if (!stale && origin === 'GB') add('UK police do not disclose the whereabouts of a person over 18 without their permission.', 'GB')
  }
  if (category === 'child') add('Flag the child’s age, last safe contact, urgent care needs and any unsafe caregiver to police privately. Ask about child protection support before arranging contact.')
  if (trafficking) {
    if (!stale) add('Safety precaution · Avoid confronting a suspected exploiter or attempting a rescue. Ask police how to report safely.', 'safeguard')
    add('Use a safer device if monitored. Ask what contact method is safe and who may receive information.')
  }
  if (category === 'location') add('Separate confirmed sightings from rumours. Prepare a private sequence of last contact, time zones, travel legs and possible locations for police.')
  if (!stale) {
    if (known) add('Indian consular support · Find the mission serving the last confirmed area. Ask about welfare assistance and follow-up with local authorities.', origin + 'mission')
    add('Indian government follow-up · Review MADAD for consular grievances. This is not emergency dispatch.', 'india')
  }
  add('Keep descriptions, a recent photo, messages and police references privately for verified officials. Do not post identifying information or upload it here.')
  add('Agree on a safe follow-up channel. Record dates only here and keep the agency reference separately.')
  return {
    jurisdiction: fields.origin[1][origin], title: fields.category[1][category],
    detail: 'Local police and safeguarding authorities decide the response. Indian missions can assist with liaison. Independent services provide support. This guide cannot file reports, contact anyone or guarantee a search outcome.',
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
  const input = Object.fromEntries(Object.keys(fields).map(name => [name, saved.input[name]]))
  return { input, done: count === current.steps.length ? saved.done : [], dates: count === current.steps.length ? saved.dates : [] }
}

export function timeline(input, result, done, dates) {
  const entries = result.steps.map((step, i) => ({
    date: dates[i] || '', text: (done[i] ? '[x] ' : '[ ] ') + 'Task ' + (i + 1) + ' · ' + step,
  })).sort((a, b) => (a.date || 'z').localeCompare(b.date || 'z'))
  return [
    'Private checklist · v' + version,
    ...Object.entries(fields).map(([id, [label, choices]]) => label + ': ' + choices[input[id]]),
    result.title, ...result.warnings, result.detail,
    ...entries.map(entry => (entry.date || 'Undated') + ' · ' + entry.text),
    ...result.refs.map(id => {
      const s = sources[id]
      return s.authority + ' · ' + s.name + ' · effective: ' + s.effective + ' · verified: ' + s.verified + ' · ' + s.url
    }),
  ].join('\n')
}
