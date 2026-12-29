// Editorial source snapshots. No resident or facility-location records.
export const CHECKED = '2026-07-29';
export const authorities = {
  housing: ['India', 'Ministry of Housing and Urban Affairs', 'nulm.gov.in'],
  housingUpdate: ['India', 'Ministry of Housing and Urban Affairs', 'www.pib.gov.in'],
  delhi: ['Delhi', 'Delhi Urban Shelter Improvement Board / State Urban Livelihoods Mission', 'sulm.delhi.gov.in'],
  women: ['India', 'Ministry of Women and Child Development', 'wcd.gov.in'],
  mission: ['India', 'Ministry of Women and Child Development', 'spniwcd.wcd.gov.in'],
};
export const categories = {
  identity: 'Identity evidence unavailable',
  address: 'Address evidence unavailable',
  referral: 'Referral or acknowledgement unavailable',
  other: 'Other requested document unavailable',
};
export const recordStates = ['guidance', 'historical', 'superseded', 'withdrawn', 'conflicting', 'incomplete'];
const snapshot = (title, url, published, text, section, status = 'guidance') => ({
  version: 1, previous: null, title, url, published, checked: CHECKED,
  verifiedAt: CHECKED + 'T00:00:00Z', text, section, status,
});
export const catalog = [
  {
    id: 'suh-admission', programme: 'Shelter for Urban Homeless', issuer: 'housing', kind: 'Admission',
    versions: [snapshot('DAY-NULM shelter operational guidelines',
      'https://nulm.gov.in/PDF/NULM_Mission/NULM-SUH-Guidelines.pdf', null,
      'Section 15 describes admission and counselling. The guidelines do not establish a universal list of documents to bring. Ask the local shelter about current arrangements.',
      'Section 15', 'historical')],
  },
  {
    id: 'suh-mission-update', programme: 'Shelter for Urban Homeless', issuer: 'housingUpdate', kind: 'Update',
    versions: [snapshot('Establishment of Night Shelters',
      'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2246969&lang=1&reg=1', '2026-03-30',
      'The ministry says DAY-NULM ended on 30 September 2024 and describes the shelter management committee as the shelter-level grievance body. Confirm the current local route.',
      'Ministry reply · paragraphs 2–3', 'historical')],
  },
  {
    id: 'delhi-suh-route', programme: 'Delhi urban homeless shelters', issuer: 'delhi', kind: 'Referral',
    versions: [snapshot('Delhi Shelter for Urban Homeless',
      'https://sulm.delhi.gov.in/sulm/shelter-urban-homeless-suh', null,
      'The Delhi mission page identifies DUSIB as the implementing body. Ask it or the shelter about current admission and missing-document arrangements. No document waiver is confirmed here.',
      'Implementation and contact section')],
  },
  {
    id: 'shakti-referral', programme: 'Shakti Sadan', issuer: 'women', kind: 'Referral',
    versions: [snapshot('Shakti Sadan · ministry FAQ',
      'https://wcd.gov.in/offerings/shakti-sadan', null,
      'The ministry describes referrals from One Stop Centres and police stations for women in difficult circumstances. Ask the referring service about the current document and admission process.',
      'FAQ · How are residents admitted?')],
  },
  {
    id: 'shakti-guidelines', programme: 'Shakti Sadan', issuer: 'mission', kind: 'Guidelines',
    versions: [snapshot('Mission Shakti scheme implementation guidelines',
      'https://spniwcd.wcd.gov.in/uploads/pdf/Mission_Shakti_Guidelines.pdf', '2022-07-14',
      'The guidelines describe Shakti Sadan within Mission Shakti. Confirm current local referral and documentation arrangements with the responsible service.',
      'Shakti Sadan chapter', 'historical')],
  },
];
