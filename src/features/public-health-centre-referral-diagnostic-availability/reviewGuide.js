export const REVIEW_GUIDE = [
  {
    id: 1,
    heading: 'Confirm authority, jurisdiction and exact facility wording',
    checks: [
      'Use a primary government or authorised institutional source page.',
      'Match the source facility and jurisdiction to the comparison record.',
      'Keep the exact test wording; do not merge panels that may differ.',
    ],
  },
  {
    id: 2,
    heading: 'Record dated price evidence and source metadata',
    checks: [
      'Record source title, issuing authority, jurisdiction and official URL.',
      'Record the publication/update date shown on the page, or leave it unknown.',
      'Record the last checked date and retain the displayed currency and price basis.',
    ],
  },
  {
    id: 3,
    heading: 'Keep unknown service details explicit',
    checks: [
      'A published listing does not establish live availability or current capacity.',
      'Do not infer eligibility, appointment access, sample hours or extra charges.',
      'Send clinical and exact-panel questions to a clinician or the facility.',
    ],
  },
  {
    id: 4,
    heading: 'Review freshness and conflicts before publishing',
    checks: [
      'The default source review interval is 180 days; old publications display as stale.',
      'Mark ambiguous or conflicting entries needs_review until a human resolves them.',
      'Retire records when an official source is withdrawn or no longer supports the claim.',
    ],
  },
  {
    id: 5,
    heading: 'Maintain stable versions and an audit trail',
    checks: [
      'Keep the stable record ID for the same facility listing and increment its version.',
      'Exact duplicate imports are idempotent; conflicting duplicate IDs are rejected.',
      'Use the source-control change and review reason to record each material catalog edit.',
    ],
  },
  {
    id: 6,
    heading: 'Protect privacy and review exports',
    checks: [
      'Do not upload medical records or enter patient identifiers in local notes.',
      'Review generated summaries and remove private information before exporting.',
      'Correction links contain a public record ID only and open an external GitHub form.',
    ],
  },
];
