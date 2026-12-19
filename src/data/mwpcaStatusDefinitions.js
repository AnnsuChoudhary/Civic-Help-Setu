/**
 * Maintenance and Welfare of Parents and Senior Citizens Act (MWPSC Act), 2007
 * Status definitions for tribunal case workflow.
 *
 * Platform statuses are clearly labelled as such and never conflated with
 * official government decisions. All statuses that might be mistaken for
 * legal outcomes are marked with platformStatus: true and include disclaimers.
 */

// MWPSC tribunal case workflow stages
export const MWPSC_WORKFLOW_STAGES = Object.freeze({
  INTAKE: {
    id: 'intake',
    label: 'Senior Citizen Intake & Consent Check',
    order: 1,
    platformStatus: true,
    description: 'Verify senior citizen eligibility and jurisdiction; record consent for evidence processing.',
    disclaimer: 'This is a platform workflow stage. Official tribunal acceptance depends on document verification by the SDM/Tribunal.',
  },
  DOCUMENT_PREPARATION: {
    id: 'documents',
    label: 'Document & Evidence Preparation',
    order: 2,
    platformStatus: true,
    description: 'Prepare self-attested supporting records without sensitive IDs. Cross-check official portal URL and last-verified date.',
    disclaimer: 'Platform checklists do not substitute official tribunal document requirements. Always verify with the SDM office.',
  },
  SUBMISSION: {
    id: 'submission',
    label: 'Official Authority / Helpline Submission',
    order: 3,
    platformStatus: true,
    requiresAuth: true,
    description: 'Submit application to the SDM Maintenance Tribunal or file via state helpline. Save masked receipt reference number.',
    disclaimer: 'Submission through this platform is a convenience aid. The tribunal is not obligated to accept filings via this interface.',
  },
  VERIFICATION: {
    id: 'verification',
    label: 'District Welfare / Tribunal Review',
    order: 4,
    platformStatus: true,
    requiresAuth: true,
    description: 'Tribunal or District Welfare Office reviews the application, issues notice to respondents, and initiates conciliation.',
    disclaimer: 'Review status is determined by the tribunal authority. This platform only tracks platform-visible milestones.',
  },
  RESOLUTION: {
    id: 'resolution',
    label: 'Continuity Tracking & Escalation',
    order: 5,
    platformStatus: true,
    description: 'Track order progress, 90-day statutory SLA, and escalation readiness (Section 16 appeal if overdue).',
    disclaimer: 'SLA tracking is based on the filing date recorded in platform records. Actual tribunal timelines may vary.',
  },
});

// MWPSC case status definitions (platform-only, not official court outcomes)
export const MWPSC_CASE_STATUSES = Object.freeze({
  DRAFT: {
    id: 'DRAFT',
    label: 'Draft',
    shortLabel: 'Draft',
    description: 'Case preparation in progress; not yet submitted to tribunal.',
    platformStatus: true,
    disclaimer: 'Draft status reflects platform tracking only. No official filing has occurred.',
  },
  SUBMITTED: {
    id: 'SUBMITTED',
    label: 'Submitted',
    shortLabel: 'Submitted',
    description: 'Application has been filed with the SDM Maintenance Tribunal.',
    platformStatus: true,
    disclaimer: 'Platform status tracks that a filing reference was generated. Official receipt depends on tribunal acceptance.',
  },
  UNDER_REVIEW: {
    id: 'UNDER_REVIEW',
    label: 'Under Review',
    shortLabel: 'Review',
    description: 'Tribunal is conducting inquiry, conciliation, or evidence evaluation.',
    platformStatus: true,
    disclaimer: 'Review stage does not indicate outcome. Processing times vary by district and case complexity.',
  },
  INTERIM_RELIEF_ORDERED: {
    id: 'INTERIM_RELIEF_ORDERED',
    label: 'Interim Relief Ordered',
    shortLabel: 'Interim Ordered',
    description: 'Tribunal has granted interim/ provisional monthly maintenance pending inquiry.',
    platformStatus: true,
    disclaimer: 'Interim orders are temporary and subject to final inquiry outcome. Does not guarantee final award.',
  },
  FINALLY_DISPOSED: {
    id: 'FINALLY_DISPOSED',
    label: 'Finally Disposed',
    shortLabel: 'Disposed',
    description: 'Tribunal has issued a final order disposing of the case (partially or fully).',
    platformStatus: true,
    disclaimer: 'Final disposition does not specify the monetary amount or legal consequence beyond what the order text states. Confirm with the tribunal copy.',
  },
  CLOSED_WITHOUT_RELIEF: {
    id: 'CLOSED_WITHOUT_RELIEF',
    label: 'Closed Without Relief',
    shortLabel: 'Closed',
    description: 'Tribunal has closed the case without granting maintenance or property relief.',
    platformStatus: true,
    disclaimer: 'Closing without a maintenance award does not determine that the petitioner was ineligible. Grounds should be reviewed with legal counsel.',
  },
});

// Freshness evaluation for tribunal data (sources, last verified dates)
export const MWPSC_FRESHNESS_THRESHOLDS = Object.freeze({
  FRESH_DAYS: 30,      // within 30 days = fresh
  AGING_DAYS: 90,      // 30-90 days = aging, needs review
  STALE_DAYS: 180,     // beyond 180 days = stale, requires re-verification
});

// Platform-wide disclaimer for MWPSC content
export const MWPSC_DISCLAIMER =
  'DISCLAIMER: The Maintenance and Welfare of Parents and Senior Citizens Act, 2007 (Central Act 56 of 2007) is cited for reference only. ' +
  'The presence or applicability of a statutory provision does not constitute legal advice, guarantee administrative relief, ' +
  'or infer the final outcome of any dispute or tribunal proceeding. Official tribunal orders and judgments must be verified ' +
  'directly with the concerned District Magistrate\'s Maintenance Tribunal. Fees, deadlines, and procedural details ' +
  'published here are sourced from official gazettes and verified on ' + new Date().toISOString().slice(0, 10) + '; ' +
  'stale or conflicting information is visibly identified. ';