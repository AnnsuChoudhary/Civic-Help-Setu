import { describe, expect, it, vi } from 'vitest';
import {
  PENSION_WORKSPACE_STORAGE_KEY,
  NOMINEE_PREPARATION_TASKS,
  addPaymentRecord,
  clearPensionWorkspace,
  classifyPayment,
  createDependencyRecord,
  createEmptyPensionWorkspace,
  createFollowUp,
  createNomineeCase,
  createPaymentRecord,
  exportPaymentCsv,
  exportPensionWorkspaceSummary,
  getDependencySummary,
  getNomineeProgress,
  getPaymentSummary,
  getUpcomingFollowUps,
  getWorkspaceOverview,
  loadPensionWorkspace,
  removeDependencyRecord,
  removePaymentRecord,
  savePensionWorkspace,
  toggleFollowUp,
  updateDependencyRecord,
  updateNomineeStage,
  updateNomineeTask,
  validateDependencyInput,
  validatePaymentInput,
  validateWorkspace
} from './pensionClaimWorkspaceService';

const fixedDate = new Date('2026-12-24T10:00:00.000Z');

function createMemoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((key) => values.has(key) ? values.get(key) : null),
    setItem: vi.fn((key, value) => values.set(key, value)),
    removeItem: vi.fn((key) => values.delete(key)),
    values
  };
}

describe('pension claim workspace domain service', () => {
  it('creates an empty versioned workspace', () => {
    expect(createEmptyPensionWorkspace()).toEqual({
      schemaVersion: 1,
      dependencies: [],
      nomineeCases: [],
      payments: [],
      followUps: [],
      updatedAt: null
    });
  });

  it('accepts a neutral dependency label and applies safe defaults', () => {
    const record = createDependencyRecord(
      { label: 'Family member A', relationship: 'Parent' },
      fixedDate
    );
    expect(record.label).toBe('Family member A');
    expect(record.relationship).toBe('Parent');
    expect(record.status).toBe('not-reviewed');
    expect(record.createdAt).toBe(fixedDate.toISOString());
  });

  it.each([
    ['', 'Enter a short display label.'],
    ['1234 5678 9012', 'This looks like sensitive personal information.'],
    ['ABCDE1234F', 'This looks like sensitive personal information.'],
    ['person@example.com', 'This looks like sensitive personal information.']
  ])('rejects unsafe dependency label %s', (label, message) => {
    expect(() => createDependencyRecord({ label, relationship: 'Parent' }, fixedDate))
      .toThrow(message);
  });

  it('rejects unsupported relationship and status values', () => {
    expect(validateDependencyInput({ label: 'Family member B', relationship: 'Unknown' }).valid).toBe(false);
    expect(() => createDependencyRecord({
      label: 'Family member B',
      relationship: 'Parent',
      status: 'approved-by-app'
    })).toThrow('Choose a valid preparation status.');
  });

  it('updates and removes a dependency without mutating the original array', () => {
    const record = createDependencyRecord({ label: 'Family member C', relationship: 'Child' }, fixedDate);
    const updated = updateDependencyRecord([record], record.id, { status: 'documents-to-check' }, fixedDate);
    expect(updated[0].status).toBe('documents-to-check');
    expect(record.status).toBe('not-reviewed');
    expect(removeDependencyRecord(updated, record.id)).toEqual([]);
  });

  it('summarises dependency statuses', () => {
    const records = [
      createDependencyRecord({ label: 'Member A', relationship: 'Parent' }, fixedDate),
      createDependencyRecord({ label: 'Member B', relationship: 'Child' }, fixedDate)
    ];
    expect(getDependencySummary(records)).toMatchObject({ total: 2, 'not-reviewed': 2, closed: 0 });
  });

  it('creates nominee cases with no personal identifiers', () => {
    const nominee = createNomineeCase({ label: 'Nomination review' }, fixedDate);
    expect(nominee.stage).toBe('not-started');
    expect(nominee.completedTasks).toEqual([]);
    expect(nominee.label).toBe('Nomination review');
  });

  it('tracks nominee preparation tasks and progress', () => {
    const nominee = createNomineeCase({ label: 'Nomination review' }, fixedDate);
    const first = NOMINEE_PREPARATION_TASKS[0].id;
    const second = NOMINEE_PREPARATION_TASKS[1].id;
    const updated = updateNomineeTask(nominee, first, true, fixedDate);
    const updatedAgain = updateNomineeTask(updated, second, true, fixedDate);
    expect(getNomineeProgress(updatedAgain)).toEqual({
      completed: 2,
      total: NOMINEE_PREPARATION_TASKS.length,
      percent: Math.round(200 / NOMINEE_PREPARATION_TASKS.length)
    });
    expect(updateNomineeTask(updatedAgain, first, false).completedTasks).not.toContain(first);
  });

  it('rejects unknown nominee task identifiers and invalid stages', () => {
    const nominee = createNomineeCase({ label: 'Nomination review' }, fixedDate);
    expect(() => updateNomineeTask(nominee, 'unknown-task', true)).toThrow('Unknown nominee preparation task.');
    expect(() => updateNomineeStage(nominee, 'approved')).toThrow('Choose a valid nominee case stage.');
    expect(updateNomineeStage(nominee, 'needs-follow-up', fixedDate).stage).toBe('needs-follow-up');
  });

  it('validates monthly payment values and decimal precision', () => {
    expect(validatePaymentInput({ month: '2026-12', expected: '12500', received: '12400.5' }).valid).toBe(true);
    expect(validatePaymentInput({ month: '2026-13', expected: 1, received: 1 }).valid).toBe(false);
    expect(validatePaymentInput({ month: '2026-12', expected: -1, received: 1 }).valid).toBe(false);
    expect(validatePaymentInput({ month: '2026-12', expected: 1.001, received: 1 }).valid).toBe(false);
  });

  it.each([
    [100, 100, 'matches-expectation'],
    [100, 75, 'short-credit'],
    [100, 125, 'excess-credit'],
    [100, 0, 'no-credit-recorded']
  ])('classifies expected %s and received %s', (expected, received, status) => {
    expect(classifyPayment(expected, received)).toBe(status);
  });

  it('adds payment records in descending month order and prevents duplicate months', () => {
    const december = createPaymentRecord({ month: '2026-12', expected: 100, received: 100 }, fixedDate);
    const records = addPaymentRecord([december], { month: '2027-01', expected: 100, received: 90 }, fixedDate);
    expect(records.map((record) => record.month)).toEqual(['2027-01', '2026-12']);
    expect(() => addPaymentRecord(records, { month: '2026-12', expected: 100, received: 100 })).toThrow('A comparison already exists for this month.');
  });

  it('summarises payment comparisons without changing their values', () => {
    const records = [
      createPaymentRecord({ month: '2026-11', expected: 100, received: 90 }, fixedDate),
      createPaymentRecord({ month: '2026-12', expected: 200, received: 200 }, fixedDate)
    ];
    expect(getPaymentSummary(records)).toMatchObject({ count: 2, expected: 300, observed: 290, variance: -10 });
  });

  it('removes payment comparisons immutably', () => {
    const record = createPaymentRecord({ month: '2026-12', expected: 10, received: 9 }, fixedDate);
    expect(removePaymentRecord([record], record.id)).toEqual([]);
  });

  it('creates and completes follow-ups', () => {
    const item = createFollowUp({ title: 'Ask the pension office', dueDate: '2026-12-25' }, fixedDate);
    expect(getUpcomingFollowUps([item], '2026-12-24')).toHaveLength(1);
    expect(toggleFollowUp([item], item.id, true, fixedDate)[0].completed).toBe(true);
    expect(getUpcomingFollowUps([item], '2026-12-26')).toHaveLength(1); // overdue items remain visible until completed
  });

  it('rejects follow-up titles containing sensitive data and invalid dates', () => {
    expect(() => createFollowUp({ title: 'Call 9876543210', dueDate: '2026-12-25' })).toThrow();
    expect(() => createFollowUp({ title: 'Call office', dueDate: 'tomorrow' })).toThrow('Choose a valid follow-up date.');
  });

  it('saves and loads a workspace through browser storage', () => {
    const storage = createMemoryStorage();
    const workspace = createEmptyPensionWorkspace();
    const result = savePensionWorkspace(workspace, storage, fixedDate);
    expect(result.saved).toBe(true);
    expect(storage.setItem).toHaveBeenCalledWith(PENSION_WORKSPACE_STORAGE_KEY, expect.any(String));
    expect(loadPensionWorkspace(storage).updatedAt).toBe(fixedDate.toISOString());
  });

  it('returns an empty workspace for malformed or inaccessible storage', () => {
    const malformed = createMemoryStorage({ [PENSION_WORKSPACE_STORAGE_KEY]: '{broken' });
    expect(loadPensionWorkspace(malformed).dependencies).toEqual([]);
    const inaccessible = { getItem: () => { throw new Error('blocked'); } };
    expect(loadPensionWorkspace(inaccessible)).toEqual(createEmptyPensionWorkspace());
  });

  it('clears the workspace storage key', () => {
    const storage = createMemoryStorage({ [PENSION_WORKSPACE_STORAGE_KEY]: '{}' });
    expect(clearPensionWorkspace(storage)).toBe(true);
    expect(storage.removeItem).toHaveBeenCalledWith(PENSION_WORKSPACE_STORAGE_KEY);
  });

  it('filters malformed and sensitive records when validating persisted state', () => {
    const safe = validateWorkspace({
      dependencies: [{ id: 'ok', label: 'Family member A' }, { id: 'bad', label: '1234 5678 9012' }, null],
      nomineeCases: [{ id: 'n1', label: 'Nominee preparation' }],
      payments: [{ id: 'p1', expected: 10, received: 9 }, { id: 'bad' }],
      followUps: [{ id: 'f1', title: 'Call authority' }, { id: 'f2', title: 'Call 9876543210' }]
    });
    expect(safe.dependencies).toHaveLength(1);
    expect(safe.nomineeCases).toHaveLength(1);
    expect(safe.payments).toHaveLength(1);
    expect(safe.followUps).toHaveLength(1);
  });

  it('exports CSV with quoted cells and stable headings', () => {
    const record = createPaymentRecord({ month: '2026-12', expected: 100, received: 95 }, fixedDate);
    const csv = exportPaymentCsv([record]);
    expect(csv).toContain('"Month","Expected INR","Observed INR","Difference INR","Review status"');
    expect(csv).toContain('"2026-12","100.00","95.00","-5.00"');
  });

  it('exports a human-readable preparation summary without claim assertions', () => {
    const workspace = createEmptyPensionWorkspace();
    const output = exportPensionWorkspaceSummary(workspace);
    expect(output).toContain('preparation summary');
    expect(output).toContain('not an official pension record');
    expect(output).not.toContain('claim submitted');
  });

  it('provides an aggregate workspace overview', () => {
    const workspace = createEmptyPensionWorkspace();
    workspace.dependencies.push(createDependencyRecord({ label: 'Family member A', relationship: 'Parent' }, fixedDate));
    workspace.nomineeCases.push(createNomineeCase({ label: 'Nominee preparation' }, fixedDate));
    workspace.payments.push(createPaymentRecord({ month: '2026-12', expected: 100, received: 90 }, fixedDate));
    workspace.followUps.push(createFollowUp({ title: 'Contact authority', dueDate: '2026-12-25' }, fixedDate));
    expect(getWorkspaceOverview(workspace)).toMatchObject({
      dependencyCount: 1,
      nomineeCases: 1,
      paymentComparisons: 1,
      paymentVariance: -10,
      openFollowUps: 1
    });
  });
});
