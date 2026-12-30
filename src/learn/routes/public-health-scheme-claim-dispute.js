export default [
  {
    path: 'public-health-scheme-claim-dispute',
    title: 'Public Health Scheme Claim Rejection & Hospital Empanelment Dispute',
    summary:
      'Jurisdiction-aware guide covering central, state, district, and local-body roles (PM-JAY, state SHAs, CGHS, ECHS, ESIC, DGEHS), status explanations, document preparation, privacy-safe drafts, official escalation ladder, and source freshness provenance.',
    load: () =>
      import(
        '../../features/publicHealthSchemeClaimDispute/PublicHealthSchemeClaimDispute.jsx'
      ),
  },
];
