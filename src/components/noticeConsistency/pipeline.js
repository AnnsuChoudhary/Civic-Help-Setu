export const fields = ['Dates', 'Eligibility', 'Stipend', 'Documents', 'Contact']
const terms = [
  ['full-time', /full[ -]time|पूर्णकालिक/u], ['part-time', /part[ -]time|अंशकालिक/u],
  ['minimum', /at least|minimum|कम से कम|न्यूनतम/u], ['maximum', /at most|maximum|अधिकतम/u],
  ['postgraduate', /post[ -]?graduat|स्नातकोत्तर/u], ['monthly', /per month|monthly|प्रति माह|मासिक/u],
  ['annual', /annual|per year|वार्षिक/u], ['certificate', /certificate|प्रमाण पत्र/u],
  ['marksheet', /mark[ -]?sheet|अंकपत्र|अंकतालिका/u], ['mandatory', /required|mandatory|अनिवार्य|आवश्यक/u],
  ['optional', /optional|वैकल्पिक/u], ['employment', /employment|रोजगार/u],
  ['percent', /%|प्रतिशत/u], ['rupees', /₹|rs\.|inr|रुपये|रुपए/u],
]
const months = ['january|जनवरी','february|फरवरी','march|मार्च','april|अप्रैल','may|मई','june|जून',
  'july|जुलाई','august|अगस्त','september|सितंबर|सितम्बर','october|अक्टूबर','november|नवंबर|नवम्बर','december|दिसंबर|दिसम्बर']

function normalize(text) {
  return text.normalize('NFC').toLowerCase().replace(/[०-९]/gu, digit => String(digit.charCodeAt(0) - 2406))
    .replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/(\d),(?=\d)/g, '$1')
}

function dates(text) {
  let value = text
  months.forEach((month, i) => {
    value = value.replace(new RegExp('(\\d{1,2})\\s+(?:' + month + ')\\s+(\\d{4})', 'gu'), '$1/' + (i + 1) + '/$2')
  })
  return [...value.matchAll(/\b(\d{1,4})[-/.](\d{1,2})[-/.](\d{1,4})\b/g)].map(([, a, b, c]) => {
    const parts = a.length === 4 ? [a, b, c] : [c, b, a]
    const iso = parts.map(x => x.padStart(2, '0')).join('-')
    return parts[0].length === 4 && Number.isFinite(Date.parse(iso)) &&
      new Date(iso).toISOString().slice(0, 10) === iso ? iso : 'invalid'
  })
}

export function extract(text) {
  const output = Object.fromEntries(fields.map(field => [field, []]))
  for (const line of text.split(/\r?\n/)) {
    const value = normalize(line)
    if (dates(value).length || /deadline|अंतिम तिथि/.test(value)) output.Dates.push(line)
    if (/eligib|years? old|age\b|full[ -]time|part[ -]time|%|marks\b|पात्र|आयु|कालिक|अंक|प्रतिशत/.test(value)) output.Eligibility.push(line)
    if (/stipend|₹|inr|rs\.|रुपये|रुपए|वजीफा|मासिक/.test(value)) output.Stipend.push(line)
    if (/documents?|certificate|mark[ -]?sheet|दस्तावेज|प्रमाण पत्र|अंकपत्र|अंकतालिका/.test(value)) output.Documents.push(line)
    if (/https?:|@|phone|helpline|contact|संपर्क|हेल्पलाइन/.test(value)) output.Contact.push(line)
  }
  return output
}

function differences(field, a, b) {
  if (!a || !b) return ['Missing excerpt']
  const flags = []
  const left = normalize(a)
  const right = normalize(b)
  const different = fn => JSON.stringify(fn(left)) !== JSON.stringify(fn(right))
  if (field === 'Dates') {
    if (different(dates) || [left, right].some(x => !dates(x).length || dates(x).includes('invalid'))) flags.push('Date')
  } else if (different(x => (x.match(/\d+(?:\.\d+)?/g) || []).sort())) flags.push('Number')
  if (field === 'Stipend' && different(x => x.match(/(?:₹|rs[.]|inr)\s*(\d+(?:[.]\d+)?)/u)?.[1] ||
    x.match(/(\d+(?:[.]\d+)?)\s*(?:रुपये|रुपए)/u)?.[1])) flags.push('Amount')
  if (different(x => /\b(not|no|never|without|cannot)\b|नहीं|बिना|निषिद्ध/u.test(x))) flags.push('Negation')
  if (different(x => terms.filter(([, pattern]) => pattern.test(x)).map(([label]) => label))) flags.push('Terminology')
  if (field === 'Contact' && different(x => x.match(/https?:\/\/\S+|[\w.+-]+@[\w.-]+|[\d+][\d -]{5,}/g))) flags.push('Contact')
  return flags
}

export function compare(notice) {
  const en = extract(notice.en.text)
  const hi = extract(notice.hi.text)
  return fields.map(field => {
    const source = en[field].join(' · ')
    const translation = hi[field].join(' · ')
    return { field, source, translation, flags: differences(field, source, translation) }
  })
}

export function approved(notice, log) {
  if (![notice.en, notice.hi].every(item => /^https:\/\/(www\.)?pib\.gov\.in\/PressReleasePage\.aspx\?PRID=\d+(&lang=\d+&reg=\d+)?$/.test(item.url)) ||
      notice.en.url.split('PRID=')[1].split('&')[0] === notice.hi.url.split('PRID=')[1].split('&')[0]) return []
  const record = log.filter(item => item.id === notice.id).at(-1)
  if (!record || record.action !== 'approve' || record.snapshot !== JSON.stringify(notice) ||
      !record.reviewer || !record.author || record.reviewer === record.author ||
      !/^\d{4}-\d{2}-\d{2}$/.test(record.date) || !Number.isFinite(Date.parse(record.date)) ||
      new Date(record.date).toISOString().slice(0, 10) !== record.date || record.date < notice.checked ||
      record.date > new Date().toISOString().slice(0, 10) || record.humanVerified !== true) return []
  const rows = compare(notice)
  if (!rows.every(({ field, source, translation, flags }) => {
    const entry = record.fields?.[field]
    if (entry?.decision === 'withhold') return true
    return source && translation && entry?.decision === (flags.length ? 'corrected' : 'confirmed') &&
      typeof entry.summary === 'string' && entry.summary.trim() && (!flags.length || entry.reason?.trim())
  })) return []
  return rows.filter(row => record.fields[row.field].decision !== 'withhold')
    .map(row => ({ ...row, summary: record.fields[row.field].summary, date: record.date }))
}
