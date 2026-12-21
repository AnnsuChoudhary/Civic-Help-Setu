export const version = '1.0'
export const key = 'civic.apostille.v1'
const day = 86400000
const hcch = 'https://www.hcch.net/en/instruments/conventions/'
const source = (authority, url, effective = 'Not stated') =>
  ({ authority, url, effective, verified: '2026-12-21' })

export const sources = {
  treaty: source('HCCH · Convention, Articles 1–5 and 12', hcch + 'full-text/?cid=41', '1965-01-24 (general)'),
  status: source('HCCH · Contracting parties', hcch + 'status-table/?cid=41', 'India 2005-07-14 · UK 1965-01-24'),
  objections: source('HCCH · Objections and withdrawals for India',
    hcch + 'status-table/notifications/?csid=929&disp=type', 'German objection dated 2005-04-21'),
  india: source('Indian Ministry of External Affairs · Attestation',
    'https://www.mea.gov.in/apostille-menu.htm'),
  GB: source('UK Legalisation Office · GOV.UK', 'https://www.gov.uk/get-document-legalised'),
  DE: source('German Federal Foreign Office · International documents (German)',
    'https://www.auswaertiges-amt.de/de/service/konsularinfo/internationaler-urkundenverkehr'),
}

export const fields = {
  origin: ['Issuing jurisdiction', { GB: 'United Kingdom (excluding territories and dependencies)', DE: 'Germany', other: 'Other or unsure' }],
  document: ['Civil registry certificate', { birth: 'Birth', marriage: 'Marriage', death: 'Death' }],
  office: ['Receiving office in India', { central: 'Central government', state: 'State or local office', private: 'Private organisation', unknown: 'Not yet known' }],
  evidence: ['Do official instructions agree?', { yes: 'Yes', unknown: 'Not checked or unclear', conflict: 'Instructions conflict' }],
}

const routes = {
  GB: {
    title: 'Check the UK paper apostille route',
    detail: 'For UK public registry certificates, ask the UK Legalisation Office about a paper apostille. Birth, marriage and death certificates are excluded from its e-Apostille service.',
    action: 'Confirm the registry certificate format with the UK Legalisation Office before applying for a paper apostille.',
  },
  DE: {
    title: 'Check consular legalisation',
    detail: 'Germany objected to India’s accession. The Convention does not apply between this pair. German guidance describes prior authentication as a usual step, subject to the receiving country’s instructions.',
    action: 'Ask the Indian mission covering the place of issue whether legalisation is needed and which German authority must authenticate first.',
  },
}

export function valid(input) {
  return Object.entries(fields).every(([name, [, options]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(options, input[name]))
}

export function plan(input, now = Date.now(), catalog = sources) {
  if (!valid(input)) return null
  const { origin, document, office, evidence } = input
  const route = routes[origin]
  const refs = ['treaty', 'status', 'objections', 'india', ...(route ? [origin] : [])]
  const stale = refs.some(id => {
    const age = now - Date.parse(catalog[id]?.verified)
    return !(age >= 0 && age < 90 * day)
  })
  const warnings = [
    stale && 'Source review overdue or date invalid. Recheck current official guidance.',
    !route && 'Unsupported jurisdiction. Check treaty dates, territorial scope and objections with the issuing authority and Indian mission.',
    evidence === 'conflict' && 'Conflicting instructions. Ask both authorities to reconcile them in writing.',
    evidence === 'unknown' && 'Official requirements remain unconfirmed.',
    office === 'unknown' && 'Identify the receiving office first.',
  ].filter(Boolean)
  const question = {
    birth: 'Ask which birth record and parental details the office needs.',
    marriage: 'Ask whether a civil register extract or full marriage certificate is needed.',
    death: 'Ask which death register extract and number of copies are needed.',
  }[document]
  const recipient = {
    central: 'Get the central department’s current filing checklist.',
    state: 'Check the specific state and district procedure separately with the registrar.',
    private: 'Request the organisation’s written policy separately from government rules.',
    unknown: 'Identify who will receive the certificate in India.',
  }[office]
  return {
    refs, warnings,
    title: warnings.length ? 'Pause for verification' : route.title,
    detail: warnings.length ? 'Confirm the route before paying or sending originals.' : route.detail,
    steps: [
      recipient, question,
      warnings.length ? 'Resolve the warnings above and confirm the authentication route in writing.' : route.action,
      'Confirm original versus certified copy and who may certify it.',
      'Confirm language, translator credentials and whether the translation needs separate authentication.',
      'Compare the evidence with the office checklist before filing independently.',
    ],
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
