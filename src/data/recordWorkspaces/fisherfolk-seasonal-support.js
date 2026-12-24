import { noticeIndex, publicContacts } from '../../services/fisherfolkSeasonalSupport.js';

const checkedOn = '2026-07-30';
const options = (entries) => entries.map(([id, label]) => ({ id, label }));
const states = options([
  ['kerala', 'Kerala'], ['goa', 'Goa'], ['odisha', 'Odisha'], ['tamil-nadu', 'Tamil Nadu'],
  ['west-bengal', 'West Bengal'], ['puducherry', 'Puducherry'],
  ['other', 'Other coastal state or territory'], ['unsure', 'Not sure'],
]);
const needs = options([
  ['closure', 'Seasonal closure or livelihood relief'], ['accident', 'Marine accident'],
  ['vessel', 'Vessel or equipment loss'], ['injury', 'Injury support'],
  ['registration', 'Fisher or vessel registration / renewal'], ['unsure', 'Not sure'],
]);
const offices = {
  kerala: 'Kerala Fisheries Department', goa: 'Goa Directorate of Fisheries',
  odisha: 'Odisha Directorate of Fisheries', 'tamil-nadu': 'Tamil Nadu Fisheries Department',
  'west-bengal': 'West Bengal Fisheries Department', puducherry: 'Puducherry Department of Fisheries and Fishermen Welfare',
};

export function routeFisherfolk(a = {}) {
  const office = offices[a.state];
  const paths = {
    closure: 'Ask for the current state notification and any separate relief circular. A closure does not by itself establish relief eligibility.',
    accident: 'If anyone is in immediate danger at sea, contact maritime search and rescue through current official emergency channels. Then ask the fisheries office about the accident reporting route.',
    vessel: 'Ask the fisheries office which authority records vessel or equipment loss and what the current assistance notice requires.',
    injury: 'Seek urgent local medical assistance for an injury. Ask the fisheries office which incident and support channels apply.',
    registration: 'Ask the fisheries office whether the request concerns fisher registration, vessel registration or licensing, and which renewal process applies.',
  };
  const known = Boolean(office && paths[a.need]);
  return {
    title: known ? 'Office and preparation route' : 'Official confirmation needed',
    text: office ? 'Start with the named state fisheries department. District responsibility and scheme rules still need confirmation.' : 'Identify the coastal state or territory and ask its fisheries department for the relevant office.',
    reasons: [
      ...(office ? [office] : []),
      ...(paths[a.need] ? [paths[a.need]] : ['Choose the situation before preparing a route.']),
      'No relief, registration or compensation decision is made here.',
    ],
    sourceIds: office ? [{ kerala: 'keralaForms', goa: 'goaContact', odisha: 'odisha', 'tamil-nadu': 'tn', 'west-bengal': 'westBengal', puducherry: 'puducherry' }[a.state]] : ['national'],
    uncertain: !known,
  };
}

export function analyseFisherfolk(records, { val, today }) {
  if (!records.length) return [{ id: 'empty', level: 'gap', text: 'Add a dated case event to build your private chronology.' }];
  const events = records.filter((r) => r.type === 'event');
  const out = [];
  for (const r of events) {
    const date = val(r, 'date');
    if (!date) out.push({ id: r.id + '-date', level: 'gap', recordIds: [r.id], text: 'This event has no known date. Check your own record when available.' });
    else if (date > today) out.push({ id: r.id + '-future', level: 'check', recordIds: [r.id], text: 'This date is in the future. Confirm whether it is a planned event.' });
  }
  if (!out.length) out.push({ id: 'chronology', level: 'note', text: 'Your dated events can be printed in the chronology. Status is user-entered and does not confirm an official decision.' });
  return out;
}

export default {
  slug: 'fisherfolk-seasonal-support', issue: 3786,
  title: 'Fisherfolk seasonal closure and marine accident support',
  summary: 'Find state fisheries channels, review indexed closure notices and prepare a private support timeline.',
  jurisdiction: 'Coastal Indian states and territories. Indexed closure dates currently cover Kerala only.',
  reviewNote: 'This is a preparation guide. Official offices determine applicable rules and support. A fisheries specialist should review the indexed notices before reliance.',
  urgentNote: 'For immediate danger at sea, use current maritime rescue channels. Seek urgent local medical care for injury. This workspace cannot dispatch assistance.',
  intro: [
    'Choose your state and situation to identify a starting point. A closure notice, relief scheme and accident support process may have different rules.',
    'Keep documents with you. Do not enter names, bank details, identity numbers, vessel numbers or medical records here.',
  ],
  persistence: 'device',
  findingsNote: 'Dates and status below are your entries. They do not establish eligibility or an official decision.',
  exportNote: 'Check the current official notice and office before sharing. Private notes are excluded.',
  noticeCatalogue: { notices: noticeIndex, contacts: publicContacts },
  questionsTitle: 'Choose your state and situation',
  questions: [
    { id: 'state', text: 'Which coastal state or territory?', options: states },
    { id: 'need', text: 'What do you need help with?', options: needs },
  ],
  route: routeFisherfolk,
  sources: [
    { id: 'keralaOrders', label: 'Kerala Government document portal', url: 'https://document.kerala.gov.in/deptdocumentdetails/en/eHcyeDczNDR5WEtGRnlEbDg4NWlNQT09/VkwwalpHS3grSkhrSmRYNUdHRE9rZz09', checkedOn, covers: 'Fisheries and Ports index entries dated 6 June 2026 and 10 June 2025. The linked 2026 PDF was unavailable at review.' },
    { id: 'keralaForms', label: 'Kerala Fisheries Department forms', url: 'https://fisheries.kerala.gov.in/en/department-forms', checkedOn, covers: 'Department forms list includes fishing vessel registration and licensing and a marine savings-cum-relief form. Confirm current versions with the office.' },
    { id: 'goa', label: 'Goa Directorate of Fisheries', url: 'https://fisheries.goa.gov.in/', checkedOn, covers: 'Official directory for services, vessel registration and contact information.' },
    { id: 'odisha', label: 'Odisha Fisheries Directorate citizen charter', url: 'https://fisheries.odisha.gov.in/en/citizens-charter/', checkedOn, covers: 'Charter describes vessel registration and renewal and links to official forms and office information.' },
    { id: 'tn', label: 'Tamil Nadu Fisheries Department welfare schemes', url: 'https://www.fisheries.tn.gov.in/includes/assets/pdf/Start-A-Business/Welfare_Schemes.pdf', checkedOn, covers: 'Published scheme overview mentions fishing-ban assistance and assistant director offices. Publication date and current opening are unconfirmed.' },
    { id: 'coastGuard', label: 'Indian Coast Guard national maritime SAR manual (2020)', url: 'https://indiancoastguard.gov.in/WriteReadData/bookpdf/202306220511264938362NMSARMANUAL2020.pdf', checkedOn, covers: 'Chapter 2 lists the national maritime search and rescue number. Confirm current availability with the authority.' },
    { id: 'keralaSupport', label: 'Kerala Fisheries Department contacts', url: 'https://fisheries.kerala.gov.in/index.php/en/fishermen-development-ml', checkedOn, covers: 'Department page lists its call centre and master control room. Current availability is unconfirmed.' },
    { id: 'goaContact', label: 'Goa Fisheries Directorate contact page', url: 'https://fisheries.goa.gov.in/contact-us/', checkedOn, covers: 'Directorate page lists head office, control room and zonal offices. Confirm contact details before relying on them.' },
    { id: 'westBengal', label: 'West Bengal Fisheries Department', url: 'https://wbfisheries.wb.gov.in/official/', checkedOn, covers: 'Official department page lists fisher and vessel registration services.' },
    { id: 'puducherry', label: 'Puducherry fisheries department office directory', url: 'https://fisheries.py.gov.in/whos-who', checkedOn, covers: 'Department directory lists officials and office contacts. Confirm the relevant office before sharing records.' },
    { id: 'national', label: 'PMMSY operational guidelines, Department of Fisheries (2020)', url: 'https://www.dof.gov.in/sites/default/files/2021-12/PMMSY-Guidelines24-June2020.pdf', checkedOn, covers: 'Historical national programme guidelines describe livelihood and accident insurance components. Check current circulars with the responsible office.' },
  ],
  steps: [
    { title: 'Check the local closure notice', what: 'Ask for the applicable state notification, its effective dates, area, vessel and gear scope, and any revised order.', who: 'State fisheries office', sources: ['keralaOrders', 'goa', 'odisha'] },
    { title: 'Ask about livelihood relief separately', what: 'Request the current scheme circular, application period and document list. Do not assume a closure creates an entitlement.', who: 'State fisheries office', sources: ['tn', 'keralaForms', 'national'] },
    { title: 'Report an accident or loss safely', what: 'Use official maritime emergency arrangements for immediate danger. Ask the fisheries office where to record an incident, injury or vessel loss and whether another authority is involved.', who: 'Maritime rescue and relevant fisheries office', sources: ['coastGuard', 'goa'] },
    { title: 'Confirm registration or renewal', what: 'Ask which form, office and current evidence applies to the fisher or vessel. Registration and vessel licensing can be separate processes.', who: 'State fisheries office', sources: ['keralaForms', 'odisha', 'goa'] },
    { title: 'Find other state offices', what: 'Use the relevant department directory to confirm the district office and current registration or support process.', who: 'State fisheries department', sources: ['westBengal', 'puducherry'] },
    { title: 'Keep acknowledgements', what: 'Record dates and the status reported by the office. Keep original evidence privately and check the published route for raising a concern.', who: 'Responsible fisheries office', sources: ['odisha', 'keralaForms'] },
  ],
  checklists: [
    { id: 'relief', title: 'Closure and livelihood relief enquiry', note: 'Preparation prompts only. The current circular determines the evidence needed.', items: ['State notification and any amendment', 'Current relief circular and application window, if published', 'Registration or membership evidence if the circular requests it', 'Acknowledgement of any application'] },
    { id: 'accident', title: 'Accident, injury or vessel-loss enquiry', note: 'Immediate safety comes first. Ask the responsible authority which records it requires.', items: ['Incident date and broad location', 'Rescue or incident reference if available, kept privately', 'Vessel or loss evidence if requested', 'Acknowledgement and next contact from the office'] },
    { id: 'registration', title: 'Registration or renewal enquiry', items: ['Identify whether fisher registration, vessel registration or licensing is involved', 'Locate the current official form', 'Confirm the office and evidence list', 'Keep the acknowledgement and renewal response'] },
  ],
  glossary: [
    { term: 'Seasonal closure', meaning: 'A restriction for an area, activity and period stated in a notification.' },
    { term: 'Notification', meaning: 'An official notice or order. A later notice may change it.' },
    { term: 'Livelihood relief', meaning: 'Support under a particular scheme. The scheme and office determine eligibility.' },
    { term: 'Repatriation or rescue', meaning: 'Rescue concerns immediate safety; follow-up support is handled separately by the relevant authority.' },
  ],
  provenance: [{ id: 'office', label: 'Office or official notice' }, { id: 'own', label: 'Your own note' }],
  recordTypes: [{
    id: 'event', label: 'Case event', plural: 'Case events',
    description: 'Use broad categories and dates only. Keep identifying documents outside this workspace.',
    dates: [{ field: 'date', label: 'Event date' }],
    summary: (r) => 'Case event: ' + (r.values.category?.value || 'unspecified'),
    fields: [
      { id: 'category', label: 'Event category', kind: 'select', required: true, options: options([['closure', 'Closure notice'], ['relief', 'Relief enquiry'], ['accident', 'Accident or injury'], ['loss', 'Vessel loss'], ['registration', 'Registration or renewal'], ['followup', 'Office follow-up']]) },
      { id: 'date', label: 'Event date', kind: 'date', states: ['unknown'] },
      { id: 'status', label: 'Status reported', kind: 'select', required: true, options: options([['preparing', 'Preparing'], ['contacted', 'Office contacted'], ['received', 'Acknowledged'], ['review', 'Under review'], ['closed', 'Closed as reported'], ['unknown', 'Not known']]) },
      { id: 'note', label: 'Private note', kind: 'longtext', private: true, help: 'Do not include names, health details, identity numbers or bank details.' },
    ],
  }],
  analyse: analyseFisherfolk,
  example: {
    title: 'an invented relief enquiry', today: '2026-06-20',
    records: [{ type: 'event', provenance: 'own', values: { category: 'relief', date: '2026-06-18', status: 'contacted' } }],
  },
};
