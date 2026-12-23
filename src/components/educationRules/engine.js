const limits = { years: [0, 100], semesters: [0, 100], year: [1, 100], rank: [1, Infinity],
  percentage: [0, 100], cgpa: [0, 10], topPercent: [0, 100] }
const flags = ['homeInstitute', 'regularThroughout', 'fullTimeOnSiteMonth', 'exception']
export function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
}
function number(field, value) {
  const bounds = limits[field]
  return bounds && Number.isFinite(value) && value >= bounds[0] && value <= bounds[1] &&
    (['percentage', 'cgpa', 'topPercent'].includes(field) || Number.isSafeInteger(value))
}

function evaluate([field, op, limit], profile) {
  const value = profile[field]
  if (op === 'either' && field === 'marks') {
    if (!Array.isArray(limit) || limit.length !== 2 || !number('percentage', limit[0]) || !number('cgpa', limit[1])) return null
    const grades = ['percentage', 'cgpa'].flatMap((key, i) =>
      profile[key] == null ? [] : [profile[key] >= limit[i]])
    if (new Set(grades).size !== 1) return null
    return grades[0]
  }
  if (op === 'is') return typeof value === 'boolean' ? value === limit : null
  if (!number(field, value)) return null
  if (op === 'in') return Array.isArray(limit) && limit.length && limit.every(x => number(field, x)) ? limit.includes(value) : null
  if (!number(field, limit)) return null
  if (op === 'min') return value >= limit
  if (op === 'max') return value <= limit
  return null
}

export function simulate(catalog, test) {
  const trace = []
  const review = reason => ({ outcome: 'needs-review', trace: [...trace, reason] })
  try {
    const { date, programme, profile } = test
    if (!validDate(date)) return review('Invalid simulation date')
    const active = catalog.filter(r => r.id === programme && validDate(r.from) && validDate(r.through) &&
      r.from <= date && date <= r.through)
    if (active.length !== 1) return review(active.length ? 'Overlapping versions' : 'Missing effective rule')
    const rule = active[0]
    if (!validDate(rule.checked) || !rule.section || !rule.source.startsWith('https://') ||
        !rule.evidence.length || !rule.exceptions.length) return review('Missing source, evidence or exception definition')
    if (date === rule.through && rule.cutoff) return review('Confirm closing time and zone')
    for (const [field, value] of Object.entries(profile)) {
      if (['evidence', 'track'].includes(field) || value == null) continue
      if (flags.includes(field) ? typeof value !== 'boolean' : !number(field, value)) return review('Unknown or invalid input')
    }
    if (profile.exception) return review('Unhandled exception')
    const branches = rule.branches.filter(b => b.tracks.includes(profile.track))
    if (branches.length !== 1) return review(branches.length ? 'Overlapping conditions' : 'Missing course rule')
    const { clauses } = branches[0]
    const fields = clauses.map(clause => clause[0])
    if (!clauses.length || branches[0].required.some(field => !fields.includes(field))) return review('Missing clauses')
    if (new Set(fields).size !== fields.length) return review('Overlapping clauses')
    if (!Array.isArray(profile.evidence) || rule.evidence.some(id => !profile.evidence.includes(id)))
      return review('Missing required evidence')
    let failed = false
    for (const exception of rule.exceptions) {
      if (typeof exception.equals !== 'boolean' || typeof profile[exception.field] !== 'boolean') return review('Unconfirmed exception')
      if (profile[exception.field] === exception.equals) { failed = true; trace.push(exception.reason) }
    }
    for (const clause of clauses) {
      const result = evaluate(clause, profile)
      const label = clause.join(' ')
      if (result === null) return review(label + ' · missing or conflicting evidence')
      trace.push(label + (result ? ' · met' : ' · unmet'))
      if (!result) failed = true
    }
    return { outcome: failed ? 'outside' : 'matches', trace }
  } catch { return review('Invalid rule structure') }
}

export function run(catalog, tests) {
  return tests.map(test => {
    const result = simulate(catalog, test)
    return { ...test, ...result, pass: result.outcome === test.expected }
  })
}

export function diagnostics(catalog) {
  const issues = []
  for (const rule of catalog) {
    const tracks = new Set()
    if (!rule.branches?.length) issues.push(rule.id + ' · missing course rules')
    for (const branch of rule.branches || []) {
      if (!branch.clauses?.length) issues.push(rule.id + ' · missing clauses')
      for (const track of branch.tracks) {
        if (tracks.has(track)) issues.push(rule.id + ' · overlapping conditions for ' + track)
        tracks.add(track)
      }
    }
    if (!validDate(rule.from) || !validDate(rule.through) || rule.from > rule.through)
      issues.push(rule.id + ' · invalid effective window')
    if (catalog.some(other => other !== rule && other.id === rule.id && other.from <= rule.through && rule.from <= other.through))
      issues.push(rule.id + ' · overlapping versions')
  }
  return [...new Set(issues)]
}
