export default [
  {
    path: 'disaster-compensation-bank-rejection-navigator',
    title: 'Disaster Compensation Bank Rejection & Aadhaar Seeding Correction Navigator',
    summary:
      'Step-by-step guide for beneficiaries whose approved disaster relief or compensation payments failed due to bank account, Aadhaar/NPCI seeding, IFSC, PFMS, or identity mismatches — with official sources, state/district/department variations, grievance references, and privacy-safe local tracking.',
    load: () =>
      import(
        '../../features/disasterBankRejectionNavigator/DisasterBankRejectionNavigator.jsx'
      ),
  },
];
