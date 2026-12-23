const certificate = {
  office: 'IIT Kanpur · Academic Section', basis: 'working',
  scope: 'FARE Fellows only. Excludes Saturday, Sunday and gazetted holidays. Confirm the request category and receipt date.',
  versions: [{ issued: '2025-05-01', url: 'https://iitk.ac.in/doaa/data/Office%20Order%20No%20No.%20IITKDOAA2024-251811.pdf' }],
}
const scholarship = [
  { issued: '2026-10-01', cutoff: '2026-11-15', url: 'https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2317657&lang=2&reg=48' },
  { issued: '2026-10-31', cutoff: '2026-11-30', url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2330936&lang=1&reg=3' },
]
export const services = {
  standard: { ...certificate, title: 'Certificate · IIT Kanpur FARE standard', min: 3, max: 4 },
  urgent: { ...certificate, title: 'Certificate · IIT Kanpur FARE urgent', min: 1, max: 1 },
  admission: {
    title: 'Admissions · Delhi University UG July 2025', office: 'Allocated college · online application verification and approval',
    basis: 'fixed', scope: 'Historical window starting 28 July 2025 at 5 pm. Ends at 4:59 pm on the cutoff day. Confirm the allocation round and any subsequent revision.',
    versions: [{ issued: '2025-07-05', cutoff: '2025-07-31', url: 'https://www.admission.uod.ac.in/2025/userfiles/downloads/2025/05072025_PressRelease.pdf' }],
  },
  refund: {
    title: 'Refund · UGC 2018 notification', office: 'Higher education institution receiving the written refund request',
    basis: 'days', min: 15, max: 15,
    scope: 'Clause 4.1.5 applies to eligible refunds. Confirm the policy for your admission session and whether the written request was received. The notice says days. Calendar days are an estimate.',
    versions: [{ issued: 'October 2018', url: 'https://www.ugc.gov.in/pdfnews/5437737_UGC-Notice-reg-Fees-refund-Eng.pdf' }],
  },
  verification: {
    title: 'Benefit verification · NMMSS 2026–27', office: 'Institute Nodal Officer · Level 1',
    basis: 'fixed', scope: 'National Means-cum-Merit Scholarship Scheme. Check the submitted application and verification stage. This milestone does not cover district verification or payment.',
    versions: scholarship,
  },
}
export const checked = '2026-12-23'
export function standard(service) {
  if (service.basis === 'fixed') return 'Published cutoff ' + service.versions.at(-1).cutoff
  return (service.min === service.max ? service.max : service.min + '–' + service.max) +
    (service.basis === 'working' ? ' working' : '') + (service.max === 1 ? ' day' : ' days') + ' from receipt'
}
const day = 86400000
export function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())
}
function parse(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value)
    throw Error('Enter valid dates.')
  return Date.parse(value)
}

export function compare(id, input, asOf = today()) {
  if (!Object.hasOwn(services, id)) throw Error('Choose a listed service.')
  const service = services[id]
  const start = parse(input.submitted)
  const end = parse(asOf)
  const receipt = input.received ? parse(input.received) : null
  if (start > end || (receipt !== null && (receipt < start || receipt > end)))
    throw Error('Check the order of submission, acknowledgement and today.')
  const elapsed = (end - start) / day
  const review = reason => ({ elapsed, message: reason, review: true })
  if (input.state !== 'complete') return review('Confirm missing documents, exceptions or pauses with the office. No days were automatically deducted.')
  const version = service.versions.filter(v => v.issued <= asOf).at(-1)
  if (service.basis === 'fixed') {
    if (!version || start > parse(version.cutoff)) return review('Confirm the applicable round and notice with the office.')
    return { elapsed, message: 'Cutoff ' + version.cutoff + (asOf > version.cutoff ? ' has passed. Ask whether verification was recorded.' : ' is today or later. Check the exact closing time.') }
  }
  if (receipt === null) return review('Confirm the receipt date before comparing processing time.')
  if (service.basis === 'working' && receipt < parse(service.versions[0].issued))
    return review('Receipt predates this order. Confirm which version applies.')
  if (id === 'refund' && input.received.slice(0, 7) <= '2018-10') return review('The indexed notice is dated October 2018. Confirm its applicability for this earlier or same-month receipt.')
  let count = (end - receipt) / day
  if (service.basis === 'working') {
    if (!input.confirmed) return review('Check the institute holiday calendar and confirm exclusions first.')
    const excluded = new Set((input.holidays || []).map(parse))
    count = 0
    for (let time = receipt + day; time <= end; time += day) {
      const weekday = new Date(time).getUTCDay()
      if (weekday && weekday !== 6 && !excluded.has(time)) count++
    }
  }
  return { elapsed, count, message: count > service.max
    ? 'Above the published duration estimate. Ask the office for an update.'
    : 'The estimated count has not exceeded the published duration.' }
}

// Editorial release only. Local student records never enter this collection.
export function publicCounts(reports) {
  const counts = new Map()
  const seen = new Set()
  for (const row of reports) {
    if (!row || Object.keys(row).sort().join() !== 'decision,id,privacyChecked,service' ||
        row.decision !== 'approved' || row.privacyChecked !== true || !Object.hasOwn(services, row.service) ||
        typeof row.service !== 'string' || typeof row.id !== 'string' || !/^[a-f0-9]{32}$/.test(row.id) ||
        seen.has(row.id)) continue
    seen.add(row.id)
    counts.set(row.service, (counts.get(row.service) || 0) + 1)
  }
  return Object.fromEntries([...counts].filter(([, n]) => n >= 5).map(([id, n]) => [id, Math.floor(n / 5) * 5]))
}
