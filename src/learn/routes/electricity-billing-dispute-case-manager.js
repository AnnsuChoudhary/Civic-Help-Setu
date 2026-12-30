export default [
  {
    path: 'electricity-billing-dispute-case-manager',
    title: 'Electricity Billing Dispute & Meter Testing Case Manager',
    summary:
      'Guided case workflow for abnormal bills, defective meters, security-deposit disputes, disconnection notices, and CGRF/Ombudsman escalation with bill comparison, DISCOM routing, evidence checklists, and sourced statutory deadlines.',
    load: () =>
      import(
        '../../features/electricityBillingDisputeCaseManager/ElectricityBillingDisputeCaseManager.jsx'
      ),
  },
];
