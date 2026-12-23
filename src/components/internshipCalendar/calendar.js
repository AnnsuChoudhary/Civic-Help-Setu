// Dates are civil days in India. Window endpoints are not personal joining dates.
export const notices = [
  {
    id: 'sure', fullTime: true, name: 'IIT Hyderabad · SURE internship', mode: 'window',
    url: 'https://iith.ac.in/news/2026/03/10/Summer-Undergraduate-Research-Exposure/',
    deadlines: ['2026-03-10', '2026-03-14'], start: '2026-05-15', end: '2026-07-14',
    detail: 'Tentative start and end. Full-time for one, one and a half or two months. No part-time or online option.',
    question: 'Which joining date and full-time block will my supervisor confirm?',
  },
  {
    id: 'srf', fullTime: true, name: 'IIT Delhi · Summer Research Fellowship', mode: 'window',
    url: 'https://srfp.iitd.ac.in/srf/',
    deadlines: ['2026-04-03'], cutoff: '17:00 (zone unspecified)', start: '2026-05-13', end: '2026-07-13',
    detail: 'Eight weeks of full-time research within the fellowship window. The home institution’s no-objection certificate specifies the dates.',
    question: 'Which eight weeks should my institution certify, and which time zone applies to the cutoff?',
  },
  {
    id: 'swms', name: 'ICTS · Summer School for Women in Mathematics and Statistics', mode: 'required',
    url: 'https://www.icts.res.in/program/swms2026',
    deadlines: ['2026-04-07'], start: '2026-06-08', end: '2026-06-19',
    joining: '2026-06-07', joiningUrl: 'https://www.icts.res.in/event/page/34540',
    detail: 'All selected students must attend both weeks. Round-one instructions specify reporting by the previous afternoon.',
    question: 'Does the round-one reporting instruction apply to my selection round?',
  },
  {
    id: 'astro', name: 'ICTS · AI in Astrophysics and Cosmology', mode: 'window',
    url: 'https://www.icts.res.in/program/AIAstro2027',
    deadlines: ['2027-01-15'], start: '2027-03-29', end: '2027-04-09',
    detail: 'Published programme period. Confirm compulsory sessions.',
    question: 'Which sessions require my attendance and when should I arrive?',
  },
  {
    id: 'geometry', name: 'ICTS · Geometry in Groups II', mode: 'window',
    url: 'https://icts.res.in/program/GiG2027',
    deadlines: ['2027-01-15'], start: '2027-06-28', end: '2027-07-09',
    detail: 'Two weeks with different target audiences. Confirm which weeks apply.',
    question: 'Should I attend one week or both, and what is my reporting date?',
  },
  {
    id: 'winter', name: 'IIT Jammu · Online winter school', mode: 'disputed',
    url: 'https://winterschool.iitjammu.ac.in/school-programs/',
    deadlines: ['2027-01-05'], start: '2027-01-10', end: '2027-01-16',
    detail: 'Seven days online. The heading says 2027 but the duration FAQ says 2026. Dates excluded from comparison and export.',
    question: 'Can you confirm the year, registration cutoff and compulsory session times in writing?',
  },
]

export function day(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) throw Error('Invalid date')
  const date = new Date(value + 'T00:00:00Z')
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== value) throw Error('Invalid date')
  return +date
}

export function indiaToday(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(now)
}

export function overlap(a, b) {
  if (day(a.start) > day(a.end) || day(b.start) > day(b.end)) throw Error('Reversed dates')
  const start = a.start > b.start ? a.start : b.start
  const end = a.end < b.end ? a.end : b.end
  return start <= end ? { start, end } : null
}

export function schedule(item, block) {
  if (!item.fullTime || (!block?.start && !block?.end)) return item
  if (!block.start || !block.end || block.start < item.start || block.end > item.end ||
      day(block.start) > day(block.end)) return null
  if (item.id === 'srf' && day(block.end) - day(block.start) !== 55 * 86400000) return null
  return { ...item, start: block.start, end: block.end, mode: 'required', personal: true, name: item.name + ' (your dates)' }
}

export function compare(items) {
  const pairs = []
  const known = items.filter(item => item.mode !== 'disputed')
  known.forEach((a, i) => {
    for (const b of known.slice(i + 1)) {
      const range = overlap(a, b)
      if (!range) continue
      const kind = [a, b].some(x => x.mode === 'preference') ? 'Preference overlap'
        : [a, b].some(x => x.mode === 'window') ? 'Possible conflict · confirm exact dates'
        : 'Incompatible full-time or mandatory commitments'
      pairs.push({ a, b, kind, ...range })
    }
  })
  return pairs
}

const compact = value => value.replaceAll('-', '')
function fold(line) {
  const lines = ['']
  let size = 0
  for (const char of line) {
    const bytes = new TextEncoder().encode(char).length
    if (size + bytes > 75) { lines.push(' '); size = 1 }
    lines[lines.length - 1] += char
    size += bytes
  }
  return lines.join('\r\n')
}

export function calendar(items, now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Civic Help Setu//Student planner//EN']
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '')
  for (const item of items) {
    if (!notices.includes(item) || item.mode === 'disputed') continue
    function event(type, title, start, end = start, url = item.url) {
      const after = new Date(day(end) + 86400000).toISOString().slice(0, 10)
      lines.push('BEGIN:VEVENT', 'UID:' + item.id + '-' + type + '@civic-help-setu.invalid',
        'DTSTAMP:' + stamp, 'SEQUENCE:' + (item.deadlines.length - 1),
        'DTSTART;VALUE=DATE:' + compact(start), 'DTEND;VALUE=DATE:' + compact(after),
        'SUMMARY:' + title + ' - ' + item.name, 'URL:' + url,
        'TRANSP:TRANSPARENT', 'END:VEVENT')
    }
    event('deadline', 'Deadline ' + (item.cutoff || '(check time)'), item.deadlines.at(-1))
    event('period', item.mode === 'window' ? 'Possible window' : 'Required attendance', item.start, item.end)
    if (item.joining) event('joining', 'Round 1 reporting by afternoon', item.joining, item.joining, item.joiningUrl)
  }
  if (!lines.includes('BEGIN:VEVENT')) return null
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n')
}
