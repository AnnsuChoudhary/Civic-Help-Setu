export const fields = {
  access: ['Accessible facilities', 'Is there a step-free route to my assigned workspace and an accessible toilet nearby?'],
  housing: ['Accommodation', 'Can you confirm an accessible room, the cost and the booking process in writing?'],
  grievance: ['Grievance contact', 'Which confidential complaint channel accepts interns, and who handles escalation?'],
  safety: ['Safety policy', 'What induction, emergency procedures and after-hours support apply to my placement?'],
}

const checked = '2026-12-23'
export const hosts = {
  iith: {
    name: 'IIT Hyderabad · SURE 2026', domain: 'iith.ac.in',
    url: 'https://iith.ac.in/news/2026/03/10/Summer-Undergraduate-Research-Exposure/',
  },
  iist: {
    name: 'IIST · Summer internships', domain: 'iist.ac.in',
    url: 'https://www.iist.ac.in/summer-internship',
  },
}

function source(host, field, quote, url, scope = 'Host institution') {
  return { host, field, quote, url: url || hosts[host].url, scope: url ? scope : 'Programme', checked }
}

export const initial = [
  source('iith', 'access', 'Barrier-free spaces with ramps, elevators, wide aisles and accessible furniture.', 'https://library.iith.ac.in/isc/', 'Library · Inclusive Study Centre'),
  source('iith', 'housing', 'Hostel accommodation provided in IITH student hostels.'),
  source('iith', 'grievance', 'Internal Complaints Committee (ICC)', 'https://icc.iith.ac.in/', 'Host · sexual harassment complaints'),
  source('iith', 'safety', 'The ICC functions as an impartial and confidential redressal body', 'https://icc.iith.ac.in/', 'Host · sexual harassment policy'),
  source('iist', 'housing', 'The hostel accommodation will be provided based on the availability of rooms at the time of the internship.'),
  source('iist', 'grievance', 'E-mail:ombudsman[at]iist.ac.in', 'https://iist.ac.in/ombudsperson', 'Host · student grievance escalation'),
  source('iist', 'safety', 'photo ID verification and security check', undefined),
]

export function disclosure(host, field, changes = []) {
  const match = row => row.host === host && row.field === field
  const history = [...initial.filter(match), ...changes.filter(match)]
  let evidence = initial.filter(match)
  for (const change of changes.filter(match)) {
    evidence = change.action === 'conflict' ? [...evidence, change] : [change]
  }
  return { history, evidence, checked: evidence.at(-1)?.checked || checked,
    status: evidence.length > 1 ? 'Sources disagree' : evidence.length ? 'Published' : 'Undisclosed' }
}
