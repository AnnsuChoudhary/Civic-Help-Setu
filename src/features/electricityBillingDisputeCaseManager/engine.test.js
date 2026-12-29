import { describe, expect, it } from 'vitest';
import {
  analyzeBillComparison,
  buildCorrectionDraft,
  buildPreparationNote,
  calculateDeadlines,
  compareJurisdictions,
  diffDaysIso,
  evaluateSourceFreshness,
  exportCaseLogsCsv,
  exportCaseLogsJson,
  getSourceById,
  resolveDisputeCaseRoute,
} from './engine.js';

describe('electricityBillingDisputeCaseManager engine', () => {
  describe('source freshness & failure cases', () => {
    it('flags MVVNL UP source as stale when >180 days before 2026-12-29', () => {
      const mvvnl = getSourceById('src-mvvnl-up');
      const result = evaluateSourceFreshness(mvvnl, '2026-12-29');
      expect(result.freshness).toBe('stale');
      expect(result.ageDays).toBeGreaterThan(180);
    });

    it('flags superseded, conflicting, unavailable, and missing edge cases transparently', () => {
      expect(evaluateSourceFreshness(getSourceById('src-edge-superseded-rule')).freshness).toBe('superseded');
      expect(evaluateSourceFreshness(getSourceById('src-edge-conflicting-cgrf')).freshness).toBe('conflicting');
      expect(evaluateSourceFreshness(getSourceById('src-edge-unavailable-fee-pdf')).freshness).toBe('unavailable');
      expect(evaluateSourceFreshness(getSourceById('src-edge-missing-state')).freshness).toBe('missing');
    });

    it('blocks non-HTTPS URLs and detects future/missing verification dates', () => {
      const insecure = evaluateSourceFreshness({
        id: 'x',
        title: 'Test',
        authority: 'Auth',
        sourceUrl: 'http://insecure.example.com/',
        lastVerifiedDate: '2026-12-29',
        dataStatus: 'verified',
      });
      expect(insecure.freshness).toBe('blocked_insecure_url');
      expect(insecure.safeUrl).toBe('');

      const future = evaluateSourceFreshness({
        id: 'y',
        title: 'Future',
        authority: 'Auth',
        sourceUrl: 'https://example.gov.in/',
        lastVerifiedDate: '2027-06-01',
        dataStatus: 'verified',
      }, '2026-12-29');
      expect(future.freshness).toBe('future_date');

      const missingDate = evaluateSourceFreshness({
        id: 'z',
        title: 'No date',
        authority: 'Auth',
        sourceUrl: 'https://example.gov.in/',
        lastVerifiedDate: null,
        dataStatus: 'verified',
      });
      expect(missingDate.freshness).toBe('missing_date');
      expect(evaluateSourceFreshness(null).freshness).toBe('missing');
    });
  });

  describe('bill comparison, Sec. 56(1) proviso & Sec. 56(2) limitation', () => {
    it('returns empty status when no inputs are provided', () => {
      const result = analyzeBillComparison({
        currentBillAmount: '',
        currentUnitsKwh: '',
        billingCycleDays: '30',
        previousMonthlyAmounts: ['', '', '', '', '', ''],
        previousMonthlyUnits: ['', '', '', '', '', ''],
      });
      expect(result.status).toBe('empty');
      expect(result.protestDeposit).toBeNull();
    });

    it('returns validation errors for negative numbers and reversed notice dates', () => {
      const result = analyzeBillComparison({
        currentBillAmount: '-100',
        currentUnitsKwh: 'abc',
        billingCycleDays: '0',
        previousMonthlyAmounts: ['1000', '-5', '', '', '', ''],
        noticeReceivedDate: '2026-12-20',
        proposedDisconnectionDate: '2026-12-10',
        arrearFirstDueDate: '2026-02-30',
      });
      expect(result.status).toBe('validation_error');
      expect(result.errors.currentBillAmount).toBeTruthy();
      expect(result.errors.currentUnitsKwh).toBeTruthy();
      expect(result.errors.billingCycleDays).toBeTruthy();
      expect(result.errors.previousMonthlyAmounts_1).toBeTruthy();
      expect(result.errors.proposedDisconnectionDate).toBeTruthy();
      expect(result.errors.arrearFirstDueDate).toBeTruthy();
    });

    it('computes exact Sec. 56(1) cap = lesser of sum claimed and 6-month average paid', () => {
      const highBill = analyzeBillComparison({
        currentBillAmount: '6800',
        currentUnitsKwh: '740',
        billingCycleDays: '30',
        readingType: 'estimated_or_provisional',
        previousMonthlyAmounts: ['1800', '1950', '2100', '2000', '1900', '2050'],
        previousMonthlyUnits: ['210', '220', '235', '225', '215', '230'],
      });
      expect(highBill.status).toBe('analyzed');
      expect(highBill.avgAmountPaid).toBeCloseTo(1966.67, 2);
      expect(highBill.protestDeposit.completeSixMonths).toBe(true);
      expect(highBill.protestDeposit.basis).toBe('six_month_average_is_lower');
      expect(highBill.protestDeposit.exactStatutoryCap).toBeCloseTo(1966.67, 2);
      expect(highBill.findings.some((f) => f.id === 'high-bill-spike')).toBe(true);
      expect(highBill.findings.some((f) => f.id === 'non-actual-reading')).toBe(true);

      const lowerBill = analyzeBillComparison({
        currentBillAmount: '1200',
        previousMonthlyAmounts: ['2000', '2000', '2000', '2000', '2000', '2000'],
      });
      expect(lowerBill.protestDeposit.basis).toBe('sum_claimed_is_lower');
      expect(lowerBill.protestDeposit.exactStatutoryCap).toBe(1200);
    });

    it('refuses to fabricate exact statutory Sec. 56(1) cap when fewer than 6 months are entered', () => {
      const partial = analyzeBillComparison({
        currentBillAmount: '5000',
        previousMonthlyAmounts: ['1500', '1600', '1400', '', '', ''],
      });
      expect(partial.protestDeposit.completeSixMonths).toBe(false);
      expect(partial.protestDeposit.exactStatutoryCap).toBeNull();
      expect(partial.dataGaps.some((g) => g.includes('3 of 6'))).toBe(true);
    });

    it('handles zero-baseline and zero-units edge cases without NaN or Infinity', () => {
      const zeroBase = analyzeBillComparison({
        currentBillAmount: '1500',
        currentUnitsKwh: '0',
        previousMonthlyAmounts: ['0', '0', '0', '0', '0', '0'],
      });
      expect(zeroBase.amountDeltaPercent).toBeNull();
      expect(zeroBase.effectiveRatePerUnit).toBeNull();
      expect(zeroBase.findings.some((f) => f.id === 'zero-units-positive-bill')).toBe(true);
      expect(zeroBase.dataGaps.some((g) => g.includes('division by zero'))).toBe(true);
    });

    it('normalizes non-30-day cycles and checks Sec. 56(1) notice sufficiency & Sec. 56(2) bar', () => {
      const res = analyzeBillComparison(
        {
          currentBillAmount: '4000',
          billingCycleDays: '60',
          previousMonthlyAmounts: ['2000', '2000', '2000', '2000', '2000', '2000'],
          noticeReceivedDate: '2026-12-20',
          proposedDisconnectionDate: '2026-12-28',
          arrearFirstDueDate: '2024-01-10',
          arrearContinuity: 'not_continuously_shown',
        },
        '2026-12-29'
      );
      expect(res.normalizedMonthlyAmount).toBe(2000);
      expect(res.disconnectionCheck.noticeSufficient).toBe(false);
      expect(res.disconnectionCheck.daysGap).toBe(8);
      expect(res.disconnectionCheck.earliestPermissibleDate).toBe('2027-01-04');
      expect(res.arrearLimitationCheck.assessment).toBe('potentially_barred');

      const continuous = analyzeBillComparison(
        {
          arrearFirstDueDate: '2024-01-10',
          arrearContinuity: 'continuously_shown',
        },
        '2026-12-29'
      );
      expect(continuous.arrearLimitationCheck.assessment).toBe('continuity_exception_possible');
    });
  });

  describe('jurisdiction routing, statutory tracks & deadline sourcing', () => {
    it('routes Sec. 126/127 and Sec. 135 away from CGRF', () => {
      const sec126 = resolveDisputeCaseRoute({
        stateId: 'delhi',
        disputeType: 'unauthorised_use_sec126',
      });
      expect(sec126.statutoryTrack).toBe('sec126_appellate');
      expect(sec126.alerts.some((a) => a.id === 'track-sec126')).toBe(true);
      expect(sec126.deadlines[0].clauseRef).toContain('50% pre-deposit');

      const sec135 = resolveDisputeCaseRoute({
        stateId: 'maharashtra',
        disputeType: 'theft_allegation_sec135',
      });
      expect(sec135.statutoryTrack).toBe('sec135_special_court');
      expect(sec135.alerts.some((a) => a.id === 'track-sec135')).toBe(true);
    });

    it('surfaces Rule 9(3) prepaid notice and jurisdiction CGRF conflicts', () => {
      const delhiPrepaid = resolveDisputeCaseRoute({
        stateId: 'delhi',
        discomId: 'tpddl',
        disputeType: 'disconnection_notice',
        meterType: 'prepaid_smart',
        triggerDate: '2026-12-01',
      });
      expect(delhiPrepaid.alerts.some((a) => a.id === 'prepaid-rule9-3')).toBe(true);
      expect(delhiPrepaid.alerts.some((a) => a.id === 'cgrf-window-conflict')).toBe(true);
      expect(delhiPrepaid.deadlines.find((d) => d.id === 'dl-disconnection-notice').dueDate).toBe('2026-12-16');

      const upRoute = resolveDisputeCaseRoute({
        stateId: 'uttar_pradesh',
        discomId: 'mvvnl',
        disputeType: 'defective_meter',
      });
      expect(upRoute.staleWarnings.some((w) => w.includes('MVVNL'))).toBe(true);

      const fallback = resolveDisputeCaseRoute({ stateId: 'unknown_ut' });
      expect(fallback.profile.id).toBe('other_state_fallback');
      expect(fallback.staleWarnings.length).toBeGreaterThan(0);
    });

    it('computes deadlines and side-by-side jurisdiction comparisons transparently', () => {
      const delhiDeadlines = calculateDeadlines({
        stateId: 'delhi',
        disputeType: 'grievance_escalation',
        triggerDate: '2026-11-01',
      });
      const omb = delhiDeadlines.find((d) => d.id === 'dl-state-ombudsman-appeal');
      expect(omb.dueDate).toBe('2026-12-01');

      const kaDeadlines = calculateDeadlines({
        stateId: 'karnataka',
        disputeType: 'grievance_escalation',
        triggerDate: '2026-11-01',
      });
      const kaOmb = kaDeadlines.find((d) => d.id === 'dl-state-ombudsman-appeal');
      expect(kaOmb.dueDate).toBeNull();
      expect(kaOmb.durationText).toContain('Not verified');

      const cmp = compareJurisdictions('maharashtra', 'delhi');
      expect(cmp.rows.find((r) => r.label === 'State Meter-Test Window').left).toBe('30 days');
      expect(cmp.rows.find((r) => r.label === 'State Meter-Test Window').right).toBe('15 days');
      expect(diffDaysIso('2026-12-01', '2026-12-16')).toBe(15);
    });
  });

  describe('drafting & sanitized exports', () => {
    it('redacts sensitive data in preparation note, CSV export, JSON export, and correction draft', () => {
      const route = resolveDisputeCaseRoute({ stateId: 'maharashtra', disputeType: 'abnormal_bill' });
      const note = buildPreparationNote({
        route,
        analysis: analyzeBillComparison({ currentBillAmount: '5000' }),
        checkedChecklistIds: ['ev-current-bill'],
        userSummary: 'Call 9876543210 CA 1234567890 email test@example.com',
      });
      expect(note).not.toContain('9876543210');
      expect(note).not.toContain('1234567890');
      expect(note).not.toContain('test@example.com');
      expect(note).toContain('1/6 READY');

      const csv = exportCaseLogsCsv([
        {
          id: 'c1',
          shortLabel: '=SUM(1+1)',
          stateId: 'delhi',
          discomId: 'tpddl',
          disputeType: 'abnormal_bill',
          stage: 'bill_review_draft',
          triggerDate: '2026-12-01',
          notes: '+cmd|calc 9876543210',
          updatedAt: '2026-12-29',
        },
      ]);
      expect(csv).toContain("\"'=SUM(1+1)\"");
      expect(csv).toContain("\"'+cmd|calc [REDACTED_PHONE]\"");

      const json = JSON.parse(
        exportCaseLogsJson([
          {
            id: 'c2',
            shortLabel: 'Meter test',
            stateId: 'delhi',
            discomId: 'tpddl',
            disputeType: 'defective_meter',
            stage: 'utility_complaint_filed',
            triggerDate: '2026-12-01',
            notes: 'IVRS 998877665544',
          },
        ])
      );
      expect(json.records[0].notes).not.toContain('998877665544');

      const draft = buildCorrectionDraft({
        issueType: 'broken_official_link',
        stateId: 'maharashtra',
        summary: 'Broken link for meter testing schedule contact test@example.com',
        officialReferenceUrl: 'https://merc.gov.in/doc?token=abc',
      });
      expect(draft.summary).not.toContain('test@example.com');
      expect(draft.officialReferenceUrl).toBe('https://merc.gov.in/doc');
    });
  });
});
