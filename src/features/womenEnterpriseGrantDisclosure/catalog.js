// Curated source summaries. Publication of a page does not establish an open call.
export const CHECKED = '2026-07-29';
export const STALE_DAYS = 90;
export const authorities = {
  ksum: { state: 'Kerala', name: 'Kerala Startup Mission', host: 'startupmission.kerala.gov.in' },
  dic: { state: 'Kerala', name: 'Directorate of Industries and Commerce, Kerala', host: 'industry.kerala.gov.in' },
  ernakulam: { state: 'Kerala', district: 'Ernakulam', name: 'District Industries Centre, Ernakulam', host: 'industry.kerala.gov.in' },
  mh: { state: 'Maharashtra', name: 'Maharashtra State Innovation Society', host: 'msins.in' },
};
export const stages = {
  prepare: 'Prepare and check the official call',
  enquiry: 'Enquiry or application made externally',
  review: 'Review or selection update received',
  agreement: 'Agreement or release requirements checked',
  release: 'Disbursement update received',
  outcome: 'Progress or outcome reported',
  followup: 'Follow-up recorded',
};
export const nextStages = {
  prepare: ['enquiry'], enquiry: ['review', 'followup'], review: ['agreement', 'followup'],
  agreement: ['release', 'followup'], release: ['outcome', 'followup'],
  outcome: ['followup'], followup: ['review', 'agreement', 'release', 'outcome'],
};
export const docs = {
  call: 'Check the current official call and its scope',
  plan: 'Prepare a project and fund-use plan if requested',
  evidence: 'Check which evidence the authority requests',
  agreement: 'Check agreement and release conditions if selected',
  progress: 'Keep a private progress and utilisation checklist if requested',
};
// Requirements quoted in plain language from the linked source, not eligibility decisions.
export const requirements = {
  'kerala-ksum-productisation': ['A valid KSUM Unique ID is listed for application.', 'The page lists active company incorporation and product development stage.'],
};
const ksumUrl = 'https://startupmission.kerala.gov.in/schemes/productisation-grant-women-transgender';
const essUrl = 'https://industry.kerala.gov.in/index.php/schemes-mainmenu/entrepreneur-support-scheme-schemes';
// Editorial checks were recorded to day precision, normalized to UTC midnight.
const source = (title, url, published = null) => ({ title, url, published, effective: null, checked: CHECKED,
  verifiedAt: CHECKED + 'T00:00:00Z' });
const make = (id, issuer, title, kind, status, reference, facts, checklist, related = null) => ({
  id, issuer, title, kind, status, version: 1, history: [], source: reference, facts, checklist, related,
});
export const catalog = [
  make('kerala-ksum-productisation', 'ksum', 'Women / Transgender Productization Grant', 'Grant', 'published',
    source('KSUM Women / Transgender Productization Grant', ksumUrl), {
      selection: 'KSUM describes screening, a pitch and expert evaluation before recommendations go for approval.',
      disbursement: 'KSUM describes agreement execution and milestone-based release. Progress and utilisation documents are listed for the next tranche.',
      outcome: 'The page describes interim progress reporting. Individual results and payments are not shown here.',
    }, ['call', 'plan', 'evidence', 'agreement', 'progress']),
  make('kerala-ksum-order-2023', 'ksum', 'Innovation Grant · 2023 government guidelines', 'Government order', 'historical',
    source('G.O.(Rt) No. 106/2023/ITD · sections 2–5', 'https://startupmission.kerala.gov.in/storage/reports/cbc6e84d-e071-4ac5-a5a1-e19bb5e86dc9.pdf', '2023-05-19'), {
      selection: 'The 2023 order describes expert recommendations and approval by the KSUM CEO or Chairman.',
      disbursement: 'Section 5 describes milestone-based tranches. Check later orders and current calls before relying on this historical order.',
      outcome: 'The order describes reporting and utilisation review. No individual outcome is verified here.',
    }, ['call', 'plan', 'progress'], 'kerala-ksum-productisation'),
  make('kerala-ess', 'dic', 'Entrepreneur Support Scheme · women entrepreneurs', 'Subsidy', 'published',
    source('Kerala Directorate of Industries · ESS', essUrl), {
      selection: 'The Directorate describes assistance for manufacturing MSMEs and a role for district industries centres in guidance.',
      disbursement: 'Check the current scheme instructions with the district industries centre. A release schedule is not verified in this record.',
      outcome: 'Individual awards and outcomes are unavailable in this record.',
    }, ['call', 'evidence']),
  make('kerala-ernakulam-dic', 'ernakulam', 'Ernakulam District Industries Centre enquiry', 'Office', 'published',
    source('Directorate of Industries · Ernakulam contact directory', 'https://www.industry.kerala.gov.in/index.php/contact-us-ekm'), {
      selection: 'The district directory identifies a District Industries Centre. Ask which scheme office handles your enquiry.',
      disbursement: 'No individual disbursement status is published in this record.',
      outcome: 'Confirm any scheme outcome with the responsible authority.',
    }, ['call', 'evidence'], 'kerala-ess'),
  make('maharashtra-women-policy', 'mh', 'Punyashlok Ahilya Devi Holkar Women Startup Scheme', 'Policy', 'historical',
    source('Maharashtra Startup, Entrepreneurship & Innovation Policy 2025 · section 11', 'https://msins.in/assets/Maharashtra-Startup-Entrepreneurship-_-Innovation-Policy-2025-C5OBUYrd.pdf'), {
      selection: 'The 2025 policy describes support for promising women-led startups through a selection process.',
      disbursement: 'The policy summary does not establish a current disbursement schedule. Check the latest official call.',
      outcome: 'The policy includes a past scheme event. Current award and outcome details are unverified.',
    }, ['call', 'plan']),
];
