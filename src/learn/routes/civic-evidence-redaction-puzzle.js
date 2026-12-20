export default [
  {
    path: 'civic-evidence-redaction-puzzle',
    title: 'Civic Evidence Redaction Puzzle',
    summary:
      'Redact synthetic civic records while preserving dates, decisions, and public-interest facts—with PII detection, irreversible export checks, and human review.',
    load: () => import('../../pages/CivicEvidenceRedactionPuzzlePage.jsx'),
  },
  {
    path: 'civic-evidence-redaction-puzzle/:slug',
    load: () => import('../../pages/CivicEvidenceRedactionPuzzlePage.jsx'),
  },
];
