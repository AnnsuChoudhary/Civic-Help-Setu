// Each version owns its source, exception, evidence and branch predicates.
// Dates delimit the historical simulation window, not eligibility today.
const delhi = {
  id: 'delhi', title: 'IIT Delhi · Summer Research Fellowship 2026', version: 1,
  source: 'https://srfp.iitd.ac.in/srf/', checked: '2026-12-23',
  section: 'Eligibility · Undergraduate and Postgraduate Students, How to Apply, Important Dates',
  from: '2026-03-16', through: '2026-04-03', cutoff: '17:00 (zone not specified)',
  exceptions: [{ field: 'homeInstitute', equals: true, reason: 'IIT Delhi students excluded' }],
  evidence: ['photograph', 'gradeCard', 'rankCertificate', 'noc'],
  branches: [
    { tracks: ['Engineering UG'], required: ['years', 'rank'], clauses: [['years', 'min', 2], ['rank', 'max', 10]] },
    { tracks: ['MTech', 'ME'], required: ['semesters', 'rank', 'marks'], clauses: [['semesters', 'min', 1], ['rank', 'max', 10], ['marks', 'either', [70, 7]]] },
  ],
  draft: 'Check the undergraduate or postgraduate criteria separately. Verify rank and study duration and prepare the documents listed by IIT Delhi.',
}

const sure = {
  id: 'sure', title: 'IIT Hyderabad · SURE 2026', version: 1,
  source: 'https://iith.ac.in/news/2026/03/10/Summer-Undergraduate-Research-Exposure/',
  checked: '2026-12-23', section: 'Sections 5–6 and extended application timeline',
  from: '2026-03-10', through: '2026-03-14',
  exceptions: [{ field: 'homeInstitute', equals: true, reason: 'IIT Hyderabad students excluded' }],
  evidence: ['headCertification'],
  branches: [
    { tracks: ['MA', 'MSc Maths', 'MSc Physics', 'MSc Chemistry', 'MSc Biology'], year: [1] },
    { tracks: ['BTech', 'BDes'], year: [2, 3] },
    { tracks: ['Integrated BTech-MTech'], year: [3, 4] },
  ].map(({ tracks, year }) => ({ tracks, required: ['year', 'topPercent', 'regularThroughout', 'fullTimeOnSiteMonth'], clauses: [
    ['year', 'in', year], ['topPercent', 'max', 20], ['regularThroughout', 'is', true],
    ['fullTimeOnSiteMonth', 'is', true],
  ] })),
  draft: 'Confirm the programme year, the certified top-20% standing across previous years and full-time availability with the institute.',
}
export const rules = [delhi, sure]

const ug = { track: 'Engineering UG', homeInstitute: false, years: 2, rank: 10,
  evidence: ['photograph', 'gradeCard', 'rankCertificate', 'noc'] }
const pg = { ...ug, track: 'MTech', semesters: 1, percentage: 70 }
const btech = { track: 'BTech', year: 2, homeInstitute: false, topPercent: 20,
  regularThroughout: true, fullTimeOnSiteMonth: true, evidence: ['headCertification'] }

function fixture(programme, label, profile, expected, date = '2026-03-17') {
  return { programme, label, profile, expected, date }
}
export const cases = [
  fixture('delhi', 'Rank ten, two completed years', ug, 'matches'),
  fixture('delhi', 'Rank eleven', { ...ug, rank: 11 }, 'outside'),
  fixture('delhi', 'Home institute exclusion', { ...ug, homeInstitute: true }, 'outside'),
  fixture('delhi', 'Missing evidence', { ...ug, evidence: [] }, 'needs-review'),
  fixture('delhi', 'PG percentage boundary', pg, 'matches'),
  fixture('delhi', 'PG below boundary', { ...pg, percentage: 69.99 }, 'outside'),
  fixture('delhi', 'PG ten-point CGPA boundary', { ...pg, percentage: null, cgpa: 7 }, 'matches'),
  fixture('delhi', 'Conflicting grade records', { ...pg, cgpa: 6 }, 'needs-review'),
  fixture('delhi', 'Unknown exception', { ...ug, exception: true }, 'needs-review'),
  fixture('delhi', 'Closing day without time', ug, 'needs-review', '2026-04-03'),
  ...[
    ['Top 20 percent', btech, 'matches'],
    ['Outside top 20 percent', { ...btech, topPercent: 20.1 }, 'outside'],
    ['Fourth year BTech', { ...btech, year: 4 }, 'outside'],
    ['Fourth year integrated', { ...btech, track: 'Integrated BTech-MTech', year: 4 }, 'matches'],
    ['MA first year', { ...btech, track: 'MA', year: 1 }, 'matches'],
    ['No matching course branch', { ...btech, track: 'Unknown' }, 'needs-review'],
    ['Unconfirmed availability', { ...btech, fullTimeOnSiteMonth: null }, 'needs-review'],
  ].map(args => fixture('sure', ...args, '2026-03-12')),
]
