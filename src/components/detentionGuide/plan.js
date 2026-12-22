/**
 * @typedef {'GB'|'AU'|'other'} Country
 * @typedef {'UK · England and Wales'|'Australia · New South Wales'|'Other or uncertain'} Jurisdiction
 * @typedef {'police'|'family'|'court'|'other'|'conflict'} Situation
 * @typedef {{origin:Country,category:Situation}} DetentionCase
 * @typedef {{authority:string,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,id:string}} Evidence
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.detentionGuide.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, name, url, effective = 'Effective date not established') => ({
  authority, name, url, effective, verified: '2026-12-22',
})

/** @type {Record<string,Source>} */
export const sources = {
  treaty: source('United Nations', 'Vienna Convention on Consular Relations · Article 36',
    'https://legal.un.org/ilc/texts/instruments/english/conventions/9_2_1963.pdf', 'Treaty entered into force 1967-03-19'),
  india: source('Ministry of External Affairs, India', 'MADAD consular grievances', 'https://www.madad.gov.in/'),
  GBmission: source('High Commission of India, London', 'Contact directory', 'https://www.hcilondon.gov.in/page/contact-us-sub/'),
  AUmission: source('Australian Department of Foreign Affairs and Trade', 'Indian consulates · see New South Wales', 'https://protocol.dfat.gov.au/Public/Consulates/91/State'),
  GB: source('UK Home Office', 'Police station notice of rights',
    'https://www.gov.uk/government/publications/notice-of-rights-and-entitlements-english/notice-of-rights-and-entitlements-english'),
  GBcourt: source('UK Government', 'After a criminal charge', 'https://www.gov.uk/charged-crime'),
  AU: source('NSW Police Force', 'Safe custody brochure', 'https://www.police.nsw.gov.au/__data/assets/pdf_file/0005/595373/Safe_Custody_Brochure.pdf'),
  AUlaw: source('Legal Aid NSW', 'Police powers', 'https://www.legalaid.nsw.gov.au/ways-to-get-help/publications-and-resources/police-powers'),
  AUcourt: source('Legal Aid NSW', 'Responding to a charge', 'https://www.legalaid.nsw.gov.au/my-problem-is-about/a-criminal-charge/going-to-court/responding-to-a-charge'),
}

export const fields = {
  origin: ['Place of detention', { GB: 'UK · England and Wales', AU: 'Australia · New South Wales', other: 'Other or uncertain' }],
  category: ['Situation', {
    police: 'Adult in ordinary police custody',
    family: 'Family helping an adult in police custody',
    court: 'Adult charged · preparing for court',
    other: 'Immigration, minor, special powers or unclear case',
    conflict: 'Authorities or instructions disagree',
  }],
}

const fresh = (s, now) => {
  const age = now - Date.parse(s?.verified)
  return age >= 0 && age < 90 * day
}

export function safety(input, now = Date.now()) {
  const { origin, category } = input
  if (!['GB', 'AU'].includes(origin) || !['police', 'family'].includes(category)) return null
  return { id: origin, text: !fresh(sources[origin], now) ? 'Safety source needs review. Confirm locally.'
    : origin === 'GB' ? 'Tell custody staff now about illness, injury or medication needs. Ask for medical help. Staff must check personal medicines first.'
      : 'Ask NSW custody staff for medical attention now. Flag urgent medication needs directly to staff.' }
}

/** @param {DetentionCase} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, choices]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(choices, input[name]))) return null
  const { origin, category } = input
  const known = origin !== 'other'
  const police = ['police', 'family'].includes(category)
  const scoped = known && (police || category === 'court')
  const uk = origin === 'GB'
  const refs = ['india', 'treaty']
  if (known) refs.push(origin + 'mission')
  if (scoped && police) {
    refs.push(origin)
    if (!uk) refs.push('AUlaw')
  }
  if (scoped && !police) refs.push(origin + 'court')
  const stale = refs.some(id => !fresh(catalog[id], now))
  const warnings = [
    !known && 'Jurisdiction unsupported or uncertain. Confirm the exact location and detaining authority.',
    category === 'other' && 'Special or unclear detention. Ask qualified local counsel about the applicable safeguards immediately.',
    category === 'conflict' && 'Conflicting instructions. Keep both notices privately and ask local counsel to clarify the authority and any urgent deadlines.',
    stale && 'Source review overdue or date invalid. Verify directly with the issuing authority.',
  ].filter(Boolean)
  /** @type {Evidence[]} */
  const tasks = []
  const add = (text, id = '') => tasks.push({ text, id })
  if (!stale && scoped) {
    if (police && uk) {
      add('Ask police for free solicitor advice at the station and a free interpreter if needed. Ask for the notice of rights in a language you understand.', 'GB')
      add('Ask police to tell a trusted person where you are. Ask staff to explain any delay.', 'GB')
    } else if (police) {
      add('Ask to contact a lawyer before questioning. Standard adult Legal Aid NSW police-station attendance is not provided. Check the listed lawyer referral options.', 'AUlaw')
      add('Ask to contact a friend or relative. Tell the custody officer which language you need for an interpreter.', 'AUlaw')
    } else if (uk) {
      add('Check the charge papers with a solicitor. An adult’s first hearing is normally in a magistrates’ court. Check the stated hearing details and bail conditions.', 'GBcourt')
    } else {
      add('Read the Court Attendance Notice for the court and date. Ask the court promptly for an interpreter for the first hearing, called a mention.', 'AUcourt')
    }
  }
  if (category === 'family') add('Family · Ask the custody desk how to pass on urgent welfare concerns. Check the person’s wishes before sharing details. Do not assume you can obtain case records.')
  if (!stale) {
    add('If detained, ask staff to notify the Indian consulate and request a visit. Article 36 addresses notification on request and consular access under applicable procedures. Respect the detained person’s wishes.', 'treaty')
    if (known) add('Indian mission · Check the office serving the detention location. Ask how to request a welfare visit and information on local lawyers. Confirm arrangements directly.', origin + 'mission')
    add('For Indian consular follow-up, review the MADAD grievance portal. Do not wait for an online response in an emergency.', 'india')
  }
  add('Private record · Keep the custody location, issuing office, notices, requests and replies securely outside this guide. Record only dates here.')
  add('Check any hearing dates, conditions and urgent deadlines with local counsel. Ask private lawyers about fees and scope before engagement.')
  return {
    jurisdiction: fields.origin[1][origin],
    title: warnings.length ? 'Clarify the applicable process' : fields.category[1][category],
    detail: 'Local authorities and courts decide detention and release. Indian missions cannot override local law or secure release. A request does not guarantee a visit or representation.',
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
