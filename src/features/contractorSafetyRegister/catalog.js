export const authorities = {
  cpwd: {
    name: 'Central Public Works Department',
    scope: 'India',
    hosts: ['cpwd.gov.in', 'www.cpwd.gov.in'],
  },
  delhiPwd: {
    name: 'Public Works Department, Government of NCT of Delhi',
    scope: 'Delhi',
    hosts: ['pwd.delhi.gov.in'],
  },
  labour: {
    name: 'Ministry of Labour and Employment, Central Government',
    scope: 'India',
    hosts: ['labour.gov.in', 'www.labour.gov.in'],
  },
};

// Reference material only. These pages do not establish any project violation.
export const references = [
  {
    id: 'cpwd-safety-code-2019', authority: 'cpwd', title: 'CPWD EPC contract safety code',
    url: 'https://cpwd.gov.in/Publication/GCC_EPC_Contracts_2019.pdf',
    published: null, checked: '2026-07-29',
    note: 'Historical contract reference. Check the actual contract and amendments for the work.',
  },
  {
    id: 'cpwd-works-sop-2022', authority: 'cpwd', title: 'CPWD Works Manual procedures',
    url: 'https://www.cpwd.gov.in/Publication/SOP_for_CPWD_Works_Manual_2022_13122022.pdf',
    published: null, checked: '2026-07-29',
    note: 'The 2022 procedures discuss inspection observations and corrective steps. Confirm the applicable version.',
  },
  {
    id: 'delhi-pwd-directory', authority: 'delhiPwd', title: 'Delhi PWD public website',
    url: 'https://pwd.delhi.gov.in/',
    published: null, checked: '2026-07-29',
    note: 'Confirm that Delhi PWD is the executing department using the project notice.',
  },
  {
    id: 'central-osh-rules-2026', authority: 'labour', title: 'Occupational Safety, Health and Working Conditions (Central) Rules, 2026',
    url: 'https://www.labour.gov.in/static/uploads/2026/05/ee246f790cad0b8e99c3828f34fa09a6.pdf',
    published: null, checked: '2026-07-29',
    note: 'Rule 7 addresses notices of accidents and dangerous occurrences. Confirm the appropriate government and applicable rules for the establishment.',
  },
];

export const channels = [
  {
    id: 'delhi-pwd-directory', title: 'Delhi PWD website',
    scope: 'Delhi PWD works only', url: 'https://pwd.delhi.gov.in/', checked: '2026-07-29',
    note: 'Check the work order for the executing department, then look for its current contact or feedback channel.',
  },
  {
    id: 'cpgrams', title: 'CPGRAMS public grievance portal',
    scope: 'Public service delivery, subject to exclusions', url: 'https://pgportal.gov.in/', checked: '2026-07-29',
    note: 'Check the department and exclusions. Use the relevant official incident channel when required.',
  },
];
