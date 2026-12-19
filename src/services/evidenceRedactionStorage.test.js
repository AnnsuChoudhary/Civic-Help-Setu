import { describe, it, expect, beforeEach } from 'vitest';
import { EVIDENCE_REDACTION_SCENARIOS } from '../data/evidenceRedactionScenarios';
import {
  createSessionState,
  setSegmentAction,
} from './evidenceRedactionService';
import {
  clearAllPuzzleProgress,
  EVIDENCE_REDACTION_STORAGE_KEY,
  getStorageConsent,
  listSavedPuzzleProgress,
  loadPuzzleProgress,
  resetPuzzleProgress,
  savePuzzleProgress,
  setStorageConsent,
} from './evidenceRedactionStorage';
import { inspectStorageWrite } from './sensitiveStorageGuardService';

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

const scenarioA = EVIDENCE_REDACTION_SCENARIOS[0];
const scenarioB = EVIDENCE_REDACTION_SCENARIOS[1];

describe('evidenceRedactionStorage', () => {
  let storage;

  beforeEach(() => {
    storage = makeMemoryStorage();
  });

  it('requires explicit opt-in consent before writing progress', () => {
    expect(getStorageConsent(storage, 'guest')).toBe(false);
    const session = createSessionState(scenarioA);
    const attempt = savePuzzleProgress(scenarioA.slug, session, { storage, actorId: 'guest' });
    expect(attempt.saved).toBe(false);
    expect(attempt.reason).toBe('consent_required');

    const loadNoConsent = loadPuzzleProgress(scenarioA, { storage, actorId: 'guest' });
    expect(loadNoConsent.status).toBe('no_consent');
  });

  it('saves, resumes, isolates by actor, and resets or purges cleanly', () => {
    setStorageConsent(true, storage, 'citizen-1');
    expect(getStorageConsent(storage, 'citizen-1')).toBe(true);
    expect(getStorageConsent(storage, 'citizen-2')).toBe(false);

    let session = createSessionState(scenarioA);
    session = setSegmentAction(session, 'seg-complainant-contact', 'redact');
    const saved = savePuzzleProgress(scenarioA.slug, session, { storage, actorId: 'citizen-1' });
    expect(saved.saved).toBe(true);

    const loaded = loadPuzzleProgress(scenarioA, { storage, actorId: 'citizen-1' });
    expect(loaded.status).toBe('ok');
    expect(loaded.session.segmentActions['seg-complainant-contact']).toBe('redact');

    const listed = listSavedPuzzleProgress([scenarioA, scenarioB], { storage, actorId: 'citizen-1' });
    expect(Object.keys(listed)).toEqual([scenarioA.slug]);

    expect(resetPuzzleProgress(scenarioA.slug, { storage, actorId: 'citizen-1' })).toBe(true);
    expect(loadPuzzleProgress(scenarioA, { storage, actorId: 'citizen-1' }).status).toBe('empty');

    expect(clearAllPuzzleProgress({ storage, actorId: 'citizen-1' })).toBe(true);
    expect(storage.getItem(EVIDENCE_REDACTION_STORAGE_KEY)).toBeNull();
  });

  it('recovers gracefully from corrupted storage JSON and enforces LeakGuard allowlist', () => {
    storage.setItem(EVIDENCE_REDACTION_STORAGE_KEY, '{not-valid-json');
    expect(getStorageConsent(storage, 'guest')).toBe(false);

    const leakCheck = inspectStorageWrite(
      EVIDENCE_REDACTION_STORAGE_KEY,
      { note: 'Aadhaar 1111 2222 3333' },
      'localStorage'
    );
    expect(leakCheck.allowed).toBe(false);
    expect(leakCheck.patternMatched).toBe('AADHAAR_NUMBER');
  });
});
