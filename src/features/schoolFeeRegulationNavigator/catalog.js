export const JURISDICTIONS = { 'IN-UP': 'Uttar Pradesh', 'IN-MH': 'Maharashtra', 'IN-TN': 'Tamil Nadu' };
export const HEADS = {
  tuition: 'Tuition', admission: 'Admission', transport: 'Transport', activities: 'Activities',
  books: 'Books or uniforms', deposit: ' Refundable deposit', other: 'Other charge',
};
export const SCHOOL_TYPES = { unaided: 'Private unaided', aided: 'Government-aided', government: 'Government', unknown: 'Not known' };
export const REASONS = { outdated: 'Outdated source', missing: 'Missing source', conflict: 'Conflicting information', correction: 'Other correction' };
export const SOURCES = [
  { id: 'up-fee-act', jurisdiction: 'IN-UP', version: 1, schemaVersion: 1, level: 'state', district: '', effectiveFrom: '', effectiveTo: '',
    title: 'Uttar Pradesh Self-Financed Independent Schools (Fee Regulation) Act, 2018',
    authority: 'Government of Uttar Pradesh / India Code', publishedOn: '2018-09-12', verifiedOn: '2026-08-09',
    url: 'https://upload.indiacode.nic.in/showfile?actid=AC_UP_88_500_000010_000010_1651489796231&filename=english_40_of_2018.pdf&type=actfile',
    channel: 'https://madhyamikshiksha.upsdc.gov.in/', authorityRoute: 'District Fee Regulatory Committee',
    scope: 'Self-financed independent schools subject to section 1. Check the statutory threshold and exclusions.',
    note: 'The India Code copy identifies a 2020 amendment. Section 8 describes the district committee. Confirm current amendments and local procedure.',
    status: 'reference', refreshDays: 180, kind: 'statute' },
  { id: 'mh-fee-act', jurisdiction: 'IN-MH', version: 1, schemaVersion: 1, level: 'state', district: '', effectiveFrom: '', effectiveTo: '',
    title: 'Maharashtra Educational Institutions (Regulation of Fee) Act, 2011',
    authority: 'Government of Maharashtra / India Code', publishedOn: '2014-03-21', verifiedOn: '2026-08-09',
    url: 'https://www.indiacode.nic.in/bitstream/123456789/15812/3/the_maharashtra_educational_.pdf',
    channel: 'https://education.maharashtra.gov.in/', authorityRoute: 'Divisional Fee Regulatory Committee',
    scope: 'Check the school category and sections 5–7 before using the private unaided school route.',
    note: 'Sections 7 and 11 establish divisional and revision committees. This edition may omit later amendments.',
    status: 'reference', refreshDays: 180, kind: 'statute' },
  { id: 'tn-fee-amendment-2026', jurisdiction: 'IN-TN', version: 1, schemaVersion: 1, level: 'state', district: '', effectiveFrom: '', effectiveTo: '',
    title: 'Tamil Nadu Schools (Regulation of Collection of Fee) Amendment Act, 2026',
    authority: 'Tamil Nadu Government Gazette', publishedOn: '2026-06-05', verifiedOn: '2026-08-09',
    url: 'https://stationeryprinting.tn.gov.in/extraordinary/2026/274_Ex_IV_2_2026.pdf',
    channel: 'https://www.tn.gov.in/', authorityRoute: 'Private Schools Fee Determination Committee',
    scope: 'Private school fee determination. Check the principal Act and applicable notifications.',
    note: 'Act 8 of 2026 requires a commencement notification. Commencement has not been verified here.',
    status: 'uncertain', refreshDays: 90, kind: 'statute' },
];
export const CHECKLIST = {
  notice: 'Keep the dated school fee notice and any amendments',
  receipt: 'Keep the itemized receipt or payment acknowledgement',
  order: 'Locate the applicable fee determination order and academic period',
  clarification: 'Keep any written clarification and response',
  scope: 'Check school category and jurisdiction',
};
export const NOTICE_TYPES = { schedule: 'Fee schedule', circular: 'School circular', demand: 'Payment demand', unknown: 'Not known' };
export const NATIONAL_REFERENCE = {
  title: 'Right of Children to Free and Compulsory Education Act, 2009, section 13',
  authority: 'Government of India', publishedOn: '2009-08-27', verifiedOn: '2026-08-09',
  url: 'https://www.education.gov.in/sites/upload_files/mhrd/files/document-reports/RTEAct.pdf',
  note: 'Section 13 addresses capitation fees during admission. Check the Act’s scope and current amendments with the competent authority.',
};
