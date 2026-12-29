export const CHECKED = '2026-07-29';
export const authorities = {
  morth: ['India', 'Ministry of Road Transport and Highways', 'egazette.gov.in'],
  busStops: ['India', 'Ministry of Road Transport and Highways', 'morth.gov.in'],
  dtc: ['Delhi', 'Delhi Transport Corporation', 'dtc.delhi.gov.in'],
};
export const operators = { dtc: { label: 'Delhi Transport Corporation', state: 'Delhi' } };
export const equipment = {
  ramp: 'Boarding ramp or lift', space: 'Wheelchair space or restraint',
  audio: 'Audio announcements', visual: 'Visual information', assistance: 'Passenger assistance',
};
export const outcomes = { available: 'Available or assistance provided', unavailable: 'Unavailable or assistance not provided',
  unknown: 'Unable to confirm' };
export const sourceReasons = { broken: 'Broken link', changed: 'Source changed', conflict: 'Conflicting information', appeal: 'Reconsider review' };
const version = (title, url, published, text, section, status) => ({ version: 1, previous: null,
  title, url, published, checked: CHECKED, verifiedAt: CHECKED + 'T00:00:00Z', text, section, status });
export const catalog = [
  { id: 'bus-stop-guidance', issuer: 'busStops', kind: 'Terminal guidance',
    versions: [version('Accessibility Guidelines for Bus Terminals and Bus Stops',
      'https://morth.gov.in/backend/old_files/circulars_document/N_3012405_1637043131682.pdf', null,
      'The guidelines discuss help desks and boarding assistance at terminals. They do not report whether a particular lift or ramp is working today.',
      'Section 1 · terminal facilities', 'guidance')] },
  { id: 'bus-stop-notification', issuer: 'morth', kind: 'Notification',
    versions: [version('Bus terminal and stop accessibility notification',
      'https://egazette.gov.in/WriteReadData/2025/262874.pdf', '2025-04-30',
      'The ministry notified the bus terminal and stop guidelines. Check the notification and operator information for applicability.',
      'Notification dated 30 April 2025', 'guidance')] },
  { id: 'dtc-complaint', issuer: 'dtc', kind: 'Complaint route',
    versions: [version('DTC citizen charter',
      'https://dtc.delhi.gov.in/dtc/citizen-charter', null,
      'DTC lists a complaint or suggestion book and a central complaint cell. Check the current charter for contact options. Other operators may use different channels.',
      'Customer information · grievance mechanism', 'guidance')] },
  { id: 'dtc-contact', issuer: 'dtc', kind: 'Complaint route',
    versions: [version('DTC complaint and control room directory',
      'https://dtc.delhi.gov.in/dtc/complaintlost-property-section', null,
      'DTC lists its central complaint cell for bus operation complaints. Confirm the current contact details on the official page.',
      'Control room and complaint cell', 'guidance')] },
];
