export const INTERNATIONAL_COURIER_LAST_VERIFIED = '2026-12-20';

export const DESTINATION_SOURCES = [
  { country: 'United States', jurisdiction: 'United States (federal)', authority: 'U.S. Department of State — authentication of documents', url: 'https://travel.state.gov/content/travel/en/records-and-authentications/authenticate-your-document.html', note: 'Starting point for U.S. federal authentication guidance. State-level and receiving-agency rules may differ.' },
  { country: 'United Kingdom', jurisdiction: 'United Kingdom', authority: 'UK Government — get a document legalised', url: 'https://www.gov.uk/get-document-legalised', note: 'Official legalisation guidance; check whether the receiving organisation requires legalisation.' },
  { country: 'Canada', jurisdiction: 'Canada (federal)', authority: 'Global Affairs Canada — authentication of documents', url: 'https://www.international.gc.ca/gac-amc/about-a_propos/services/authentication-authentification/index.aspx?lang=eng', note: 'Federal authentication information; provincial competent authorities may apply.' },
  { country: 'Australia', jurisdiction: 'Australia (federal)', authority: 'Department of Foreign Affairs and Trade — authentication and apostilles', url: 'https://www.smartraveller.gov.au/consular-services/notarial-services/documents-in-australia', note: 'Official consular/notarial information; confirm the receiving authority’s requirements.' },
  { country: 'India', jurisdiction: 'India (central)', authority: 'Ministry of External Affairs — apostille and attestation', url: 'https://www.mea.gov.in/apostille.htm', note: 'Official Indian guidance for documents processed in India; destination-country acceptance still applies.' },
];

export const SERVICE_TYPES = [
  { value: 'embassy', label: 'Embassy / consulate submission' },
  { value: 'university', label: 'University / education institution' },
  { value: 'government', label: 'Foreign government authority' },
  { value: 'legalisation', label: 'Apostille / authentication / legalisation' },
  { value: 'other', label: 'Other recognised institution' },
];

export const DOCUMENT_CHECKLIST = [
  { id: 'requirements', group: 'Before packing', label: 'Confirm the recipient’s current original-document and copy requirements', detail: 'Check the recipient’s official instructions, including translations, notarisation, apostille/legalisation, appointment and return-mail rules.' },
  { id: 'recipient', group: 'Before packing', label: 'Confirm the exact recipient name and delivery address from an official source', detail: 'Do not rely on an address in an unsolicited email or message. Check the institution’s own website.' },
  { id: 'copies', group: 'Before packing', label: 'Make a secure copy or scan of each document for your own records', detail: 'Keep copies separately. Do not upload identity documents to this checklist.' },
  { id: 'inventory', group: 'Inventory', label: 'Record each document title and number of pages', detail: 'Use a neutral title such as “degree certificate”; avoid entering document numbers or personal details.' },
  { id: 'condition', group: 'Inventory', label: 'Record the condition of each original before packing', detail: 'Note visible condition only; take a private photo if useful.' },
  { id: 'packing', group: 'Packing', label: 'Use a protective, tamper-evident inner envelope where appropriate', detail: 'Follow the receiving authority’s packaging instructions if it provides them.' },
  { id: 'address', group: 'Packing', label: 'Include the recipient’s reference sheet or cover letter if required', detail: 'Keep any sensitive reference number out of public notes and screenshots.' },
  { id: 'service', group: 'Courier booking', label: 'Choose a trackable service that accepts original documents', detail: 'Check the courier’s prohibited/restricted items, international service availability and liability terms.' },
  { id: 'return', group: 'Courier booking', label: 'Arrange a compliant return envelope or return courier if required', detail: 'Confirm prepaid-label, customs declaration and collection rules with the recipient.' },
  { id: 'receipt', group: 'Proof of dispatch', label: 'Save the booking confirmation and payment receipt', detail: 'Redact payment details before sharing evidence.' },
  { id: 'tracking', group: 'Proof of dispatch', label: 'Save the tracking reference and dated acceptance receipt', detail: 'Do not post the full tracking number publicly.' },
  { id: 'delivery', group: 'Proof of delivery', label: 'Save delivery confirmation and recipient/signature evidence if available', detail: 'A carrier status may not prove that the intended office accepted the documents.' },
  { id: 'followup', group: 'After delivery', label: 'Confirm receipt with the institution using its official contact channel', detail: 'Keep the response and any case/reference number in your private records.' },
];

export function isSafeOfficialSourceUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
}

export function getDestinationSource(country) {
  return DESTINATION_SOURCES.find((source) => source.country === country) || null;
}

export function getChecklistProgress(items, completedIds) {
  const completed = new Set(completedIds);
  const total = items.length;
  const done = items.filter((item) => completed.has(item.id)).length;
  return { total, done, remaining: total - done, percent: total ? Math.round((done / total) * 100) : 0 };
}

export function buildDocumentInventorySummary(rows) {
  return rows
    .map((row) => ({ title: String(row.title || '').trim().slice(0, 80), pages: Number(row.pages) }))
    .filter((row) => row.title && Number.isInteger(row.pages) && row.pages > 0 && row.pages <= 500);
}

export function getSourceFreshness(lastVerified, today = INTERNATIONAL_COURIER_LAST_VERIFIED) {
  const verified = Date.parse(`${lastVerified}T00:00:00Z`);
  const current = Date.parse(`${today}T00:00:00Z`);
  if (!Number.isFinite(verified) || !Number.isFinite(current) || verified > current) return 'check-date';
  return current - verified > 1000 * 60 * 60 * 24 * 180 ? 'recheck' : 'recently-reviewed';
}
