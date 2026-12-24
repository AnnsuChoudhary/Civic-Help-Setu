export const checked = '2026-12-24';
export const needs = {
  aid: 'Legal aid or advice',
  mediation: 'Mediation information',
  counselling: 'Counselling support',
  information: 'General legal information',
};

export const sources = {
  faq: 'https://nalsa.gov.in/faqs/',
  nalsa: 'https://nalsa.gov.in/legal-aid/',
  delhi: 'https://dslsa.org/directory/',
  clinics: 'https://dslsa.org/legal-aid-wing/legal-service-clinics-section/',
  mediation: 'https://dslsa.org/mandatory-pre-institution-mediation-case-commercial-matters/',
  counselling: 'https://dslsa.org/counsellors-of-dslsa/',
  maharashtra: 'https://maharashtra.nalsa.gov.in/contact-us/',
  hp: 'https://himachalpradesh.nalsa.gov.in/legal-aid/',
  emergency: 'https://www.mha.gov.in/scheme/dial-112-emergency-response-support-system-erss',
};

export const providers = [
  { id: 'nalsa', name: 'NALSA', region: 'India', needs: ['aid', 'information'],
    source: sources.faq, contact: '15100', detail: 'National helpline and guidance on approaching the appropriate legal services institution.' },
  { id: 'delhi', name: 'Delhi State Legal Services Authority', region: 'Delhi', needs: ['aid', 'information'],
    source: 'https://dslsa.org/', contact: '1516', detail: 'Use the directory to identify the relevant district authority.' },
  { id: 'clinic', name: 'DSLSA legal services clinics', region: 'Delhi', needs: ['aid'],
    source: sources.clinics, detail: 'Check the clinic listing and confirm location and intake arrangements.' },
  { id: 'mediation', name: 'DSLSA pre-institution mediation', region: 'Delhi', needs: ['mediation'],
    source: sources.mediation, detail: 'Information for commercial pre-institution mediation. Ask the authority whether this process applies.' },
  { id: 'counselling', name: 'DSLSA counsellor directory', region: 'Delhi', needs: ['counselling'],
    source: sources.counselling, detail: 'Counselling contacts for support. Confirm scope and availability with DSLSA.' },
  { id: 'maharashtra', name: 'Maharashtra State Legal Services Authority', region: 'Maharashtra', needs: ['aid', 'information'],
    source: sources.maharashtra, detail: 'State authority contact page. Ask for the district office responsible for your matter.' },
  { id: 'hp', name: 'Himachal Pradesh State Legal Services Authority', region: 'Himachal Pradesh', needs: ['aid', 'information'],
    source: sources.hp, detail: 'Guidance on legal aid, front offices and legal aid clinics.' },
];

export const regions = ['Delhi', 'Maharashtra', 'Himachal Pradesh', 'Other or unsure'];
export const steps = [
  'Identify the responsible authority and check its current intake channel',
  'Prepare a short list of questions and relevant dates',
  'Ask which documents are needed and how to provide them securely',
  'Confirm whether an appointment was offered, its time and location',
];

export function findProviders(region, need) {
  return providers.filter(provider =>
    (provider.region === 'India' || provider.region === region) &&
    (!need || provider.needs.includes(need)));
}

export function reportText(provider) {
  return 'Please verify the current contact details for ' + provider.name +
    '. Source: ' + provider.source + '. Please confirm the appropriate public contact page.';
}

export function sourceStale(date, today = new Date().toISOString().slice(0, 10)) {
  const days = (Date.parse(today) - Date.parse(date)) / 86400000;
  return !(days >= 0 && days <= 90);
}
