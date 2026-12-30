export default [
  {
    path: 'public-hospital-patient-rights-referral-escalation',
    title: 'Public Hospital Patient Rights, Medical Records & Referral Escalation',
    summary:
      'Jurisdiction-aware workflow covering central, state, district, and local-body hospital oversight, privacy-safe medical record & referral document preparation, process/status explanations, safe escalation ladder, and official source freshness.',
    load: () =>
      import(
        '../../features/publicHospitalPatientRightsReferralEscalation/PublicHospitalPatientRightsReferralEscalation.jsx'
      ),
  },
];
