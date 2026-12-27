export default [
  {
    path: 'public-university-degree-verification-transcript-tracker',
    title: 'Public University Degree Verification, Duplicate Certificate and Transcript Dispatch Tracker',
    summary:
      'Multi-university civic guide for degree verification, duplicate certificates, academic transcripts, and dispatch tracking with official links, dated sources, state/district/department variations, and privacy-safe local tracking.',
    load: () =>
      import('../../features/universityDegreeVerificationTracker/UniversityDegreeVerificationTracker.jsx'),
  },
];
