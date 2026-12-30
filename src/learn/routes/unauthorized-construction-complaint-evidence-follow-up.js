/**
 * @file unauthorized-construction-complaint-evidence-follow-up.js
 * @description Auto-discovered Learn route entry for Issue #7279.
 */

export default [
  {
    path: 'unauthorized-construction-complaint-evidence-follow-up',
    title: 'Unauthorized Construction Complaint Evidence and Follow-Up System',
    summary:
      'Independent, jurisdiction-aware citizen workflow for documenting suspected unauthorized construction with privacy-safe evidence notes, identifying competent authorities and overlaps, preparing neutral complaint summaries, and tracking local acknowledgement and follow-up records. Not a government portal; no live filing or official status lookup.',
    load: () =>
      import(
        '../../features/unauthorizedConstructionComplaintEvidence/UnauthorizedConstructionComplaintEvidence.jsx'
      ),
  },
];
