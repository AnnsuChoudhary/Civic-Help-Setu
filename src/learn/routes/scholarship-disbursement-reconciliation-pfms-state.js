export default [
  {
    path: 'scholarship-disbursement-reconciliation-pfms-state',
    title: 'Scholarship Disbursement Reconciliation (PFMS & State Portals)',
    summary:
      'Jurisdiction-aware civic guide and privacy-safe local preparation tracker for reconciling scholarship disbursements across PFMS, NSP, and State portals with central, state, district, and local-body authority mapping, official source freshness, and safe escalation options. Information and navigation aid only — not a government service or approval.',
    load: () =>
      import(
        '../../features/scholarshipDisbursementReconciliationPfmsState/ScholarshipPfmsReconciliation.jsx'
      ),
  },
];
