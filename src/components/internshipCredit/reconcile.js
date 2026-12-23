export const owners = {
  institution: 'Institution · academic credit policy',
  programme: 'Programme · internship handbook',
  host: 'Host · placement agreement',
}
export const hours = ['Clock hours', 'Academic periods', 'Supervised hours']
export const modes = ['On site', 'Remote', 'Hybrid']
export const loads = ['Full-time', 'Part-time']
export const milestones = ['Learning plan', 'Interim review', 'Final report']
export const approvals = ['Pending', 'Recorded', 'Declined']
export const reasons = ['Initial agreement', 'Extension', 'Interruption', 'Revised terms', 'Evidence update']

function date(value) {
  if (!value) return ''
  const parsed = new Date(value + 'T00:00:00Z')
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(+parsed) ||
      parsed.toISOString().slice(0, 10) !== value) throw Error('Check calendar dates.')
  return value
}

function amount(value) {
  if (!value) return ''
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(value)) throw Error('Use non-negative totals with up to two decimal places.')
  return value
}

function choice(value, options) {
  if (value && !options.includes(value)) throw Error('Choose a listed option.')
  return value || ''
}

function range(values, prefix) {
  const start = date(values[prefix + 'Start'])
  const end = date(values[prefix + 'End'])
  if (!!start !== !!end || start > end) throw Error('Check ' + prefix + ' dates. Enter both endpoints in order.')
  return { start, end }
}

function intersects(a, b) {
  return a.start && b.start && a.start <= b.end && b.start <= a.end
}

function terms(values, key) {
  const read = suffix => values[key + suffix]
  return {
    ...range(values, key), total: amount(read('Total')), unit: choice(read('Unit'), hours),
    mode: choice(read('Mode'), modes), load: choice(read('Load'), loads),
    approval: choice(read('Approval'), key === 'plan' ? approvals : ['Required', 'Not required']),
    ...Object.fromEntries(milestones.map((label, i) => [label, date(read('Task' + i))])),
  }
}

export function record(values, history = []) {
  const plan = terms(values, 'plan')
  if (!plan.start) throw Error('Enter planned start and end dates.')
  const academic = range(values, 'academic')
  const pause = range(values, 'pause')
  if (pause.start && (pause.start < plan.start || pause.end > plan.end)) throw Error('Keep interruption dates inside the placement.')
  const previous = history.at(-1)
  const reason = previous ? choice(values.reason, reasons.slice(1)) : reasons[0]
  if (!reason) throw Error('Select a reason for the revision.')
  if (reason === 'Extension' && plan.end <= previous.plan.end) throw Error('An extension needs a later planned end date.')
  if (reason === 'Interruption' && !pause.start) throw Error('Enter interruption dates.')
  const rules = Object.fromEntries(Object.keys(owners).map(key => {
    const rule = terms(values, key)
    const reference = (values[key + 'Ref'] || '').trim()
    if (!reference || reference.length > 64 || /[\r\n]/.test(reference)) throw Error('Add a short document reference for ' + key + '.')
    return [key, { ...rule, reference }]
  }))
  return { version: history.length + 1, reason, plan, academic, pause, rules }
}

export function reconcile({ plan, academic, pause, rules }) {
  const results = []
  for (const [key, rule] of Object.entries(rules)) {
    const ask = (issue, question) => results.push({ key, issue, question })
    const others = Object.values(rules)
    if (!rule.start) ask('Dates unspecified', 'Which placement dates apply?')
    else if (rule.start !== plan.start || rule.end !== plan.end) ask('Different dates', 'Can you confirm the planned dates in writing?')
    if (key === 'institution' && intersects(plan, academic)) ask('Academic overlap', 'How should I handle the overlapping academic commitment?')
    if (pause.start) ask('Interrupted placement', 'How should the break and any make-up time be documented?')
    for (const field of ['load', 'mode']) {
      if (!rule[field] || !plan[field]) ask('Unclear ' + field, 'Which ' + field + ' applies to this placement?')
      else if (rule[field] !== plan[field]) ask('Different ' + field, 'Can you approve the proposed ' + field + ' or amend the terms?')
    }
    if (!rule.unit || !plan.unit) ask('Missing hour definition', 'How is attendance counted?')
    else {
      if (rule.unit !== plan.unit || others.some(other => other.unit && other.unit !== rule.unit))
        ask('Inconsistent hour definitions', 'Which units and conversion rules apply?')
      if (!rule.total || !plan.total) ask('Incomplete attendance', 'Which attendance records and minimum total are needed?')
      else if (rule.unit === plan.unit && Number(plan.total) < Number(rule.total))
        ask('Recorded total below minimum', 'How can I document remaining attendance?')
    }
    if (rule.total && rule.unit && others.some(other => other.unit === rule.unit && other.total && Number(other.total) !== Number(rule.total)))
      ask('Different attendance minimums', 'How should the different attendance thresholds be reconciled?')
    if (!rule.approval || (rule.approval === 'Required' && plan.approval !== 'Recorded'))
      ask('Approval unresolved', 'Is supervisor sign-off required, and what proof is accepted?')
    for (const label of milestones) {
      const due = rule[label]
      if (!due && !plan[label] && !others.some(other => other[label])) continue
      if (!due) ask(label + ' unspecified', 'Does this milestone have a deadline?')
      else {
        if (others.some(other => other[label] && other[label] !== due))
          ask(label + ' dates differ', 'Which submission deadline applies?')
        if (!plan[label] || plan[label] > due) ask(label + ' missing or late', 'What evidence or revised deadline can you accept?')
        if (pause.start && pause.start <= due && due <= pause.end) ask(label + ' during break', 'Can the milestone be rescheduled?')
      }
    }
  }
  return results
}

export function report(history, detailed = false) {
  return ['Private discrepancy report · Only the institution decides academic credit.',
    ...history.flatMap(entry => {
      const findings = reconcile(entry)
      return [
      'Version ' + entry.version + (detailed ? ' · ' + entry.reason : ''),
      ...(detailed ? [JSON.stringify(entry, null, 2)] : []),
      ...Object.entries(owners).flatMap(([key, owner]) => {
        const rows = findings.filter(row => row.key === key)
        return [owner, ...(rows.length ? rows.map(row => row.issue + ' — ' + row.question) : ['No discrepancy flagged. Confirm with the owner.'])]
      }),
      ]
    }),
  ].join('\n')
}
