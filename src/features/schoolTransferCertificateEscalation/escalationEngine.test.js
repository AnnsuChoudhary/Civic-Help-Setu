import { describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCE_RECORDS, EVIDENCE_CHECKLIST_ITEMS } from './catalog.js';
import {
  buildEnquiryDraft,
  buildPrintableSummary,
  computeChecklistProgress,
  filterRecordsByJurisdiction,
  getEscalationRoutesForBoard,
  splitEvidenceChecklist,
} from './escalationEngine.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../../services/sensitiveStorageGuardService.js';
import {
  TC_ESCALATION_STORAGE_KEY,
  clearTcDraft,
  exportSanitizedDraftJson,
  readTcDraft,
  saveTcDraft,
} from './storage.js';

function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('schoolTransferCertificateEscalation/engine & storage', () => {
  it('separates rules strictly by jurisdiction and board without mixing CBSE into State Board', () => {
    const stateResult = filterRecordsByJurisdiction(
      OFFICIAL_SOURCE_RECORDS,
      { board: 'state_board', state: 'Maharashtra', gradeStage: 'elementary_1_8' },
      '2026-12-27'
    );
    expect(stateResult.board.some((r) => r.id === 'board-cbse-byelaws')).toBe(false);
    expect(stateResult.state.some((r) => r.id === 'state-maharashtra-msbshse')).toBe(true);
    expect(stateResult.state.some((r) => r.id === 'state-delhi-doe')).toBe(false);

    const secondaryResult = filterRecordsByJurisdiction(
      OFFICIAL_SOURCE_RECORDS,
      { board: 'cbse', state: 'All India / Not selected', gradeStage: 'senior_secondary_11_12' },
      '2026-12-27'
    );
    expect(secondaryResult.national.some((r) => r.id === 'nat-rte-sec5')).toBe(false);
    expect(secondaryResult.board.some((r) => r.id === 'board-cbse-byelaws')).toBe(true);
  });

  it('filters escalation routes to selected board', () => {
    const stateRoutes = getEscalationRoutesForBoard('state_board');
    expect(stateRoutes.some((r) => r.id === 'route-beo-deo')).toBe(true);
    expect(stateRoutes.some((r) => r.id === 'route-state-cpgrams')).toBe(false);

    const cbseRoutes = getEscalationRoutesForBoard('cbse');
    expect(cbseRoutes.some((r) => r.id === 'route-board-regional')).toBe(true);
    expect(cbseRoutes.some((r) => r.id === 'route-state-cpgrams')).toBe(true);
  });

  it('splits required vs optional evidence and computes honest progress', () => {
    const { required, optional } = splitEvidenceChecklist(EVIDENCE_CHECKLIST_ITEMS);
    expect(required.length).toBeGreaterThan(0);
    expect(optional.length).toBeGreaterThan(0);
    expect(required.length + optional.length).toBe(EVIDENCE_CHECKLIST_ITEMS.length);

    const p = computeChecklistProgress({ [EVIDENCE_CHECKLIST_ITEMS[0].id]: true });
    expect(p.completed).toBe(1);
    expect(p.percent).toBe(13);
  });

  it('builds redacted enquiry drafts and printable summaries distinguishing official vs user notes', () => {
    const draft = buildEnquiryDraft({
      schoolName: 'Sample Govt School',
      schoolManagementType: 'Government (State / UT)',
      board: 'state_board',
      state: 'Delhi',
      gradeStage: 'elementary_1_8',
      acknowledgementHint: 'demo@example.invalid',
    });
    expect(draft).not.toContain('demo@example.invalid');
    expect(draft).toContain('independent civic-information guide');

    const grouped = filterRecordsByJurisdiction(
      OFFICIAL_SOURCE_RECORDS,
      { board: 'state_board', state: 'Delhi', gradeStage: 'elementary_1_8' },
      '2026-12-27'
    );
    const summary = buildPrintableSummary({
      form: { schoolName: 'Sample Govt School', state: 'Delhi', board: 'state_board', gradeStage: 'elementary_1_8' },
      checked: {},
      timeline: [{ date: '2026-12-20', channel: 'visit', text: 'Contacted office, email demo@example.invalid' }],
      notes: 'Synthetic note 1234 5678 9012',
      groupedRecords: grouped,
      auditLog: [],
      generatedOn: '2026-12-27',
    });
    expect(summary).toContain('USER-ENTERED NOTES — NOT OFFICIAL STATUS');
    expect(summary).toContain('APPLICABLE OFFICIAL SOURCE REFERENCES');
    expect(summary).not.toContain('demo@example.invalid');
    expect(summary).not.toContain('1234 5678 9012');
  });

  it('registers allowlisted consent-gated storage key and enforces privacy blocks on save', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST[TC_ESCALATION_STORAGE_KEY]).toMatchObject({
      storageType: 'localStorage',
      consentRequired: true,
    });

    const store = makeStorage();
    const withoutConsent = saveTcDraft({ consentGranted: false, form: {} }, store);
    expect(withoutConsent.ok).toBe(false);

    const withSensitive = saveTcDraft(
      { consentGranted: true, form: { schoolName: 'School' }, notes: 'OTP is 123456' },
      store
    );
    expect(withSensitive.ok).toBe(false);

    const saved = saveTcDraft(
      {
        consentGranted: true,
        form: { schoolName: 'Sample Govt School', board: 'state_board', state: 'Delhi' },
        checked: { 'chk-management': true },
        timeline: [{ id: '1', date: '2026-12-20', channel: 'visit', text: 'Asked for written receipt.' }],
        notes: 'Check RTE rules.',
      },
      store
    );
    expect(saved.ok).toBe(true);

    const loaded = readTcDraft(store);
    expect(loaded.found).toBe(true);
    expect(loaded.state.form.schoolName).toBe('Sample Govt School');
    expect(loaded.state.timeline[0].officialStatusConfirmed).toBe(false);

    const json = exportSanitizedDraftJson({ notes: 'demo@example.invalid' });
    expect(json).not.toContain('demo@example.invalid');

    expect(clearTcDraft(store)).toBe(true);
    expect(readTcDraft(store).found).toBe(false);
  });
});
