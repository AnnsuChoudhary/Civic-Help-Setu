/**
 * @typedef {'GB'|'US'|'other'} Country
 * @typedef {'planning'|'acquired'|'declare'|'completed'|'unknown'} Status
 * @typedef {'clear'|'uncertain'|'conflict'} Evidence
 * @typedef {{origin:Country,status:Status,exception:'none'|'minor'|'risk'|'passport'|'other',evidence:Evidence}} Intake
 * @typedef {{authority:string,url:string,effective:string,verified:string}} Source
 * @typedef {{title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.citizenship.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, url, effective = 'Not established') =>
  ({ authority, url, effective, verified: '2026-12-21' })

/** @type {Record<string, Source>} */
export const sources = {
  law: source('Ministry of Home Affairs · Citizenship Act §§8–9',
    'https://www.indiancitizenshiponline.nic.in/Documents/UserGuide/Citizenship_Act_1955_16042019.pdf', '1955-12-30 (Act commencement)'),
  faq: source('Ministry of Home Affairs · Section 8 FAQ',
    'https://www.indiancitizenshiponline.nic.in/Renounce/Documents/Notice/ic_faq_05072024.pdf', 'Not stated · FAQ dated 2024-07-05'),
  form: source('Ministry of Home Affairs · Renunciation user guide',
    'https://indiancitizenshiponline.nic.in/Renounce/Documents/PublicUserGuide/RenunciationPublicUserGuide.pdf'),
  oci: source('Ministry of Home Affairs · OCI notification',
    'https://www.mea.gov.in/images/pdf/gazettenotificationonrightsofocicardholdersmarch042021.pdf#page=4', '2021-03-04'),
  GB: source('UK Home Office · Citizenship ceremonies', 'https://www.gov.uk/citizenship-ceremonies'),
  US: source('US Citizenship and Immigration Services · Naturalization',
    'https://my.uscis.gov/citizenship/what_to_expect'),
  london: source('High Commission of India, London · Passport surrender',
    'https://www.hcilondon.gov.in/page/surrender-passport/'),
  sf: source('Indian Consulate, San Francisco · Surrender FAQ',
    'https://www.cgisf.gov.in/page/faqs-on-renunciation-of-indian-citizenship/'),
  penalty: source('Indian Consulate, San Francisco · Passport penalty advisory',
    'https://www.cgisf.gov.in/new/page/general-information/'),
}

export const fields = {
  origin: ['Naturalisation country and Indian mission', {
    GB: 'United Kingdom · London', US: 'United States · San Francisco', other: 'Other or unsure',
  }],
  status: ['Current stage', {
    planning: 'Indian citizen considering foreign naturalisation',
    acquired: 'Voluntarily acquired foreign citizenship',
    declare: 'Indian citizen considering a Section 8 declaration',
    completed: 'Surrender or renunciation certificate received',
    unknown: 'Uncertain or non-voluntary acquisition',
  }],
  exception: ['Special circumstances', {
    none: 'None known · adult case', minor: 'Minor applicant or affected children',
    risk: 'Possible gap in citizenship', passport: 'Lost passport, delayed surrender or later passport use',
    other: 'Other or prefer private review',
  }],
  evidence: ['Records and official directions', {
    clear: 'Consistent', uncertain: 'Missing or unclear', conflict: 'Conflicting dates or instructions',
  }],
}

const exceptions = {
  minor: 'Ask a nationality lawyer about the child’s independent position before acting.',
  risk: 'Risk of statelessness. Do not proceed without confirmation of nationality and specialist advice.',
  passport: 'Contact the mission promptly about missing documents, delays or any passport use. Ask for a written assessment.',
  other: 'Request a confidential case review from the mission and qualified counsel.',
}

const titles = {
  planning: 'Before naturalisation', acquired: 'After voluntary acquisition · Passport surrender',
  declare: 'Section 8 · Declaration and registration', completed: 'After certification',
}

/** @param {Intake} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, options]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(options, input[name]))) return null
  const { origin, status, exception, evidence } = input
  const uk = origin === 'GB'
  const mission = uk ? 'london' : 'sf'
  const refs = ['law', 'faq', 'oci']
  if (origin !== 'other') refs.push(origin, mission)
  if (origin === 'US') refs.push('penalty')
  if (status === 'declare') refs.push('form')
  const stale = refs.some(id => {
    const age = now - Date.parse(catalog[id]?.verified)
    return !(age >= 0 && age < 90 * day)
  })
  const warnings = [
    stale && 'Source review overdue or date invalid. Verify current instructions directly.',
    origin === 'other' && 'Unsupported jurisdiction. Confirm the responsible nationality authority and Indian mission.',
    status === 'unknown' && 'Do not assume voluntary acquisition. Seek an official determination of whether, when and how citizenship was acquired.',
    exceptions[exception],
    evidence === 'uncertain' && 'Obtain official confirmation of missing records or dates.',
    evidence === 'conflict' && 'Keep both versions. Request written clarification from both authorities before proceeding.',
  ].filter(Boolean)
  const steps = []
  const links = []
  function add(text, id = '') {
    steps.push(text)
    links.push(id)
  }
  if (warnings.length) {
    if (!stale && exception === 'minor') {
      add('Section 8(2) provides for loss of Indian citizenship by minor children on a parent’s Section 8 renunciation and a declaration to resume within one year after attaining full age. Confirm applicability urgently. Do not extend this to Section 9.', 'law')
    }
    if (!stale && exception === 'passport' && origin === 'US') {
      add('San Francisco warns of penalties for non-surrender and later travel on an Indian passport. Ask the consulate to assess your facts.', 'penalty')
    }
    add('Seek prompt official review before signing a declaration, travelling or using a passport.')
    add('List the relevant notices, certificate dates and passport history privately for your adviser.')
  } else {
    add(uk
      ? 'UK process · For an ordinary adult citizenship ceremony, GOV.UK describes receiving the certificate at the ceremony. Confirm the effective date with the Home Office.'
      : 'US process · In the standard naturalisation process USCIS identifies the oath as the citizenship step. Keep the naturalisation certificate and confirm any exception.', origin)
    if (status === 'declare') {
      add('Indian law · Section 8 concerns an Indian citizen of full age and capacity. Cessation follows registration of the declaration. Check the effect on minor children and avoid statelessness.', 'law')
      add('Before applying, ask the mission to confirm Section 8 applies. Review Form XXII and the online declaration instructions.', 'form')
      add('Application · MHA directs submission of the hard copy to the selected office within three months of online submission. Attend in person for interview, signature and verification.', 'faq')
      add('Timing · MHA estimates about 60 days from the office uploading the signed hard copy. This is not a guaranteed completion date.', 'faq')
    } else {
      add('Indian law · Section 9 generally provides for cessation on voluntary acquisition of another citizenship. Confirm the date, statutory exceptions and disputed facts with the competent authority.', 'law')
      if (status === 'planning') {
        add('Before committing, ask both authorities how the change would affect travel and family members. Do not treat a pending application as completed naturalisation.')
      }
      if (status !== 'completed') {
        add(uk
          ? 'London · After voluntary acquisition, check the surrender certificate application through Passport Seva. London says a separate parallel Section 8 application is unnecessary in these cases.'
          : 'San Francisco · The consulate calls its passport cancellation record a Renunciation/Surrender Certificate. Confirm the checklist and arrange surrender of the last Indian passport through its designated channel.', mission)
        add(uk
          ? 'London · Confirm the VFS appointment, printed form, foreign passport and naturalisation certificate copies, original Indian passport and copies, photograph and current fees. London warns that failure to surrender may be an offence.'
          : 'Prepare evidence of acquisition, foreign citizenship and the last Indian passport. Check current VFS mail or appointment instructions and fees.', mission)
        if (!uk) {
          add('San Francisco estimates 15 working days for complete documentation, excluding mailing. Confirm current processing before making plans.', 'sf')
          add('The consulate warns of penalties for non-surrender and later Indian passport travel. Confirm any liability directly. Do not rely on a grace period for travel.', 'penalty')
        }
      }
    }
    add('After confirmation · Keep the certificate and cancellation record. Check with issuing authorities about surrender of citizenship-based documents such as voter ID.', 'faq')
    add('OCI is a separate status for foreign nationals. Do not assume automatic registration, Indian citizenship or travel permission. Confirm entry documents before travel.', 'oci')
    add('Institutional policy · Check provider appointments and delivery separately. Ask banks about updating records only through their official channels.')
  }
  return {
    title: warnings.length ? 'Official review needed' : titles[status],
    detail: warnings.length ? 'This case needs individual review. Do not rely on a standard timeline.'
      : 'Check the legal route before choosing a certificate. Ask your mission about passport surrender separately.',
    refs, warnings, steps, links,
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
