import { describe, it, expect } from 'vitest';
import {
  GAME_DISCLAIMER,
  SIMULATION_ONLY_BANNER,
  computeRelayDebrief,
  detectSensitiveInput,
  evaluateBranchChoice,
  evaluateChannelPlan,
  evaluateSafetyChecklist,
  evaluateSourceFreshness,
  evaluateTriageStage,
  resolveActiveBranch,
  selectPlainOrStandard,
  validateScenario,
} from './emergencyRelayGameService.js';
import { findEmergencyRelayScenario } from '../data/emergencyRelayScenarios/index.js';

describe('emergencyRelayGameService', () => {
  const floodScenario = findEmergencyRelayScenario('kamla-nagar-monsoon-flash-flood');

  it('flags unverified and stale (>180 days) rule sources clearly', () => {
    const verifiedFresh = evaluateSourceFreshness(
      {
        id: 'ok',
        title: 'Fresh Guide',
        jurisdiction: 'Test',
        sourceVersion: 'v1',
        effectiveDate: '2026-06-01',
        lastVerifiedOn: '2026-11-20',
        verified: true,
      },
      '2026-12-17'
    );
    expect(verifiedFresh.isVerified).toBe(true);
    expect(verifiedFresh.isStale).toBe(false);

    const staleSource = evaluateSourceFreshness(
      {
        id: 'old',
        title: 'Old Circular',
        jurisdiction: 'Test',
        sourceVersion: 'v0',
        effectiveDate: '2023-07-10',
        lastVerifiedOn: '2024-02-01',
        verified: true,
      },
      '2026-12-17'
    );
    expect(staleSource.isStale).toBe(true);
    expect(staleSource.ageDays).toBeGreaterThan(180);

    const unverifiedSource = evaluateSourceFreshness(
      {
        id: 'rumor',
        title: 'Rumor Forward',
        jurisdiction: 'Unverified',
        sourceVersion: 'UNVERIFIED',
        effectiveDate: '2026-07-04',
        lastVerifiedOn: '2026-07-04',
        verified: false,
      },
      '2026-12-17'
    );
    expect(unverifiedSource.isUnverified).toBe(true);
    expect(unverifiedSource.warning).toContain('Unverified');
  });

  it('rejects scenarios that omit synthetic: true or overclaim live alerts', () => {
    const invalid = {
      ...floodScenario,
      synthetic: false,
      simulationNotice: 'Live emergency broadcast sent immediately.',
    };
    const res = validateScenario(invalid);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('synthetic: true'))).toBe(true);
    expect(res.errors.some((e) => e.includes('overclaim'))).toBe(true);
  });

  it('blocks Aadhaar-like numbers, PAN, OTPs, passwords, UPI IDs, and JWTs in player notes', () => {
    expect(detectSensitiveInput('Normal calm note').hasSensitive).toBe(false);
    expect(detectSensitiveInput('Call 5544 3322 1100').matches[0].code).toBe('AADHAAR_LIKE');
    expect(detectSensitiveInput('PAN ABCDE1234F').matches[0].code).toBe('PAN_LIKE');
    expect(detectSensitiveInput('OTP: 482910').matches[0].code).toBe('OTP_OR_PIN');
    expect(detectSensitiveInput('password=hunter2').matches[0].code).toBe('PASSWORD_OR_SECRET');
    expect(detectSensitiveInput('send to citizen@okaxis').matches[0].code).toBe('FINANCIAL_OR_UPI');
    expect(
      detectSensitiveInput('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig123456').matches[0].code
    ).toBe('JWT_TOKEN');
  });

  it('deterministically evaluates triage, channel reach/clarity/timing, and branching', () => {
    const perfectTriage = {
      'triage-dam-water-advisory': 'verified_official',
      'triage-paid-pass-rumor': 'unverified_rumor',
      'triage-old-mill-notice': 'stale_bulletin',
    };
    const triageEval = evaluateTriageStage(floodScenario, perfectTriage, '2026-12-17');
    expect(triageEval.allAnswered).toBe(true);
    expect(triageEval.triageAccuracy).toBe(100);
    expect(triageEval.mistakeCount).toBe(0);

    const inclusivePlan = {
      selectedChannels: ['sms', 'audio', 'signage', 'community_network'],
      languageChoices: {
        sms: 'en-hi-bn',
        audio: 'hi-bn-spoken',
        signage: 'bilingual-icons',
        community_network: 'volunteer-brief-multilingual',
      },
      accessibilityChoices: {
        sms: 'sms-short-plain',
        audio: 'audio-slow-landmark',
        signage: 'sign-high-contrast-braille-arrow',
        community_network: 'community-door-knock-mobility',
      },
      timingId: 'verify_then_stagger',
    };

    const channelEval = evaluateChannelPlan(floodScenario, inclusivePlan);
    expect(channelEval.reachScore).toBe(100);
    expect(channelEval.clarityScore).toBe(100);
    expect(channelEval.timingScore).toBe(65);
    expect(channelEval.audienceCoverage.every((a) => a.reached)).toBe(true);

    const cleanBranch = resolveActiveBranch(
      floodScenario,
      { triageAnswers: perfectTriage, channelPlan: inclusivePlan },
      '2026-12-17'
    );
    expect(cleanBranch.branch.id).toBe('branch-clean-relay');

    // Triage mistake triggers rumor-surge branch
    const flawedBranch = resolveActiveBranch(
      floodScenario,
      {
        triageAnswers: {
          ...perfectTriage,
          'triage-paid-pass-rumor': 'verified_official',
        },
        channelPlan: inclusivePlan,
      },
      '2026-12-17'
    );
    expect(flawedBranch.branch.id).toBe('branch-rumor-surge');

    // Missing channel triggers channel-gap branch when triage was accurate
    const gapBranch = resolveActiveBranch(
      floodScenario,
      {
        triageAnswers: perfectTriage,
        channelPlan: { ...inclusivePlan, selectedChannels: ['sms', 'audio'] },
      },
      '2026-12-17'
    );
    expect(gapBranch.branch.id).toBe('branch-channel-gap');
  });

  it('computes deterministic debrief with non-determination framing and rule citations', () => {
    const session = {
      triageAnswers: {
        'triage-dam-water-advisory': 'verified_official',
        'triage-paid-pass-rumor': 'unverified_rumor',
        'triage-old-mill-notice': 'stale_bulletin',
      },
      channelPlan: {
        selectedChannels: ['sms', 'audio', 'signage', 'community_network'],
        languageChoices: {
          sms: 'en-hi-bn',
          audio: 'hi-bn-spoken',
          signage: 'bilingual-icons',
          community_network: 'volunteer-brief-multilingual',
        },
        accessibilityChoices: {
          sms: 'sms-short-plain',
          audio: 'audio-slow-landmark',
          signage: 'sign-high-contrast-braille-arrow',
          community_network: 'community-door-knock-mobility',
        },
        timingId: 'verify_then_stagger',
      },
      branchChoiceId: 'send-scheduled-accessibility-update',
      safetyChecks: {
        'chk-no-pii-otp': true,
        'chk-simulation-marker': true,
      },
    };

    const debriefA = computeRelayDebrief(floodScenario, session, '2026-12-17');
    const debriefB = computeRelayDebrief(floodScenario, session, '2026-12-17');

    expect(debriefA.metrics).toEqual(debriefB.metrics);
    expect(debriefA.metrics.overallPracticeIndex).toBeGreaterThanOrEqual(80);
    expect(debriefA.nonDeterminationNotice).toBe(GAME_DISCLAIMER);
    expect(debriefA.simulationNotice).toBe(SIMULATION_ONLY_BANNER);
    expect(debriefA.evidenceCitations.every((c) => Boolean(c.ruleSource))).toBe(true);
    expect(debriefA.sourceWarnings.length).toBeGreaterThanOrEqual(2);

    expect(evaluateBranchChoice(floodScenario, debriefA.branch, 'send-scheduled-accessibility-update')?.outcomeLabel).toContain('Inclusive');
    expect(evaluateSafetyChecklist(floodScenario, session.safetyChecks).allRequiredChecked).toBe(true);
    expect(selectPlainOrStandard('Standard text', 'Plain text', true)).toBe('Plain text');
    expect(selectPlainOrStandard('Standard text', 'Plain text', false)).toBe('Standard text');
  });
});
