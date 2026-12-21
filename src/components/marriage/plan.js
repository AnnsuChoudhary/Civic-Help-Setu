/**
 * @typedef {'GB'|'AU'|'other'} Country
 * @typedef {'local'|'mission'|'registered'|'use'} MarriageEvent
 * @typedef {'passport'|'registrar'|'bank'|'unknown'} Authority
 * @typedef {'checked'|'unknown'|'conflict'} Evidence
 * @typedef {{origin:Country, event:MarriageEvent, office:Authority, evidence:Evidence}} Intake
 * @typedef {{authority:string, url:string, effective:string, verified:string}} Source
 * @typedef {{title:string, detail:string, warnings:string[], steps:string[], refs:string[], links:string[]}} Workflow
 */
export const version = '1.0'
export const key = 'civic.marriage.v1'
const day = 86400000
const hcch = 'https://www.hcch.net/en/instruments/conventions/'
const source = (authority, url, effective = 'Not stated') =>
  ({ authority, url, effective, verified: '2026-12-21' })

/** @type {Record<string, Source>} */
export const sources = {
  treaty: source('HCCH · Convention, Articles 1–5 and 12', hcch + 'full-text/?cid=41', '1965-01-24 (general)'),
  status: source('HCCH · Contracting parties', hcch + 'status-table/?cid=41', 'India 2005-07-14 · UK 1965-01-24 · Australia 1995-03-16'),
  objections: source('HCCH · Objections and withdrawals for India',
    hcch + 'status-table/notifications/?csid=929&disp=type', 'Varies by country'),
  india: source('Indian Ministry of External Affairs · Attestation',
    'https://www.mea.gov.in/apostille-menu.htm'),
  GB: source('UK Legalisation Office · GOV.UK', 'https://www.gov.uk/get-document-legalised'),
  london: source('High Commission of India, London · Consular jurisdiction',
    'https://www.hcilondon.gov.in/page/consular-jurisdiction/'),
  canberra: source('High Commission of India, Canberra · Mission contacts',
    'https://www.hcicanberra.gov.in/'),
  law: source('India Code · Foreign Marriage Act §§3–5, 17',
    'https://upload.indiacode.nic.in/showfile?actid=AC_CEN_3_20_00029_196933_1517807324405&filename=a1969-33.pdf&type=actfile', '1969-08-31'),
  notice: source('GOV.UK · Giving notice', 'https://www.gov.uk/marriages-civil-partnerships/give-notice'),
  registry: source('GOV.UK · Ceremony and certificate', 'https://www.gov.uk/marriages-civil-partnerships/plan-your-ceremony'),
  australia: source('Australian Attorney-General’s Department · Get married',
    'https://www.ag.gov.au/families-and-marriage/marriage/get-married'),
  AU: source('Australian Department of Foreign Affairs and Trade · Apostilles',
    'https://www.dfat.gov.au/about-us/our-services/apostilles-authentications-certificates-of-no-impediment-to-marriage/Pages/apostilles-authentications-and-certificates-of-no-impediment-to-marriage'),
}

export const fields = {
  origin: ['Marriage jurisdiction', { GB: 'United Kingdom · England and Wales only', AU: 'Australia', other: 'Other or unsure' }],
  event: ['Marriage journey', {
    local: 'Plan a local civil marriage', mission: 'Ask about an Indian consular ceremony',
    registered: 'Explore Indian registration after a local marriage', use: 'Use a local certificate in India',
  }],
  office: ['Receiving office in India', {
    passport: 'Passport office', registrar: 'State registrar', bank: 'Bank', unknown: 'Undecided',
  }],
  evidence: ['Official instructions', { checked: 'Checked and consistent', unknown: 'Still checking', conflict: 'Conflicting' }],
}

const questions = {
  passport: 'Ask the passport office which evidence it accepts for your requested record change.',
  registrar: 'Ask the state registrar which local procedure, if any, covers a marriage celebrated abroad.',
  bank: 'Request the bank’s own evidence policy separately from government rules.',
  unknown: 'Identify the receiving office and request its current checklist.',
}

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, options]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(options, input[name]))) return null

  const { origin, event, office, evidence } = input
  const uk = origin === 'GB'
  const local = uk ? 'registry' : 'australia'
  const ceremony = event === 'mission'
  const mission = uk ? 'london' : 'canberra'
  const refs = ['law']
  if (origin !== 'other' && (ceremony || event === 'registered')) refs.push(mission)
  if (origin !== 'other' && !ceremony) {
    if (uk && event === 'local') refs.push('notice')
    refs.push(local, origin, 'treaty', 'status', 'objections', 'india')
  }
  const stale = refs.some(id => {
    const age = now - Date.parse(catalog[id]?.verified)
    return !(age >= 0 && age < 90 * day)
  })
  const warnings = [
    stale && 'Source review overdue or date invalid. Recheck with the issuing authorities.',
    origin === 'other' && 'Unsupported jurisdiction. Confirm the local rules and mission coverage.',
    evidence === 'conflict' && 'Conflicting instructions. Request written clarification from both offices.',
    evidence === 'unknown' && 'Official requirements are unconfirmed.',
  ].filter(Boolean)
  const steps = []
  const links = []
  function add(text, id = '') {
    steps.push(text)
    links.push(id)
  }
  if (warnings.length) {
    add('Check the local registry and Indian mission instructions before acting.')
    add('Resolve each warning before paying fees or sharing evidence.')
  } else if (ceremony) {
    add('Identify the Indian post responsible for your area before requesting an appointment.', mission)
    add('Ask the Indian mission covering this location whether an appointed Marriage Officer offers ceremonies. Section 4 requires at least one Indian citizen and other conditions.', 'law')
    add('Confirm local permission, residence, written notice, witnesses and evidence with that officer before booking.', 'law')
    add('Ask how to obtain and use the officer’s certificate. Local registry apostille instructions may differ.')
  } else {
    if (event === 'local') {
      if (uk) add('For a civil ceremony in England or Wales, contact the register office about giving notice and immigration-related evidence.', 'notice')
      else add('In Australia, arrange an authorised celebrant and confirm the notice and identity evidence with them.', 'australia')
    }
    add(uk ? 'Contact the local register office in England or Wales for the registered marriage certificate.'
      : 'The celebrant submits the paperwork to the state or territory registry. Request the official certificate there.', local)
    if (event === 'registered') {
      add('Check which Indian post covers the place of marriage.', mission)
      add('Under §17, a party can request registration in writing from a Marriage Officer. The officer checks local validity, Indian citizenship of at least one party at marriage and other statutory conditions. Confirm mission jurisdiction first.', 'law')
    }
    add('Check India and the issuing country’s treaty dates and any objections before choosing authentication.', 'status')
    add(uk ? 'If required, check paper apostille arrangements with the UK Legalisation Office. Marriage certificates are excluded from e-Apostilles.'
      : 'If required, ask DFAT through an Australian Passport Office about an apostille for the registry certificate.', origin)
    add('India’s MEA generally expects no extra legalisation for a valid Convention apostille. Confirm the document’s separate administrative use.', 'india')
  }
  add(questions[office])
  add('Ask which language, certified translation, translator credentials and original or certified copies the office accepts.')
  return {
    title: warnings.length ? 'Pause for verification' : fields.event[1][event],
    detail: warnings.length ? 'Resolve uncertainty before proceeding.' :
      fields.origin[1][origin] + ' → India · Confirm each office’s requirements separately.',
    steps, links, warnings, refs,
  }
}

export function resume(raw, now = Date.now()) {
  const saved = JSON.parse(raw)
  const current = plan(saved?.input, now)
  if (!current || saved.version !== version || !Number.isSafeInteger(saved.time) ||
      now < saved.time || now - saved.time >= 7 * day ||
      !Array.isArray(saved.done) || saved.done.length !== current.steps.length ||
      !saved.done.every(value => typeof value === 'boolean')) throw Error('Invalid or expired plan')
  const input = Object.fromEntries(Object.keys(fields).map(name => [name, saved.input[name]]))
  return { input, done: current.title === saved.title ? saved.done : [] }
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
