import { WELFARE_SCHEMES } from '../../../data/welfareSchemesData.js'

const pm = WELFARE_SCHEMES.find(item => item.id === 'pm-kisan')
const scope = { scheme: 'PM-KISAN', jurisdiction: 'IN', benefit: 'INR/year' }
export const sample = [
  { id: 'demo-1', version: 1, value: 3, effective: '2025-01-01' },
  { id: 'demo-2', version: 2, value: 4, effective: '2026-01-01', replaces: 'demo-1' },
  { id: 'demo-b', version: 1, value: 5, effective: '2026-02-01', source: 'Demo B' },
  { id: 'demo-east', version: 1, value: 2, effective: '2026-01-01', jurisdiction: 'East' },
].map(row => ({
  scheme: 'Demo', jurisdiction: 'West', benefit: 'units', source: 'Demo A',
  verified: null, kind: 'sample', ...row,
}))

export const rules = [
  { ...scope, id: 'pm-faq', source: 'PM-KISAN · Revised FAQ', kind: 'official',
    url: 'https://www.fw.pmkisan.gov.in/Documents/RevisedFAQ.pdf', version: 1,
    effective: '2018-12-01', verified: '2026-12-23', value: 6000 },
  { ...scope, id: 'pm-local', source: 'welfareSchemesData.js · pm-kisan', kind: 'internal',
    version: 1, effective: null, verified: null, value: pm?.annualBenefitCash },
  ...sample,
]

function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) {
    throw Error('Invalid date')
  }
  return Date.parse(value)
}

// Each observation is an edge from a scoped benefit to a source revision.
export function graph(rows = rules, now = Date.now()) {
  const groups = new Map()
  const ids = new Set()
  if (!Number.isFinite(now)) throw Error('Invalid clock')
  for (const row of rows) {
    const { id, scheme, jurisdiction, benefit, kind, version, value, source, url } = row
    if (![id, scheme, jurisdiction, benefit, source].every(x => typeof x === 'string' && x.trim()) ||
        ids.has(id) || !Number.isSafeInteger(version) || version < 1 || !Number.isFinite(value) ||
        !['official', 'internal', 'sample'].includes(kind) ||
        (kind === 'official' && (!url || new URL(url).protocol !== 'https:'))) throw Error('Invalid rule')
    ids.add(id)
    const key = JSON.stringify([scheme, jurisdiction, benefit, kind === 'sample'])
    if (!groups.has(key)) groups.set(key, { scheme, jurisdiction, benefit, history: [] })
    const verified = row.verified === null ? null : date(row.verified)
    const stale = verified !== null && (verified > now || now - verified >= 90 * 86400000)
    groups.get(key).history.push({ ...row, stale, future: row.effective !== null && date(row.effective) > now })
  }
  return [...groups.values()].map(group => {
    const { history } = group
    const replaced = new Set()
    for (const row of history) {
      if (!row.replaces) continue
      const old = history.find(item => item.id === row.replaces)
      if (!old || old.source !== row.source || old.kind !== row.kind || old.version >= row.version ||
          date(old.effective) >= date(row.effective)) throw Error('Invalid supersession')
      if (!row.future) replaced.add(old.id)
    }
    const active = history.filter(row => !row.future && !replaced.has(row.id))
    const conflict = new Set(active.map(row => row.value)).size > 1
    return { ...group, active, conflict, replaced: [...replaced],
      blocked: active.some(row => row.stale || (row.kind === 'official' && !row.verified)) }
  })
}
