export default [
  {
    path: 'food-safety-complaint-fssai-verification-guide',
    title: 'Food Safety Complaint Investigation and FSSAI Licence Verification',
    summary:
      'Jurisdiction-aware guide to identify central, state, district, and local-body food safety authorities, inspect 14-digit FSSAI number structure offline, understand investigation stages, prepare privacy-safe complaints, and review official source freshness.',
    load: () =>
      import(
        '../../features/foodSafetyComplaintVerification/FoodSafetyComplaintVerificationGuide.jsx'
      ),
  },
];
