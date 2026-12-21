/**
 * @typedef {'GB'|'AE'|'other'} Jurisdiction
 * @typedef {'birth'|'passport'} EventCategory
 * @typedef {'infant'|'older'|'historic'|'unknown'} AgeBand
 * @typedef {'confirmed'|'uncertain'|'conflict'} Evidence
 * @typedef {{origin:Jurisdiction, event:EventCategory, age:AgeBand, parent:'yes'|'review', evidence:Evidence}} Intake
 * @typedef {{authority:string, url:string, effective:string, verified:string}} Source
 * @typedef {{title:string, detail:string, warnings:string[], steps:string[], refs:string[], links:string[]}} Workflow
 */
export const key = 'civic.birthGuide.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, url, effective = 'Not stated') =>
  ({ authority, url, effective, verified: '2026-12-21' })

/** @type {Record<string, Source>} */
export const sources = {
  law: source('Indian Ministry of Home Affairs · Citizenship Act §4',
    'https://www.indiancitizenshiponline.nic.in/Documents/UserGuide/Citizenship_Act_1955_16042019.pdf#page=4',
    '2004-12-03 (amended §4)'),
  GB: source('GOV.UK · Register a birth', 'https://www.gov.uk/register-birth/overview'),
  AE: source('Dubai Health Authority · Birth certificate services',
    'https://dha.gov.ae/uploads/062022/fb431907-99dd-4912-8db0-47a6aa474e05.pdf#page=16'),
  london: source('High Commission of India, London · Birth registration',
    'https://www.hcilondon.gov.in/docs/Birth%20registration%20of%20Children%20eligible%20for%20Indian%20nationality.pdf'),
  dubai: source('Indian Consulate, Dubai · Birth registration',
    'https://www.cgidubai.gov.in/new/page/registration-of-birth-and-issue-of-passport-to-new-born-child/'),
  ukPassport: source('High Commission of India, London · Newborn passport',
    'https://www.hcilondon.gov.in/page/passport-for-new-born/'),
  aePassport: source('Indian Consulate, Dubai · Fresh passport',
    'https://www.cgidubai.gov.in/new/page/issuance-of-fresh-passport/'),
}

export const fields = {
  origin: ['Place of birth and Indian mission', {
    GB: 'United Kingdom · London', AE: 'UAE · Dubai', other: 'Other or unsure',
  }],
  event: ['Goal', { birth: 'Register a birth', passport: 'Registration and first Indian passport' }],
  age: ['Birth timing today', {
    infant: 'Before first birthday', older: 'First birthday or later, born since 3 Dec 2004',
    historic: 'Born before 3 Dec 2004', unknown: 'Unsure',
  }],
  parent: ['At least one Indian citizen parent at birth?', { yes: 'Yes', review: 'No, unsure or private' }],
  evidence: ['Mission instructions and declarations', {
    confirmed: 'Consistent and I can confirm the facts', uncertain: 'Unclear or another passport held',
    conflict: 'Instructions conflict',
  }],
}

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, options]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(options, input[name]))) return null
  const { origin, event, age, parent, evidence } = input
  const uk = origin === 'GB'
  const mission = uk ? 'london' : 'dubai'
  const passport = uk ? 'ukPassport' : 'aePassport'
  const refs = ['law']
  if (origin !== 'other') {
    refs.push(origin, mission)
    if (event === 'passport') refs.push(passport)
  }
  const stale = refs.some(id => {
    const elapsed = now - Date.parse(catalog[id]?.verified)
    return !(elapsed >= 0 && elapsed < 90 * day)
  })
  const warnings = [
    stale && 'Source review overdue or date invalid. Recheck official instructions now.',
    origin === 'other' && 'Unsupported jurisdiction. Locate the Indian mission covering the birthplace.',
    parent === 'review' && 'Ask the mission to review parental citizenship at birth privately.',
    evidence === 'conflict' && 'Conflicting instructions. Request written clarification from both authorities.',
    evidence === 'uncertain' && 'Clarify any other passport or uncertain declaration with the mission before signing.',
    age === 'historic' && 'Earlier citizenship provisions may apply. Request a historical assessment.',
    age === 'unknown' && 'Confirm birth timing with the mission promptly.',
    age === 'older' && 'Check registration history and timing with the mission before using newborn instructions.',
  ].filter(Boolean)
  const steps = []
  const links = []
  function add(text, id = '') {
    steps.push(text)
    links.push(id)
  }
  if (warnings.length) {
    add('Contact the responsible mission promptly. Ask about applicable deadlines and evidence before acting.')
    if (age === 'older' && !stale) {
      add('For an unregistered birth under the amended §4 route, registration after the one-year period requires Central Government permission. Ask the mission about delayed registration.', 'law')
    }
    add('Keep written clarification and seek qualified citizenship advice for exceptional cases.')
  } else {
    add(uk ? 'Local registration · In London, register the birth within 42 days. Contact the local register office and obtain the birth certificate.'
      : 'Local registration · Ask the Dubai hospital and health authority how to obtain the official birth certificate and confirm the local deadline.', origin)
    add('Indian law · Under §4, check evidence that at least one parent was an Indian citizen at birth. Register at the Indian consulate within one year of birth. Contact the mission promptly if close to that limit.', 'law')
    add('Check the required declaration that the child does not hold another country’s passport. Never sign an inaccurate statement.', 'law')
    add(uk ? 'London · Prepare the birth certificate, both parents’ passports and marriage certificate listed by the High Commission. Ask about alternatives if unavailable.'
      : 'Dubai · Follow the consulate’s online Form I instructions and confirm the supporting evidence for your family.', mission)
    add('Check the mission’s current appointment channel, who must attend and which originals to bring. Complete any online forms only through official instructions.', mission)
    if (event === 'passport') {
      add(uk ? 'London passport · Check birth registration first, the self-attested UK birth certificate copy and Annexure D signed by both parents. Ask about consent exceptions.'
        : 'Dubai passport · Check the MHA birth registration form, UAE birth certificate and English translation for Arabic records. Check marriage evidence if spouse details are missing from passports.', passport)
    }
  }
  return {
    title: warnings.length ? 'Pause for verification' : fields.event[1][event],
    detail: warnings.length ? 'Do not wait for this guide to update before contacting the authorities.'
      : fields.origin[1][origin] + ' → India · Local registration and Indian consular registration are separate.',
    warnings, refs, steps, links,
  }
}

export function resume(raw, now = Date.now()) {
  const saved = JSON.parse(raw)
  const current = plan(saved?.input, now)
  if (!current || saved.version !== version || !Number.isSafeInteger(saved.time) ||
      now < saved.time || now - saved.time >= 7 * day ||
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
