import { hasForbiddenPensionPII } from './jeevanPramaanReadinessService';

export const PENSION_WORKSPACE_STORAGE_KEY = 'civic-help-setu:pension-claim-workspace:v1';
export const PENSION_WORKSPACE_SCHEMA_VERSION = 1;

export const DEPENDENCY_STATUSES = Object.freeze([
  'not-reviewed', 'documents-to-check', 'ready-to-discuss', 'referred-to-authority', 'closed'
]);
export const DEPENDENCY_RELATIONSHIPS = Object.freeze([
  'Spouse', 'Child', 'Parent', 'Other family member'
]);
export const NOMINEE_STAGES = Object.freeze([
  'not-started', 'instructions-reviewed', 'form-prepared', 'submitted-by-user',
  'acknowledgement-retained', 'authority-confirmed', 'needs-follow-up'
]);
export const PAYMENT_STATUSES = Object.freeze([
  'unreviewed', 'matches-expectation', 'short-credit', 'excess-credit', 'no-credit-recorded', 'query-raised', 'resolved'
]);

export const NOMINEE_PREPARATION_TASKS = Object.freeze([
  { id: 'rules', title: 'Confirm the applicable nomination rules', detail: 'Check the current instructions published by the pension disbursing authority.', category: 'authority' },
  { id: 'form', title: 'Locate the current official nomination form', detail: 'Use the authority portal or ask the authorised office for the latest version.', category: 'form' },
  { id: 'eligibility', title: 'Review who may be nominated', detail: 'Do not infer eligibility from this checklist; the authority decides under its rules.', category: 'eligibility' },
  { id: 'witness', title: 'Check witness and attestation requirements', detail: 'Confirm whether witnesses, signatures or attestations are required for this case.', category: 'form' },
  { id: 'documents', title: 'Prepare the document checklist offline', detail: 'Keep original identity and banking documents outside this application.', category: 'privacy' },
  { id: 'submit', title: 'Submit through an authorised channel', detail: 'This workspace does not submit forms or contact the authority.', category: 'submission' },
  { id: 'receipt', title: 'Retain the official acknowledgement', detail: 'Store acknowledgement details securely outside this workspace.', category: 'evidence' },
  { id: 'confirm', title: 'Confirm that the authority recorded the update', detail: 'Use the authority channel to verify the final recorded nomination.', category: 'follow-up' },
  { id: 'review', title: 'Review the nomination after a relevant life event', detail: 'Ask the authority whether a new nomination or supporting action is required.', category: 'maintenance' }
]);

const EMPTY_WORKSPACE = Object.freeze({
  schemaVersion: PENSION_WORKSPACE_SCHEMA_VERSION,
  dependencies: [],
  nomineeCases: [],
  payments: [],
  followUps: [],
  updatedAt: null
});

const asText = (value, max = 120) => String(value ?? '').trim().slice(0, max);
const isDate = (value) => {
  const match = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(String(value || ''));
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
};
const getDefaultStorage = () => {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
};

export function createWorkspaceId(prefix = 'pension') {
  const random = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`;
}

export function createEmptyPensionWorkspace() {
  return {
    schemaVersion: PENSION_WORKSPACE_SCHEMA_VERSION,
    dependencies: [],
    nomineeCases: [],
    payments: [],
    followUps: [],
    updatedAt: null
  };
}

export function validateDisplayLabel(value) {
  const label = asText(value, 60);
  if (!label) return { valid: false, reason: 'Enter a short display label.' };
  if (hasForbiddenPensionPII(label)) {
    return { valid: false, reason: 'This looks like sensitive personal information. Use a neutral label such as “Family member A”.' };
  }
  if (/[<>\u0000-\u001f]/.test(label)) {
    return { valid: false, reason: 'The label contains unsupported characters.' };
  }
  return { valid: true, value: label };
}

export function validateDependencyInput(input = {}) {
  const label = validateDisplayLabel(input.label);
  if (!label.valid) return label;
  if (!DEPENDENCY_RELATIONSHIPS.includes(input.relationship)) {
    return { valid: false, reason: 'Choose a relationship from the available list.' };
  }
  if (!DEPENDENCY_STATUSES.includes(input.status || 'not-reviewed')) {
    return { valid: false, reason: 'Choose a valid preparation status.' };
  }
  return { valid: true, value: { label: label.value, relationship: input.relationship, status: input.status || 'not-reviewed', notes: '' } };
}

export function createDependencyRecord(input, now = new Date()) {
  const checked = validateDependencyInput(input);
  if (!checked.valid) throw new Error(checked.reason);
  return {
    id: createWorkspaceId('dependency'),
    ...checked.value,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  };
}

export function updateDependencyRecord(records, id, patch, now = new Date()) {
  if (!DEPENDENCY_STATUSES.includes(patch.status)) throw new Error('Invalid dependency preparation status.');
  return records.map((record) => record.id === id
    ? { ...record, status: patch.status, updatedAt: now.toISOString() }
    : record);
}

export function removeDependencyRecord(records, id) {
  return records.filter((record) => record.id !== id);
}

export function getDependencySummary(records = []) {
  return DEPENDENCY_STATUSES.reduce((summary, status) => {
    summary[status] = records.filter((record) => record.status === status).length;
    return summary;
  }, { total: records.length });
}

export function createNomineeCase(input = {}, now = new Date()) {
  const label = validateDisplayLabel(input.label || 'Nominee update');
  if (!label.valid) throw new Error(label.reason);
  return {
    id: createWorkspaceId('nominee'),
    label: label.value,
    stage: 'not-started',
    completedTasks: [],
    nextReviewDate: '',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  };
}

export function updateNomineeTask(nomineeCase, taskId, completed, now = new Date()) {
  if (!NOMINEE_PREPARATION_TASKS.some((task) => task.id === taskId)) {
    throw new Error('Unknown nominee preparation task.');
  }
  const completedTasks = new Set(nomineeCase.completedTasks || []);
  if (completed) completedTasks.add(taskId);
  else completedTasks.delete(taskId);
  return {
    ...nomineeCase,
    completedTasks: [...completedTasks],
    updatedAt: now.toISOString()
  };
}

export function updateNomineeStage(nomineeCase, stage, now = new Date()) {
  if (!NOMINEE_STAGES.includes(stage)) throw new Error('Choose a valid nominee case stage.');
  return { ...nomineeCase, stage, updatedAt: now.toISOString() };
}

export function getNomineeProgress(nomineeCase) {
  const completed = (nomineeCase.completedTasks || []).filter((id) =>
    NOMINEE_PREPARATION_TASKS.some((task) => task.id === id)
  ).length;
  return {
    completed,
    total: NOMINEE_PREPARATION_TASKS.length,
    percent: Math.round((completed / NOMINEE_PREPARATION_TASKS.length) * 100)
  };
}

export function validatePaymentInput(input = {}) {
  if (!isDate(`${input.month}-01`)) return { valid: false, reason: 'Choose a valid payment month.' };
  const expected = Number(input.expected);
  const received = Number(input.received);
  if (!Number.isFinite(expected) || expected < 0 || expected > 100000000) {
    return { valid: false, reason: 'Expected amount must be a valid non-negative number.' };
  }
  if (!Number.isFinite(received) || received < 0 || received > 100000000) {
    return { valid: false, reason: 'Observed amount must be a valid non-negative number.' };
  }
  if (Math.round(expected * 100) !== expected * 100 || Math.round(received * 100) !== received * 100) {
    return { valid: false, reason: 'Amounts may contain no more than two decimal places.' };
  }
  return { valid: true, value: { month: input.month, expected, received } };
}

export function classifyPayment(expected, received) {
  if (received === 0 && expected > 0) return 'no-credit-recorded';
  if (received < expected) return 'short-credit';
  if (received > expected) return 'excess-credit';
  return 'matches-expectation';
}

export function createPaymentRecord(input, now = new Date()) {
  const checked = validatePaymentInput(input);
  if (!checked.valid) throw new Error(checked.reason);
  return {
    id: createWorkspaceId('payment'),
    ...checked.value,
    variance: Number((checked.value.received - checked.value.expected).toFixed(2)),
    status: classifyPayment(checked.value.expected, checked.value.received),
    note: '',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  };
}

export function addPaymentRecord(records, input, now = new Date()) {
  const created = createPaymentRecord(input, now);
  if (records.some((record) => record.month === created.month)) {
    throw new Error('A comparison already exists for this month. Edit or remove it before adding another.');
  }
  return [created, ...records].sort((a, b) => b.month.localeCompare(a.month));
}

export function updatePaymentStatus(records, id, status, now = new Date()) {
  if (!PAYMENT_STATUSES.includes(status)) throw new Error('Invalid payment review status.');
  return records.map((record) => record.id === id
    ? { ...record, status, updatedAt: now.toISOString() }
    : record);
}

export function removePaymentRecord(records, id) {
  return records.filter((record) => record.id !== id);
}

export function getPaymentSummary(records = []) {
  return records.reduce((summary, record) => {
    summary.expected += record.expected;
    summary.observed += record.received;
    summary.variance += record.variance;
    summary[record.status] = (summary[record.status] || 0) + 1;
    return summary;
  }, { count: records.length, expected: 0, observed: 0, variance: 0 });
}

export function createFollowUp(input = {}, now = new Date()) {
  const title = asText(input.title, 90);
  if (!title || hasForbiddenPensionPII(title)) throw new Error('Enter a short non-sensitive follow-up title.');
  if (!isDate(input.dueDate)) throw new Error('Choose a valid follow-up date.');
  return {
    id: createWorkspaceId('followup'),
    title,
    dueDate: input.dueDate,
    category: asText(input.category || 'general', 30),
    completed: false,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  };
}

export function toggleFollowUp(records, id, completed, now = new Date()) {
  return records.map((item) => item.id === id
    ? { ...item, completed: Boolean(completed), updatedAt: now.toISOString() }
    : item);
}

export function getUpcomingFollowUps(records = []) {
  return records
    .filter((item) => !item.completed)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function validateWorkspace(workspace) {
  if (!workspace || typeof workspace !== 'object') return createEmptyPensionWorkspace();
  const safeArray = (value) => Array.isArray(value) ? value : [];
  return {
    schemaVersion: PENSION_WORKSPACE_SCHEMA_VERSION,
    dependencies: safeArray(workspace.dependencies).filter((item) => item && typeof item.id === 'string' && !hasForbiddenPensionPII(item.label)),
    nomineeCases: safeArray(workspace.nomineeCases).filter((item) => item && typeof item.id === 'string' && !hasForbiddenPensionPII(item.label)),
    payments: safeArray(workspace.payments).filter((item) => item && typeof item.id === 'string' && Number.isFinite(item.expected) && Number.isFinite(item.received)),
    followUps: safeArray(workspace.followUps).filter((item) => item && typeof item.id === 'string' && !hasForbiddenPensionPII(item.title)),
    updatedAt: typeof workspace.updatedAt === 'string' ? workspace.updatedAt : null
  };
}

export function loadPensionWorkspace(storage = getDefaultStorage()) {
  try {
    const raw = storage?.getItem(PENSION_WORKSPACE_STORAGE_KEY);
    if (!raw) return createEmptyPensionWorkspace();
    return validateWorkspace(JSON.parse(raw));
  } catch {
    return createEmptyPensionWorkspace();
  }
}

export function savePensionWorkspace(workspace, storage = getDefaultStorage(), now = new Date()) {
  const safe = validateWorkspace({ ...workspace, updatedAt: now.toISOString() });
  try {
    storage?.setItem(PENSION_WORKSPACE_STORAGE_KEY, JSON.stringify(safe));
    return { saved: true, workspace: safe };
  } catch {
    return { saved: false, workspace: safe, reason: 'Local browser storage is unavailable or full.' };
  }
}

export function clearPensionWorkspace(storage = getDefaultStorage()) {
  try {
    storage?.removeItem(PENSION_WORKSPACE_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

function csvCell(value) {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

export function exportPaymentCsv(records = []) {
  const rows = [
    ['Month', 'Expected INR', 'Observed INR', 'Difference INR', 'Review status'],
    ...records.map((record) => [record.month, record.expected.toFixed(2), record.received.toFixed(2), record.variance.toFixed(2), record.status])
  ];
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function exportPensionWorkspaceSummary(workspace) {
  const safe = validateWorkspace(workspace);
  const lines = [
    'Civic Help Setu — Pension preparation summary',
    `Generated: ${new Date().toISOString()}`,
    '',
    'PRIVACY: This summary contains only locally entered display labels and amount comparisons.',
    'It is not an official pension record, claim, nominee update, or bank statement.',
    '',
    `Dependency preparation records: ${safe.dependencies.length}`,
    ...safe.dependencies.map((item) => `- ${item.label} | ${item.relationship} | ${item.status}`),
    '',
    `Nominee preparation cases: ${safe.nomineeCases.length}`,
    ...safe.nomineeCases.map((item) => `- ${item.label} | ${item.stage} | ${getNomineeProgress(item).percent}% tasks checked`),
    '',
    `Payment comparisons: ${safe.payments.length}`,
    ...safe.payments.map((item) => `- ${item.month} | expected ₹${item.expected.toFixed(2)} | observed ₹${item.received.toFixed(2)} | difference ₹${item.variance.toFixed(2)} | ${item.status}`),
    '',
    `Open follow-ups: ${safe.followUps.filter((item) => !item.completed).length}`,
    ...safe.followUps.filter((item) => !item.completed).map((item) => `- ${item.dueDate} | ${item.title}`)
  ];
  return lines.join('\n');
}

export function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof Blob === 'undefined') {
    return { downloaded: false, reason: 'File downloads are unavailable in this environment.' };
  }
  const blobUrl = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = filename;
  anchor.hidden = true;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(blobUrl);
  return { downloaded: true };
}

export function getWorkspaceOverview(workspace) {
  const safe = validateWorkspace(workspace);
  const payment = getPaymentSummary(safe.payments);
  const nomineeProgress = safe.nomineeCases.map(getNomineeProgress);
  const tasksTotal = nomineeProgress.reduce((sum, item) => sum + item.total, 0);
  const tasksDone = nomineeProgress.reduce((sum, item) => sum + item.completed, 0);
  return {
    dependencyCount: safe.dependencies.length,
    nomineeCases: safe.nomineeCases.length,
    nomineeTasksDone: tasksDone,
    nomineeTasksTotal: tasksTotal,
    nomineeProgress: tasksTotal ? Math.round((tasksDone / tasksTotal) * 100) : 0,
    paymentComparisons: payment.count,
    paymentVariance: Number(payment.variance.toFixed(2)),
    openFollowUps: safe.followUps.filter((item) => !item.completed).length
  };
}
