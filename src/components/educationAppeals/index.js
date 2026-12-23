// Curated public metadata only. Never ingest case files or party details.
const ugc = 'University Grants Commission'
const refund = 'Fee refund'
const scholarship = 'Scholarship or financial aid'
const circular = 'Official circular'
const checked = '2026-12-23'

export const documents = [
  {
    id: 'ugc-2023', authority: ugc, type: 'Binding regulation', date: '2023-04-11',
    benefits: [scholarship, refund], issue: 'Delay or denial',
    title: 'Student grievance regulations, 2023',
    citation: 'Gazette CG-DL-E-11042023-245095 · preamble, regulations 3, 5 and 7',
    url: 'https://www.dgc.ac.in/userfiles/file/ugc-redressal-of-grievances-of-students-regulations-2023.pdf',
    scope: 'Covered Indian higher education institutions. Supersedes the UGC student grievance regulations of 2019.',
    lesson: 'For covered complaints, start with the chair of the Student Grievance Redressal Committee (SGRC). Regulation 5(ix) allows an appeal to the Ombudsperson within 15 days of receiving the decision. Check the other remedies required by regulation 7(i).',
  },
  {
    id: 'dtu-2026', authority: 'Delhi Technological University', type: 'Ombudsperson guidance',
    date: '2026-04-15', benefits: [scholarship, refund], issue: 'Committee decision',
    title: 'Student grievance procedure and escalation',
    citation: 'DTU student grievance policy notification · p. 3',
    url: 'https://iqac.dtu.ac.in/commitee/assets/Students_Grievance_Redressal_Policy_Notification15-04-26.pdf',
    scope: 'DTU only. Confirm that the disputed benefit is handled by the university.',
    lesson: 'Check the university complaint route first. Keep the committee decision and the date you received it. The Ombudsperson reviews appeals against committee decisions.',
  },
  {
    id: 'fees-2024', authority: ugc, type: circular, date: '2024-06-12',
    benefits: [refund], issue: 'Withdrawal or migration',
    title: 'Fee refund policy for 2024–25', citation: 'UGC circular · paragraph 3',
    url: 'https://www.ugc.gov.in/pdfnews/1654477_Fee-Refund-Policy-2024-25.pdf',
    scope: 'Historical session. See the 2025–26 clarification for the next session.',
    lesson: 'Match the admission schedule and withdrawal date to the applicable academic session. Keep the cancellation acknowledgement.',
  },
  {
    id: 'fees-2025', authority: ugc, type: circular, date: '2025-10-27',
    benefits: [refund], issue: 'Withdrawal or migration',
    title: 'Fee refund policy clarification for 2025–26', citation: 'UGC Fee Nivaran notice · p. 1',
    url: 'https://www.ugc.gov.in/pdfnews/1857727_Fee-Refund-Policy-2025-26.pdf',
    scope: 'Historical session. Continues the 2024–25 policy with a session-specific cutoff.',
    lesson: 'Read the earlier policy together with this notice. Check for a separate notice before using any date for a later session.',
  },
  {
    id: 'dhc-2024', authority: 'Delhi High Court', type: 'Individual decision', date: '2024-01-16',
    benefits: [refund], issue: 'Course recognition',
    title: 'Degree request and fee refund considered separately',
    citation: 'W.P.(C) 5514/2018 · paragraphs 25–28',
    url: 'https://delhihighcourt.nic.in/app/showFileJudgment/CHS16012024CW55142018_202923.pdf',
    scope: 'Case-specific relief. This order cannot predict another student’s refund or remedy.',
    lesson: 'The court declined the degree request and ordered a refund for these petitioners. Separate each remedy requested and identify the records supporting it.',
  },
].map(item => Object.freeze({ ...item, benefits: Object.freeze(item.benefits), checked }))

// Reviewers commit approvals through protected code review, never from the public page.
export const approvals = []
export const snapshot = row => JSON.stringify(Object.keys(row).sort().map(key => [key, row[key]]))

const privateText = /@|\b(?:\d[ -]?){10,12}\b|\b[A-Z]{5}\d{4}[A-Z]\b|\b(?:aadhaar|mobile|address|email|petitioner name)\s*[:=]/i
const hosts = {
  'ugc-2023': 'www.dgc.ac.in', 'dtu-2026': 'iqac.dtu.ac.in',
  'fees-2024': 'www.ugc.gov.in', 'fees-2025': 'www.ugc.gov.in', 'dhc-2024': 'delhihighcourt.nic.in',
}

export function safeRecord(row) {
  if (!row || !Object.hasOwn(hosts, row.id) || typeof row.url !== 'string' ||
      !row.url.startsWith('https://' + hosts[row.id] + '/') || !row.url.endsWith('.pdf') ||
      /[?#]/.test(row.url) || row.url.includes(String.fromCharCode(92)) || !Array.isArray(row.benefits)) return false
  return [row.authority, row.type, row.title, row.issue, row.scope, row.lesson, row.citation, ...row.benefits]
    .every(text => typeof text === 'string' && text.trim() && !privateText.test(text))
}

const validDate = date => /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) &&
  new Date(date).toISOString().slice(0, 10) === date

export function publish(row, reviews = approvals, today = new Date().toISOString().slice(0, 10)) {
  const original = documents.find(item => item.id === row?.id)
  if (!original || snapshot(row) !== snapshot(original) || !validDate(row.date) ||
      !validDate(row.checked) || row.date > row.checked || row.checked > today ||
      !safeRecord(row)) return null
  const review = reviews.filter(entry => entry.id === row.id).at(-1)
  const reviewed = review?.decision === 'approve' && review.snapshot === snapshot(row) &&
    review.author !== review.reviewer && [review.author, review.reviewer].every(id => /^editor-[a-z]+$/.test(id)) &&
    validDate(review.date) && review.date >= row.checked && review.date <= today
  if (review?.decision === 'withdraw') return null
  const { lesson, ...metadata } = row
  return { ...metadata, lesson: reviewed ? lesson : null, reviewedOn: reviewed ? review.date : null }
}

export function filterIndex(rows, filters) {
  return rows.filter(row => Object.entries(filters).every(([key, value]) =>
    !value || (key === 'benefits' ? row.benefits.includes(value) : row[key] === value)))
    .sort((a, b) => b.date.localeCompare(a.date))
}
