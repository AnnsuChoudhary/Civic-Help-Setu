export default [
  {
    path: 'iti-trade-affiliation-verification',
    title: 'District ITI Trade Affiliation, Workshop Equipment and Apprenticeship Seat Verification',
    summary:
      'Public comparison view of ITI trade availability, NCVT/SCVT affiliation disclosures, workshop equipment readiness, and published apprenticeship opportunities with verification dates, official government links, and a privacy-safe outdated-info reporting workflow.',
    load: () =>
      import('../../features/itiTradeAffiliationVerification/ItiTradeAffiliationVerification.jsx'),
  },
];
