import { describe, it, expect } from 'vitest';
import {
  ACCESSIBILITY_BARRIERS,
  AGGREGATE_VISIBILITY_STATES,
  FEEDBACK_WORKFLOW_STATES,
  MIN_PRIVACY_THRESHOLD,
  buildPrintableVisitNote,
  canTransitionWorkflowState,
  computeAggregatedTrends,
  createInitialWorkflowState,
  detectQueueFeedbackPII,
  evaluateTrendVisibilityState,
  feedbackWorkflowReducer,
  getOfficialFeedbackChannel,
  loadStoredFeedbackRecords,
  saveAnonymousFeedbackRecord,
  validateQueueFeedbackInput,
} from './queueTokenFairnessFeedbackService.js';

const REF_DATE = new Date('2026-12-18T12:00:00Z');

function makeValidPayload(overrides = {}) {
  return {
    officeId: 'delhi-south-collectorate',
    serviceCounter: 'certificates',
    visitDate: '2026-12-15',
    waitBand: '30_60',
    tokenProcess: 'manual_slip_unclear',
    accessibilityIssues: ['missing_priority_seating', 'unclear_announcements'],
    barrierNote: 'Priority bench was occupied and speaker volume was too low.',
    ...overrides,
  };
}

describe('queueTokenFairnessFeedbackService (#3589)', () => {
  describe('validation and privacy boundaries', () => {
    it('accepts valid anonymous feedback with no name, face, or token number', () => {
      const result = validateQueueFeedbackInput(makeValidPayload(), REF_DATE);
      expect(result.valid).toBe(true);
      expect(result.isPii).toBe(false);
      expect(result.sanitized.anonymous).toBe(true);
      expect(result.sanitized.visitMonth).toBe('2026-12');
      expect(result.sanitized.accessibilityIssues).toEqual([
        'missing_priority_seating',
        'unclear_announcements',
      ]);
    });

    it('rejects disallowed personal or token-number payload keys', () => {
      for (const key of ['name', 'faceImage', 'photo', 'tokenNumber', 'phone', 'email', 'aadhaar', 'userId']) {
        const result = validateQueueFeedbackInput(
          makeValidPayload({ [key]: 'sensitive-value' }),
          REF_DATE
        );
        expect(result.valid).toBe(false);
        expect(result.isPii).toBe(true);
      }
    });

    it('detects and rejects PII and token numbers inside barrier notes and custom office names', () => {
      expect(detectQueueFeedbackPII('Aadhaar 1234 5678 9012').hasSensitiveData).toBe(true);
      expect(detectQueueFeedbackPII('PAN ABCDE1234F').hasSensitiveData).toBe(true);
      expect(detectQueueFeedbackPII('Call 9876543210').hasSensitiveData).toBe(true);
      expect(detectQueueFeedbackPII('user@example.com').hasSensitiveData).toBe(true);
      expect(detectQueueFeedbackPII('My token #412 was skipped').hasSensitiveData).toBe(true);
      expect(detectQueueFeedbackPII('My name is Ramesh Kumar').hasSensitiveData).toBe(true);

      const noteRes = validateQueueFeedbackInput(
        makeValidPayload({ barrierNote: 'Token no. 88 was skipped after lunch' }),
        REF_DATE
      );
      expect(noteRes.valid).toBe(false);
      expect(noteRes.isPii).toBe(true);

      const customOfficeRes = validateQueueFeedbackInput(
        makeValidPayload({
          officeId: 'other',
          customOfficeName: 'Ward Office 9876543210',
        }),
        REF_DATE
      );
      expect(customOfficeRes.valid).toBe(false);
      expect(customOfficeRes.isPii).toBe(true);
    });

    it('rejects invalid dates, future dates, missing barriers, and conflicting none_observed selection', () => {
      expect(
        validateQueueFeedbackInput(makeValidPayload({ visitDate: '2026-02-30' }), REF_DATE).valid
      ).toBe(false);
      expect(
        validateQueueFeedbackInput(makeValidPayload({ visitDate: '2026-12-25' }), REF_DATE).valid
      ).toBe(false);
      expect(
        validateQueueFeedbackInput(makeValidPayload({ visitDate: '2025-01-01' }), REF_DATE).valid
      ).toBe(false);
      expect(
        validateQueueFeedbackInput(makeValidPayload({ accessibilityIssues: [] }), REF_DATE).valid
      ).toBe(false);
      expect(
        validateQueueFeedbackInput(
          makeValidPayload({ accessibilityIssues: ['none_observed', 'missing_priority_seating'] }),
          REF_DATE
        ).valid
      ).toBe(false);
    });

    it('strips HTML tags from barrier notes', () => {
      const result = validateQueueFeedbackInput(
        makeValidPayload({ barrierNote: '<script>alert(1)</script>Ramp blocked by chairs' }),
        REF_DATE
      );
      expect(result.valid).toBe(true);
      expect(result.sanitized.barrierNote).toBe('Ramp blocked by chairs');
    });
  });

  describe('workflow and trend state transitions', () => {
    it('enforces valid workflow state transitions across editing, error, storage failure, and reset', () => {
      let state = createInitialWorkflowState();
      expect(state.status).toBe(FEEDBACK_WORKFLOW_STATES.IDLE);

      // Guard against invalid jump straight from IDLE -> SUBMITTED
      expect(
        canTransitionWorkflowState(FEEDBACK_WORKFLOW_STATES.IDLE, FEEDBACK_WORKFLOW_STATES.SUBMITTED)
      ).toBe(false);
      state = feedbackWorkflowReducer(state, { type: 'SUBMIT_SUCCEEDED' });
      expect(state.status).toBe(FEEDBACK_WORKFLOW_STATES.IDLE);

      state = feedbackWorkflowReducer(state, { type: 'FIELD_CHANGED' });
      expect(state.status).toBe(FEEDBACK_WORKFLOW_STATES.EDITING);

      state = feedbackWorkflowReducer(state, { type: 'SUBMIT_START' });
      expect(state.status).toBe(FEEDBACK_WORKFLOW_STATES.SUBMITTING);

      state = feedbackWorkflowReducer(state, {
        type: 'SUBMIT_VALIDATION_FAILED',
        isPii: true,
        errors: ['Token number detected'],
      });
      expect(state.status).toBe(FEEDBACK_WORKFLOW_STATES.PII_REJECTED);

      state = feedbackWorkflowReducer(state, { type: 'FIELD_CHANGED' });
      expect(state.status).toBe(FEEDBACK_WORKFLOW_STATES.EDITING);

      state = feedbackWorkflowReducer(state, { type: 'SUBMIT_START' });
      state = feedbackWorkflowReducer(state, {
        type: 'SUBMIT_STORAGE_FAILED',
        error: 'Storage full',
        printableNote: { title: 'Note' },
      });
      expect(state.status).toBe(FEEDBACK_WORKFLOW_STATES.STORAGE_ERROR);
      expect(state.submittedNote).toEqual({ title: 'Note' });

      state = feedbackWorkflowReducer(state, { type: 'SUBMIT_START' });
      state = feedbackWorkflowReducer(state, {
        type: 'SUBMIT_SUCCEEDED',
        printableNote: { title: 'Saved Note' },
      });
      expect(state.status).toBe(FEEDBACK_WORKFLOW_STATES.SUBMITTED);

      state = feedbackWorkflowReducer(state, { type: 'RESET' });
      expect(state.status).toBe(FEEDBACK_WORKFLOW_STATES.IDLE);
    });

    it('transitions trend visibility state strictly at MIN_PRIVACY_THRESHOLD', () => {
      expect(evaluateTrendVisibilityState(0)).toBe(AGGREGATE_VISIBILITY_STATES.EMPTY);
      expect(evaluateTrendVisibilityState(1)).toBe(
        AGGREGATE_VISIBILITY_STATES.SUPPRESSED_BELOW_THRESHOLD
      );
      expect(evaluateTrendVisibilityState(MIN_PRIVACY_THRESHOLD - 1)).toBe(
        AGGREGATE_VISIBILITY_STATES.SUPPRESSED_BELOW_THRESHOLD
      );
      expect(evaluateTrendVisibilityState(MIN_PRIVACY_THRESHOLD)).toBe(
        AGGREGATE_VISIBILITY_STATES.VISIBLE
      );
    });
  });

  describe('privacy-preserving aggregation', () => {
    const sampleRecords = Array.from({ length: 4 }, (_, idx) => ({
      officeId: 'delhi-south-collectorate',
      officeName: 'District Magistrate Office - South Delhi',
      serviceCounter: 'certificates',
      visitMonth: '2026-12',
      visitDate: `2026-12-0${idx + 1}`,
      barrierNote: `Private note ${idx}`,
      waitBand: '30_60',
      tokenProcess: 'manual_slip_unclear',
      accessibilityIssues: ['missing_priority_seating'],
    }));

    it('suppresses trends and omits exact count when fewer than 5 reports exist', () => {
      const trends = computeAggregatedTrends(sampleRecords, {}, 2);
      expect(trends.minThreshold).toBe(MIN_PRIVACY_THRESHOLD);
      expect(trends.thresholdMet).toBe(false);
      expect(trends.suppressed).toBe(true);
      expect(trends.totalReports).toBeNull();
      expect(trends.reportCountDisplay).toBe('< 5 (suppressed)');
      expect(trends.waitBandBreakdown).toEqual([]);
      expect(trends.barrierBreakdown).toEqual([]);
    });

    it('reveals aggregate distributions once 5+ reports exist without exposing individual visits', () => {
      const fiveRecords = [
        ...sampleRecords,
        {
          officeId: 'delhi-south-collectorate',
          officeName: 'District Magistrate Office - South Delhi',
          serviceCounter: 'certificates',
          visitMonth: '2026-12',
          visitDate: '2026-12-14',
          barrierNote: 'Unique individual visit note',
          waitBand: '60_120',
          tokenProcess: 'priority_bypass_concern',
          accessibilityIssues: [ACCESSIBILITY_BARRIERS[1].id],
        },
      ];

      const trends = computeAggregatedTrends(fiveRecords);
      expect(trends.visibilityState).toBe(AGGREGATE_VISIBILITY_STATES.VISIBLE);
      expect(trends.thresholdMet).toBe(true);
      expect(trends.totalReports).toBe(5);
      expect(trends.waitBandBreakdown.find((b) => b.id === '30_60')?.count).toBe(4);
      expect(trends.waitBandBreakdown.find((b) => b.id === '60_120')?.count).toBe(1);

      const serialized = JSON.stringify(trends);
      expect(serialized).not.toContain('2026-12-14');
      expect(serialized).not.toContain('Unique individual visit note');
    });

    it('suppresses filtered office slices that fall below the privacy threshold', () => {
      const mixed = [
        ...sampleRecords,
        {
          officeId: 'delhi-rto-sarai-kale-khan',
          officeName: 'Regional Transport Office (RTO) - Sarai Kale Khan',
          serviceCounter: 'driving_license',
          visitMonth: '2026-12',
          waitBand: 'over_120',
          tokenProcess: 'system_offline',
          accessibilityIssues: ['unclear_announcements'],
        },
      ];

      expect(computeAggregatedTrends(mixed, { officeId: 'all' }).thresholdMet).toBe(true);
      expect(
        computeAggregatedTrends(mixed, { officeId: 'delhi-rto-sarai-kale-khan' }).thresholdMet
      ).toBe(false);
    });
  });

  describe('printable note, official channels, and storage resilience', () => {
    it('builds a printable visit note and official channel details without personal identifiers', () => {
      const validated = validateQueueFeedbackInput(makeValidPayload(), REF_DATE);
      const channel = getOfficialFeedbackChannel('delhi-south-collectorate');
      const note = buildPrintableVisitNote(validated.sanitized, channel);

      expect(note.officeName).toContain('South Delhi');
      expect(note.officialChannel.helpline).toBe('1076');
      expect(note.officialChannel.portalUrl).toBe('https://edistrict.delhigovt.nic.in/');
      expect(note.plainText).toContain('CPGRAMS');
      expect(note.plainText).toContain('No personal names');
    });

    it('falls back safely when office is unlisted or storage fails/corrupts', () => {
      const unlisted = getOfficialFeedbackChannel('other', 'Block Tehsil Office');
      expect(unlisted.officeName).toBe('Block Tehsil Office');
      expect(unlisted.portalUrl).toBeNull();
      expect(unlisted.nationalChannels.length).toBeGreaterThanOrEqual(2);

      const corruptStore = { getItem: () => '{bad-json', setItem: () => {} };
      const corruptRead = loadStoredFeedbackRecords(corruptStore);
      expect(corruptRead.ok).toBe(false);
      expect(corruptRead.records).toEqual([]);

      const throwingStore = {
        getItem: () => '[]',
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      };
      const validated = validateQueueFeedbackInput(makeValidPayload(), REF_DATE);
      const saveErr = saveAnonymousFeedbackRecord(validated.sanitized, throwingStore);
      expect(saveErr.ok).toBe(false);

      const mem = new Map();
      const okStore = {
        getItem: (k) => mem.get(k) || null,
        setItem: (k, v) => mem.set(k, v),
      };
      const saved = saveAnonymousFeedbackRecord(validated.sanitized, okStore);
      expect(saved.ok).toBe(true);
      const rawStored = mem.get('civic_help_setu_queue_fairness_feedback_v1');
      expect(rawStored).not.toContain('2026-12-15');
      expect(rawStored).not.toContain('Priority bench was occupied');
    });
  });
});
