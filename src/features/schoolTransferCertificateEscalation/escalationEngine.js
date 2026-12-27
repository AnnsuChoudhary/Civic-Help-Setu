/**
 * Pure domain workflow helpers for jurisdiction separation, evidence checklist
 * progress, neutral enquiry drafting, and printable summary generation (#6093).
 */

import {
  BOARD_OPTIONS,
  ESCALATION_ROUTES,
  EVIDENCE_CHECKLIST_ITEMS,
  GRADE_STAGE_OPTIONS,
  VERIFICATION_STATUS_LABELS,
  WORKSPACE_META,
} from './catalog.js';
import { PRIVACY_REMINDER, redactSensitiveText } from './privacy.js';
import { evaluateSourceFreshness } from './schemas.js';

/**
 * Filters records strictly by selected board, state, and grade stage —
 * grouped explicitly by jurisdiction level so rules from different authorities
 * are never combined into a single unqualified checklist.
 */
export function filterRecordsByJurisdiction(
  records = [],
  { board = 'state_board', state = 'All India / Not selected', gradeStage = 'elementary_1_8' } = {},
  referenceDate
) {
  const matched = records
    .filter((record) => {
      const boardOk =
        !Array.isArray(record.applicableBoards) ||
        record.applicableBoards.includes(board) ||
        record.jurisdiction?.board === 'all';
      const stateOk =
        !Array.isArray(record.applicableStates) ||
        state === 'All India / Not selected' ||
        record.applicableStates.includes(state) ||
        record.jurisdiction?.state === 'All India' ||
        record.jurisdiction?.state === 'All India / Not selected';
      const stageOk =
        !Array.isArray(record.applicableStages) ||
        record.applicableStages.includes(gradeStage);
      return boardOk && stateOk && stageOk;
    })
    .map((record) => ({
      ...record,
      freshness: evaluateSourceFreshness(record, referenceDate),
    }));

  return {
    national: matched.filter((r) => r.jurisdiction?.level === 'national'),
    board: matched.filter((r) => r.jurisdiction?.level === 'board'),
    state: matched.filter((r) => r.jurisdiction?.level === 'state'),
    district: matched.filter((r) => r.jurisdiction?.level === 'district'),
    school: matched.filter((r) => r.jurisdiction?.level === 'school'),
    all: matched,
  };
}

/**
 * Returns escalation routes strictly filtered to the selected board so
 * CBSE/KVS/NVS routes are never unqualifiedly mixed with State Board routes.
 */
export function getEscalationRoutesForBoard(board = 'state_board') {
  return ESCALATION_ROUTES.filter((route) => route.applicableBoards.includes(board)).sort(
    (a, b) => a.tier - b.tier
  );
}

/**
 * Separates evidence checklist into required vs optional items.
 */
export function splitEvidenceChecklist(items = EVIDENCE_CHECKLIST_ITEMS) {
  return {
    required: items.filter((item) => item.priority === 'required'),
    optional: items.filter((item) => item.priority !== 'required'),
  };
}

/**
 * Computes checklist completion percentage honestly from user-ticked items.
 */
export function computeChecklistProgress(checkedMap = {}, items = EVIDENCE_CHECKLIST_ITEMS) {
  const total = items.length || 1;
  const completed = items.filter((item, index) => Boolean(checkedMap[item.id] ?? checkedMap[index])).length;
  return {
    completed,
    remaining: Math.max(0, items.length - completed),
    total: items.length,
    percent: Math.round((completed / total) * 100),
  };
}

export function buildEnquiryDraft(form = {}) {
  const boardLabel = BOARD_OPTIONS.find((b) => b.id === form.board)?.label || form.board || 'Not confirmed';
  const stageLabel = GRADE_STAGE_OPTIONS.find((s) => s.id === form.gradeStage)?.label || form.gradeStage || 'Not confirmed';

  const detailLines = [
    ['School name', form.schoolName],
    ['School management type', form.schoolManagementType],
    ['State / UT', form.state],
    ['Education board', boardLabel],
    ['Class stage', stageLabel],
    ['Destination school / State', form.destinationSchoolOrState],
    ['Issue category', form.requestReason],
    ['Request submission date', form.requestDate],
    ['Acknowledgement reference (masked)', form.acknowledgementHint],
    ['Follow-up date', form.followUpDate],
  ]
    .filter(([, val]) => Boolean(val && String(val).trim()))
    .map(([label, val]) => `${label}: ${redactSensitiveText(val)}`);

  return [
    'Subject: Request for written update regarding School Transfer Certificate (TC)',
    '',
    'Respected Sir / Madam,',
    '',
    'I am writing to request a polite written update on the status of a Transfer Certificate / School Leaving Certificate request.',
    ...detailLines,
    '',
    'Please confirm:',
    '1. The applicable school, state, or board rule/circular governing this request.',
    '2. Any specific document or clearance pending, listed in writing.',
    '3. A dated written acknowledgement and expected next step for this enquiry.',
    '',
    'Note: This draft was prepared using Civic Help Setu (independent civic-information guide). It is not an official government notice or legal order.',
    '',
    'Thank you.',
  ].join('\n');
}

export function buildPrintableSummary({
  form = {},
  checked = {},
  timeline = [],
  notes = '',
  groupedRecords = {},
  auditLog = [],
  items = EVIDENCE_CHECKLIST_ITEMS,
  generatedOn = new Date().toISOString().slice(0, 10),
}) {
  const progress = computeChecklistProgress(checked, items);
  const allMatchedRecords = [
    ...(groupedRecords.national || []),
    ...(groupedRecords.board || []),
    ...(groupedRecords.state || []),
    ...(groupedRecords.district || []),
    ...(groupedRecords.school || []),
  ];

  const lines = [
    WORKSPACE_META.title,
    '='.repeat(WORKSPACE_META.title.length),
    `Prepared on: ${generatedOn}`,
    WORKSPACE_META.independentDisclaimer,
    '',
    'CASE CONTEXT (USER-ENTERED — NOT OFFICIAL STATUS)',
    `School name: ${redactSensitiveText(form.schoolName) || 'Not provided'}`,
    `School management type: ${redactSensitiveText(form.schoolManagementType) || 'Not provided'}`,
    `State / UT: ${redactSensitiveText(form.state) || 'Not selected'}`,
    `Board: ${form.board || 'Not selected'}`,
    `Class stage: ${form.gradeStage || 'Not selected'}`,
    `Issue category: ${redactSensitiveText(form.requestReason) || 'Not provided'}`,
    `Request date: ${form.requestDate || 'Not provided'}`,
    `Follow-up date: ${form.followUpDate || 'Not provided'}`,
    '',
    `EVIDENCE CHECKLIST (${progress.completed}/${progress.total} complete — ${progress.percent}%)`,
    ...items.map((item, idx) => {
      const done = Boolean(checked[item.id] ?? checked[idx]);
      const tag = item.priority === 'required' ? 'REQUIRED' : 'OPTIONAL';
      return `${done ? '[x]' : '[ ]'} [${tag}] [${item.authorityLevel.toUpperCase()}] ${item.label}`;
    }),
    '',
    'APPLICABLE OFFICIAL SOURCE REFERENCES (GROUPED BY AUTHORITY)',
    ...(allMatchedRecords.length
      ? allMatchedRecords.map((rec) => {
          const statusText = VERIFICATION_STATUS_LABELS[rec.verificationStatus] || rec.verificationStatus;
          const verifiedText = rec.lastVerified || 'Missing / Unverified';
          const urlText = rec.sourceUrl || 'No direct official URL linked';
          return `- [${rec.jurisdiction?.level?.toUpperCase()} | ${rec.jurisdiction?.state}] ${rec.title} | Authority: ${rec.issuingAuthority} | Status: ${statusText} | Last verified: ${verifiedText} | Source: ${urlText}`;
        })
      : ['- No authority records matched the current filter.']),
    '',
    'FOLLOW-UP CHRONOLOGY (USER-ENTERED NOTES — NOT OFFICIAL STATUS)',
    ...(timeline.length
      ? timeline.map(
          (entry) =>
            `- ${entry.date} [${entry.channel}] [USER NOTE — UNVERIFIED]: ${redactSensitiveText(entry.text)}`
        )
      : ['- No follow-up notes recorded yet.']),
    '',
    'PRIVATE PREPARATION NOTES (REDACTED)',
    redactSensitiveText(notes) || 'None',
    '',
    'LOCAL REVIEW / AUDIT HISTORY',
    ...(auditLog.length
      ? auditLog.map(
          (item) =>
            `- ${item.timestamp} | ${item.targetRecordId} | ${item.previousStatus} -> ${item.newStatus} (v${item.version}) | Role: ${item.actorRole} | Note: ${redactSensitiveText(item.reviewerNotes)}`
        )
      : ['- No local review changes made in this session.']),
    '',
    `Privacy notice: ${PRIVACY_REMINDER}`,
  ];

  return lines.join('\n');
}
