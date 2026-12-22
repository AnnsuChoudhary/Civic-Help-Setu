/**
 * @typedef {'GB'|'AU'|'other'|'unknown'|'conflict'} Country
 * @typedef {'United Kingdom'|'Australia'|'Other country'|'Unknown'|'Conflicting records'|'At sea'} Jurisdiction
 * @typedef {'contract'|'wages'|'abandonment'|'injury'|'return'} Service
 * @typedef {{port:Country|'sea',flag:Country,category:Service}} MaritimeCase
 * @typedef {{authority:string,name:string,url:string,effective:string,verified:string}} Source
 * @typedef {{text:string,id:string}} Evidence
 * @typedef {{jurisdiction:Jurisdiction,title:string,detail:string,refs:string[],warnings:string[],steps:string[],links:string[]}} Workflow
 */
export const key = 'civic.seafarer.v1'
export const version = '1.0'
const day = 86400000
const source = (authority, name, url, effective = 'Effective date not established') => ({
  authority, name, url, effective, verified: '2026-12-22',
})
const amsa = (name, path) => source('Australian Maritime Safety Authority', name, 'https://www.amsa.gov.au/' + path)

/** @type {Record<string,Source>} */
export const sources = {
  emergency: amsa('Emergency procedures · crew injury', 'sites/default/files/amsa581-emergency-procedures-flipchart.pdf'),
  india: source('Directorate General of Shipping, India', 'e-Navik grievance support', 'https://www.dgma.gov.in/crew-division/e-navik-grievance-redressal-mechanism'),
  cdc: source('Directorate General of Maritime Administration, India', 'Continuous Discharge Certificate', 'https://www.dgma.gov.in/crew-division/crew-continuous-discharge-certificate'),
  welfare: source('ISWAN', 'SeafarerHelp for crew and families', 'https://www.iswan.org.uk/seafarerhelp/'),
  union: source('International Transport Workers’ Federation', 'Unpaid wages and inspector support', 'https://www.itfseafarers.org/en/resources/if-your-wages-have-not-been-paid'),
  imo: source('International Maritime Organization', 'Seafarer abandonment', 'https://www.imo.org/en/ourwork/legal/pages/seafarer-abandonment.aspx', 'MLC financial security amendments entered into force 2017-01-18'),
  scope: amsa('Maritime Labour Convention overview', 'australian-seafarers-welfare-council/maritime-labour-convention'),
  AU: amsa('Onboard and onshore complaints', 'vessels-operators/seafarer-safety/onboard-and-onshore-complaints-resolution-maritime-labour'),
  GB: source('UK Maritime and Coastguard Agency', 'Onshore complaints · MGN 487',
    'https://www.gov.uk/government/publications/mgn-487-m-amendment-2-maritime-labour-convention-mlc-2006-on-shore-complaints/mgn-487-m-amendment-2-mlc-2006-on-shore-complaints'),
  GBterms: source('UK Government', 'Seafarer working and living rights', 'https://www.gov.uk/seafarer-working-and-living-rights/maritime-labour-convention'),
}

const countries = { GB: 'United Kingdom', AU: 'Australia', other: 'Other country', unknown: 'Unknown', conflict: 'Conflicting records' }
export const fields = {
  port: ['Current port country', { ...countries, sea: 'At sea' }],
  flag: ['Vessel flag (country of registration)', countries],
  category: ['Main concern', {
    contract: 'Contract and documents', wages: 'Unpaid wages', abandonment: 'Possible abandonment',
    injury: 'Injury or illness', return: 'Repatriation or relief overdue',
  }],
}

const fresh = (s, now) => {
  const age = now - Date.parse(s?.verified)
  return age >= 0 && age < 90 * day
}

export function safety(now = Date.now()) {
  return fresh(sources.emergency, now)
    ? 'For injury or immediate danger aboard, alert the bridge or master now and follow the vessel’s emergency procedures. Seek urgent medical assistance.'
    : 'Emergency source review overdue. Seek immediate help through the vessel’s current emergency procedures.'
}

/** @param {MaritimeCase} input @returns {Workflow|null} */
export function plan(input, now = Date.now(), catalog = sources) {
  if (!Object.entries(fields).every(([name, [, choices]]) =>
    typeof input?.[name] === 'string' && Object.hasOwn(choices, input[name]))) return null
  const { port, flag, category } = input
  const refs = new Set(['india', 'welfare', 'scope', 'union'])
  const warnings = []
  for (const [role, country] of [['Port', port], ['Flag', flag]]) {
    if (country === 'conflict') warnings.push(role + ' records conflict. Ask the relevant maritime authority to verify them before relying on this route.')
    else if (country === 'other' || country === 'unknown') warnings.push(role + ' jurisdiction unsupported or unknown. Confirm the responsible authority independently.')
    else if (country !== 'sea') refs.add(country)
  }
  if (category === 'contract') refs.add('cdc')
  if (category === 'injury') refs.add('emergency')
  if (category === 'abandonment') refs.add('imo')
  if (flag === 'GB' && ['return', 'contract'].includes(category)) refs.add('GBterms')
  const stale = [...refs].some(id => !fresh(catalog[id], now))
  if (stale) warnings.push('Source review overdue or date invalid. Verify current instructions with the issuer.')
  /** @type {Evidence[]} */
  const tasks = []
  const add = (text, id = '') => tasks.push({ text, id })
  if (!stale) {
    if (category === 'injury') add('After urgent care, ask the master how the injury was recorded. Keep treatment and incident records private.', 'emergency')
    if (category === 'abandonment') add('Flag missing supplies, loss of support or inability to return home to the relevant authorities. Ask about the ship’s abandonment financial security provider and whether protection applies.', 'imo')
    if (category === 'wages') add('Compare the agreed wage with payslips, deductions, overtime and payments received. Ask an ITF inspector about recovery options.', 'union')
    if (category === 'return') add('Ask the shipowner for written relief and return arrangements, including destination, travel costs and delays. Check which MLC provisions apply.', 'scope')
    if (category === 'contract') add('Check the employment agreement for employer, duties, pay, rest, termination and return terms. Compare your passport, medical and training certificates privately with joining instructions. Ask which provisions cover the vessel.', 'scope')
    if (refs.has('GBterms')) add('UK flag · Check the UK guide for vessel coverage, medical certification and agreement terms including repatriation.', 'GBterms')
    if (flag === 'GB') add('Flag state · Ask the UK Maritime and Coastguard Agency (MCA) about oversight of the UK-registered ship and the applicable complaint process.', flag)
    if (flag === 'AU') add('Flag state · For Australian registration, check the onboard complaint process and oversight with the Australian Maritime Safety Authority (AMSA).', flag)
    if (port === 'GB') add('Port state · In a UK port a seafarer may raise a complaint with an MCA surveyor, including on a foreign ship.', port)
    if (port === 'AU') add('Port state · In Australia check AMSA’s onshore MLC complaint process and separate safety reporting options.', port)
    if (port === 'sea') add('At sea · Check the onboard complaint procedure and flag authority. Identify the next port authority for assistance. Do not wait for port in an emergency.', 'scope')
    add('Indian support · Review e-Navik for seafarer grievances, including recruitment or placement issues. Check the current reporting options directly.', 'india')
    add('Independent welfare · Crew or family can reach ISWAN’s multilingual SeafarerHelp through its contact page. This is not emergency dispatch.', 'welfare')
    add('Private evidence · Keep the vessel name, IMO number, flag, employer, shipowner, agent and signed agreement securely outside this guide.', 'union')
  }
  if (category === 'contract' && !stale) add('India · Check the maritime authority’s Continuous Discharge Certificate guidance for your CDC questions.', 'cdc')
  else add('Check your seafarer documents privately against the applicable joining instructions.')
  add('Keep a private chronology of requests, dates, port calls and replies. Enter dates only here. Ask before sharing another person’s details.')
  return {
    jurisdiction: fields.port[1][port], title: fields.category[1][category],
    detail: 'The shipowner handles operational arrangements. Flag authorities oversee registered ships. Port authorities assess local complaints. Regulators and courts decide remedies within their powers. Unions and welfare services assist without guaranteeing relief. This guide files nothing and contacts nobody.',
    refs: [...refs], warnings, steps: tasks.map(t => t.text), links: tasks.map(t => t.id),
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
