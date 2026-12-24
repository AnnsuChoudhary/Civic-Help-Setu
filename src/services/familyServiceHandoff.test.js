import { describe, expect, it } from 'vitest';
import { handoffRules, handoffSources } from '../data/familyServiceHandoff.js';
import {
  addHandoffCorrection, addHandoffEvent, buildFamilyGraph, conflictingRules,
  handoffSummary, initialHandoff, removeHandoffEvent, sourceFreshness,
} from './familyServiceHandoff.js';
import {
  clearMigrantPortabilityState, loadMigrantPortabilityState,
  saveMigrantPortabilityState, setMigrantPortabilityStorageConsent,
} from './migrantWelfarePortabilityStorage.js';

const today = '2026-12-24';
const corridor = { origin: 'Odisha', destination: 'Maharashtra', service: 'ration' };
const event = { ...corridor, member: 'dependant', type: 'response', date: today, reference: 'A12' };

describe('family service handoff', () => {
  it('separates programme similarity, conditional access and unknown state pathways', () => {
    const graph = buildFamilyGraph({ ...corridor, today });
    expect(graph.status).toBe('conditional');
    expect(graph.nodes.map(n => n.state)).toEqual(['Odisha', 'Maharashtra']);
    expect(graph.nodes[0].officeSource).toBe('odFood');
    expect(graph.sourceIds).toContain('tpds2015');
    expect(buildFamilyGraph({ ...corridor, service: 'board', today }).status).toBe('unknown');
    expect(buildFamilyGraph({ ...corridor, destination: 'Unknown', today }).status).toBe('incomplete');
    expect(buildFamilyGraph({ ...corridor, destination: 'Odisha', today }).status).toBe('sameState');
  });

  it('flags conflicts, respects effective dates and skips superseded rules', () => {
    const base = handoffRules[0];
    const contrary = { ...base, id: 'test', mode: 'notPortable', effective: '2026-01-01' };
    expect(conflictingRules([base, contrary])).toHaveLength(2);
    expect(buildFamilyGraph({ ...corridor, today, rules: [base, contrary] }).status).toBe('review');
    expect(buildFamilyGraph({ ...corridor, today, rules: [base, { ...contrary, effective: '2027-01-01' }] }).status).toBe('conditional');
    expect(buildFamilyGraph({ ...corridor, today, rules: [base, { ...base, id: 'new', supersedes: [base.id] }] }).conflicts).toEqual([]);
  });

  it('handles stale, missing and future source dates and local corrections', () => {
    expect(sourceFreshness({ checked: '2026-06-26' }, today)).toBe('stale');
    expect(sourceFreshness({ checked: '2026-06-27' }, today)).toBe('recent');
    expect(sourceFreshness({ checked: '2027-01-01' }, today)).toBe('unknown');
    expect(sourceFreshness({}, today)).toBe('unknown');
    const result = addHandoffCorrection(initialHandoff(), { ...corridor, source: 'tpds2015', reason: 'contradiction', date: today });
    expect(result.ok).toBe(true);
    expect(buildFamilyGraph({ ...corridor, today, corrections: result.state.corrections }).status).toBe('review');
    expect(buildFamilyGraph({ ...corridor, service: 'pmjay', today, corrections: result.state.corrections }).status).toBe('conditional');
  });

  it('validates events and records source revisions when resuming', () => {
    const state = initialHandoff(null, handoffSources, today);
    expect(addHandoffEvent(state, { ...event, reference: '123456789012' }).ok).toBe(false);
    expect(addHandoffEvent(state, { ...event, date: '2026-02-30' }).ok).toBe(false);
    const updated = addHandoffEvent(state, { ...event, extra: 'discard' }).state;
    expect(updated.events[0]).toEqual(event);
    const corrected = removeHandoffEvent(updated, updated.events[0], today);
    expect(corrected.state.events).toEqual([]);
    expect(corrected.state.eventCorrections[0]).toMatchObject({ date: today, correctedOn: today });
    expect(corrected.state.eventCorrections[0]).not.toHaveProperty('reference');
    const sources = { ...handoffSources, tpds2015: { ...handoffSources.tpds2015, revision: 'new' } };
    const resumed = initialHandoff(updated, sources, today);
    expect(resumed.changes).toHaveLength(1);
    expect(resumed.changes[0].source).toBe('tpds2015');
    expect(handoffSummary({ ...corridor, state: updated, today }).events).toEqual([event]);
  });

  it('persists only with consent, scopes workspaces and deletes on withdrawal', () => {
    const data = new Map();
    const storage = { getItem: k => data.get(k) || null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
    const familyHandoff = addHandoffEvent(initialHandoff(), event).state;
    const workspace = { ...corridor, originState: corridor.origin, destinationState: corridor.destination, familyHandoff };
    const options = { storage, actorId: 'one' };
    expect(saveMigrantPortabilityState(workspace, options).saved).toBe(false);
    setMigrantPortabilityStorageConsent(true, storage, 'one');
    expect(saveMigrantPortabilityState(workspace, options).saved).toBe(true);
    expect(loadMigrantPortabilityState(options).familyHandoff.events).toEqual([event]);
    expect(loadMigrantPortabilityState({ storage, actorId: 'two' })).toBeNull();
    clearMigrantPortabilityState(options);
    expect(loadMigrantPortabilityState(options)).toBeNull();
  });
});
