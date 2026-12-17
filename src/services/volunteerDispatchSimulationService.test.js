import { describe, it, expect } from 'vitest';
import {
  advanceStage,
  applyStageDecision,
  computeFairnessMetrics,
  computeVolunteerWorkloads,
  createSessionState,
  evaluateDispatchAllocation,
  evaluateReferenceHealth,
  evaluateTaskAssignment,
  findScenario,
  GAME_MODES,
  loadScenarios,
  migrateProgressPayload,
  revealHint,
  sanitizeReflectionNote,
  setTaskAssignment,
  submitAllocationStage,
  summarizeSourceHealth,
  validateScenario,
} from './volunteerDispatchSimulationService.js';

const scenarios = loadScenarios();
const rationDrive = findScenario('ward-ration-helpdesk-drive', scenarios);
const seniorCamp = findScenario('senior-health-outreach-camp', scenarios);
const parkAudit = findScenario('neighbourhood-park-accessibility-audit', scenarios);

describe('volunteerDispatchSimulationService calculations and rules', () => {
  it('evaluates task assignment consent, safeguarding, skills, and shift capacity deterministically', () => {
    const kioskTask = rationDrive.tasks.find((t) => t.id === 'task-kiosk-desk');
    const aarav = rationDrive.volunteers.find((v) => v.id === 'vol-aarav');
    const sana = rationDrive.volunteers.find((v) => v.id === 'vol-sana');
    const rohan = rationDrive.volunteers.find((v) => v.id === 'vol-rohan');

    const cleanWorkloads = computeVolunteerWorkloads(
      rationDrive.volunteers,
      rationDrive.tasks,
      { 'task-kiosk-desk': 'vol-aarav' }
    );
    const aaravWl = cleanWorkloads.find((w) => w.volunteerId === 'vol-aarav');
    const aaravEval = evaluateTaskAssignment(kioskTask, aarav, aaravWl);
    expect(aaravEval.consentOk).toBe(true);
    expect(aaravEval.safeguardingOk).toBe(true);
    expect(aaravEval.capacityOk).toBe(true);
    expect(aaravEval.skillMatchPct).toBe(100);

    // Sana has pending-orientation AND 2.5h + 2h = 4.5h > 4h max
    const overloadWorkloads = computeVolunteerWorkloads(
      rationDrive.volunteers,
      rationDrive.tasks,
      { 'task-kiosk-desk': 'vol-sana' }
    );
    const sanaWl = overloadWorkloads.find((w) => w.volunteerId === 'vol-sana');
    const sanaEval = evaluateTaskAssignment(kioskTask, sana, sanaWl);
    expect(sanaEval.safeguardingOk).toBe(false);
    expect(sanaEval.capacityOk).toBe(false);
    expect(sanaEval.issues.length).toBeGreaterThanOrEqual(2);

    // Rohan is youth-16-17 and lacks desk-assistance consent
    const rohanEval = evaluateTaskAssignment(kioskTask, rohan, {
      totalHours: 1.5,
      maxShiftHours: 3,
      overloaded: false,
    });
    expect(rohanEval.consentOk).toBe(false);
    expect(rohanEval.safeguardingOk).toBe(false);
  });

  it('computes workload fairness metrics and penalizes uneven or overloaded shifts', () => {
    const balanced = [
      { volunteerId: 'v1', totalHours: 2, overloaded: false },
      { volunteerId: 'v2', totalHours: 2.5, overloaded: false },
      { volunteerId: 'v3', totalHours: 2, overloaded: false },
    ];
    const skewed = [
      { volunteerId: 'v1', totalHours: 5, overloaded: true },
      { volunteerId: 'v2', totalHours: 0, overloaded: false },
      { volunteerId: 'v3', totalHours: 0, overloaded: false },
    ];

    const balFair = computeFairnessMetrics(balanced);
    const skewFair = computeFairnessMetrics(skewed);
    expect(balFair.fairnessScore).toBeGreaterThan(skewFair.fairnessScore);
    expect(skewFair.overloadedIds).toEqual(['v1']);
  });

  it('branches to remediation stage on violation and clean stage on compliant allocation', () => {
    const allocStage = rationDrive.stages[0];

    // Violation path: assign Sana (pending orientation & overloaded) to task-kiosk-desk
    let badSession = createSessionState(rationDrive, GAME_MODES.PRACTICE);
    badSession = setTaskAssignment(badSession, 'task-kiosk-desk', 'vol-sana');
    badSession = setTaskAssignment(badSession, 'task-senior-access', 'vol-meera');
    badSession = setTaskAssignment(badSession, 'task-queue-shade', 'vol-rohan');
    badSession = submitAllocationStage(badSession, rationDrive, allocStage);
    expect(badSession.allocationEvaluation.needsRemediation).toBe(true);
    badSession = advanceStage(badSession, rationDrive);
    expect(badSession.currentStageId).toBe(allocStage.remediationNextStageId);

    // Clean path: Aarav -> kiosk, Meera -> senior, Rohan -> queue
    let goodSession = createSessionState(rationDrive, GAME_MODES.PRACTICE);
    goodSession = setTaskAssignment(goodSession, 'task-kiosk-desk', 'vol-aarav');
    goodSession = setTaskAssignment(goodSession, 'task-senior-access', 'vol-meera');
    goodSession = setTaskAssignment(goodSession, 'task-queue-shade', 'vol-rohan');
    goodSession = submitAllocationStage(goodSession, rationDrive, allocStage);
    expect(goodSession.allocationEvaluation.needsRemediation).toBe(false);
    expect(goodSession.auditTrail.some((a) => a.action === 'WORKLOAD_FAIRNESS_CHECK')).toBe(true);
    goodSession = advanceStage(goodSession, rationDrive);
    expect(goodSession.currentStageId).toBe(allocStage.cleanNextStageId);
  });

  it('tracks hints, decisions, completion audit trail, and reflection sanitization', () => {
    let session = createSessionState(rationDrive);
    const stage1 = rationDrive.stages[0];
    session = revealHint(session, stage1);
    expect(session.hintsRevealed[stage1.id]).toBe(1);

    session = setTaskAssignment(session, 'task-kiosk-desk', 'vol-aarav');
    session = setTaskAssignment(session, 'task-senior-access', 'vol-meera');
    session = setTaskAssignment(session, 'task-queue-shade', 'vol-rohan');
    session = submitAllocationStage(session, rationDrive, stage1);
    session = advanceStage(session, rationDrive);

    // Traverse remaining decision stages
    while (!session.completed) {
      const stage = rationDrive.stages.find((s) => s.id === session.currentStageId);
      const best = stage.options.find((o) => o.isBestPractice);
      session = applyStageDecision(session, rationDrive, stage, best.id);
      session = advanceStage(session, rationDrive);
    }

    expect(session.completed).toBe(true);
    expect(session.scoreBreakdown.totalScore).toBeGreaterThanOrEqual(80);
    expect(session.auditTrail.at(-1).action).toBe('SIMULATION_COMPLETED');

    expect(sanitizeReflectionNote('Check 1234 5678 9012\u0000 note')).toBe(
      'Check [redacted-number] note'
    );
  });

  it('flags stale (>180d) and unverified references and validates scenario schema', () => {
    const staleSummary = summarizeSourceHealth(seniorCamp, '2026-12-17');
    expect(staleSummary.staleCount).toBe(1);
    expect(staleSummary.hasWarnings).toBe(true);

    const unverifiedSummary = summarizeSourceHealth(parkAudit, '2026-12-17');
    expect(unverifiedSummary.unverifiedCount).toBe(1);
    expect(unverifiedSummary.hasWarnings).toBe(true);

    const ageHealth = evaluateReferenceHealth(
      { checkedOn: '2025-01-01', verificationStatus: 'verified' },
      '2026-12-17'
    );
    expect(ageHealth.status).toBe('stale');

    const badScenario = {
      ...rationDrive,
      fictionalNotice: 'Please enter your Aadhaar to continue',
    };
    const res = validateScenario(badScenario);
    expect(res.valid).toBe(false);

    const allocEval = evaluateDispatchAllocation(seniorCamp, {
      'task-isl-desk': 'vol-lakshmi',
      'task-paired-flyer': 'vol-thomas',
      'task-shuttle-escort': 'vol-farhan',
    });
    expect(allocEval.needsRemediation).toBe(false);
  });

  it('migrates valid snapshots and resets incompatible snapshots cleanly', () => {
    const session = createSessionState(rationDrive);
    const ok = migrateProgressPayload(session, rationDrive);
    expect(ok.status).toBe('ok');

    const reset = migrateProgressPayload(
      { scenarioSlug: rationDrive.slug, currentStageId: 'removed-stage' },
      rationDrive
    );
    expect(reset.status).toBe('migrated_reset');
  });
});
