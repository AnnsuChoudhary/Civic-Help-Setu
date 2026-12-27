export default [
  {
    path: 'state-exam-centre-accessibility-travel-guide',
    title: 'State Competitive Examination Centre Change, Accessibility & Travel Reimbursement Guide',
    summary:
      'Candidate-facing guide for exam centre changes, disability accommodations and scribes, travel reimbursement checks, and admit-card corrections with official sources, versioned notices, deadline warnings, and privacy-safe checklists.',
    load: () => import('../../features/stateExamSupportGuide/StateExamSupportGuide.jsx'),
  },
];
