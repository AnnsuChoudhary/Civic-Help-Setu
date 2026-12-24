import { INDIAN_STATES_AND_UTS } from '../data/migrantWelfarePortabilityData.js';
import { HANDOFF_SCHEMA_VERSION, correctionReasons, eventTypes, handoffRules, handoffServices, handoffSources, handoffSteps, stateOffices } from '../data/familyServiceHandoff.js';

const members = ['household', 'adult', 'dependant'];
const day = 86400000;
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

export function sourceFreshness(source, today) {
  if (!source || !validDate(source.checked) || !validDate(today)) return 'unknown';
  const age = (Date.parse(today) - Date.parse(source.checked)) / day;
  return age < 0 ? 'unknown' : age > 180 ? 'stale' : 'recent';
}

export function conflictingRules(rules) {
  const groups = new Map();
  for (const rule of rules) {
    if (rule.mode === 'context') continue;
    const key = [rule.service, rule.layer, rule.jurisdiction].join('|');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(rule);
  }
  return [...groups.values()].filter(group => new Set(group.map(r => r.mode)).size > 1).flat();
}

export function buildFamilyGraph({ origin, destination, service, today = new Date().toISOString().slice(0, 10), rules = handoffRules, corrections = [] }) {
  if (!INDIAN_STATES_AND_UTS.includes(origin) || !INDIAN_STATES_AND_UTS.includes(destination) ||
      !Object.hasOwn(handoffServices, service)) return { status: 'incomplete', nodes: [], edges: [] };
  const definition = handoffServices[service];
  const relevant = rules.filter(r => r.service === service &&
    ((r.layer === 'central' && r.jurisdiction === 'India') ||
      (r.layer === 'state' && [origin, destination].includes(r.jurisdiction))));
  const active = relevant.filter(r => (!r.effective || (validDate(r.effective) && r.effective <= today)) &&
    (!r.end || (validDate(r.end) && r.end >= today)) && !relevant.some(next =>
      next.supersedes?.includes(r.id) && (!next.effective || next.effective <= today)));
  const conflicts = conflictingRules(active);
  const referenced = relevant.flatMap(r => [...(r.sourceIds || []), ...(r.reuseSources || [])]);
  const sourceIds = [...new Set([...definition.centralSources, ...referenced,
    stateOffices[origin]?.[service], stateOffices[destination]?.[service]].filter(id => handoffSources[id]))];
  const needsReview = conflicts.length > 0 || corrections.some(c => c.service === service && c.origin === origin && c.destination === destination) ||
    sourceIds.some(id => sourceFreshness(handoffSources[id], today) !== 'recent') ||
    relevant.some(r => r.effective && !validDate(r.effective));
  const central = active.find(r => r.layer === 'central');
  const nonPortable = active.some(r => r.mode === 'notPortable' &&
    (r.layer === 'central' || r.jurisdiction === origin));
  const status = needsReview ? 'review' : origin === destination ? 'sameState' :
    nonPortable ? 'notPortable' : central?.mode === 'conditional' ? 'conditional' : 'unknown';
  const node = (state, role) => ({
    state, role, officeSource: stateOffices[state]?.[service] || null,
    stateRules: active.filter(r => r.layer === 'state' && r.jurisdiction === state),
  });
  return {
    status, equivalence: definition.equivalence, nodes: [node(origin, 'origin'), node(destination, 'destination')],
    edges: origin === destination ? [] : [{ from: origin, to: destination, status }],
    rules: active, sourceIds, conflicts: conflicts.map(r => r.id),
    explanation: ['review', 'unknown', 'notPortable'].includes(status) ? 'manualRule' : central?.explanation || 'manualRule',
    reuse: ['review', 'unknown', 'notPortable'].includes(status) ? 'askReuse' : central?.reuse || 'askReuse',
  };
}

export function initialHandoff(saved = null, sources = handoffSources, today = new Date().toISOString().slice(0, 10)) {
  const pick = (item, keys) => Object.fromEntries(keys.map(key => [key, item[key]]));
  const corridorKeys = ['origin', 'destination', 'service'];
  const cleanEvents = Array.isArray(saved?.events) ? saved.events.filter(validEvent).slice(-100)
    .map(e => pick(e, [...corridorKeys, 'member', 'type', 'date', 'reference'])) : [];
  const cleanCorrections = Array.isArray(saved?.corrections) ? saved.corrections.filter(validCorrection).slice(-100)
    .map(c => pick(c, [...corridorKeys, 'source', 'reason', 'date'])) : [];
  const fingerprint = url => Array.from(url).reduce((hash, ch) => Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261).toString(16);
  const versions = Object.fromEntries(Object.entries(sources).map(([id, s]) => [id, s.revision + '|' + fingerprint(s.url)]));
  const prior = saved?.versions && typeof saved.versions === 'object' ? saved.versions : {};
  const oldChanges = Array.isArray(saved?.changes) ? saved.changes.filter(c =>
    c && Object.hasOwn(sources, c.source) && validDate(c.date) &&
    typeof c.before === 'string' && c.before.length <= 400 && typeof c.after === 'string' && c.after.length <= 400)
    .map(c => pick(c, ['source', 'date', 'before', 'after'])) : [];
  const changes = Object.entries(versions).filter(([id, version]) =>
    typeof prior[id] === 'string' && prior[id].length <= 400 && prior[id] !== version)
    .map(([source, after]) => ({ source, before: prior[source], after, date: today }));
  const progress = Array.isArray(saved?.progress) ? saved.progress.filter(p => validCorridor(p) && handoffSteps.includes(p.step))
    .slice(-400).map(p => ({ ...pick(p, [...corridorKeys, 'step']), member: members.includes(p.member) ? p.member : 'household' })) : [];
  const eventCorrections = Array.isArray(saved?.eventCorrections) ? saved.eventCorrections.filter(c =>
    validCorridor(c) && members.includes(c.member) && eventTypes.includes(c.type) &&
    validDate(c.date) && validDate(c.correctedOn)).slice(-100)
    .map(c => pick(c, [...corridorKeys, 'member', 'type', 'date', 'correctedOn'])) : [];
  return { schemaVersion: HANDOFF_SCHEMA_VERSION, service: Object.hasOwn(handoffServices, saved?.service) ? saved.service : 'ration',
    events: cleanEvents, corrections: cleanCorrections, progress, eventCorrections,
    versions, changes: [...oldChanges, ...changes].slice(-100) };
}

function validCorridor(item) {
  return item && INDIAN_STATES_AND_UTS.includes(item.origin) && INDIAN_STATES_AND_UTS.includes(item.destination) &&
    Object.hasOwn(handoffServices, item.service);
}

export function validEvent(item) {
  return Boolean(validCorridor(item) && members.includes(item.member) && eventTypes.includes(item.type) &&
    validDate(item.date) && typeof item.reference === 'string' && /^[A-Za-z0-9]{0,4}$/.test(item.reference));
}

export function validCorrection(item) {
  return Boolean(validCorridor(item) && Object.hasOwn(handoffSources, item.source) &&
    correctionReasons.includes(item.reason) && validDate(item.date));
}

export function addHandoffEvent(state, event) {
  if (!validEvent(event)) return { ok: false, state };
  const { origin, destination, service, member, type, date, reference } = event;
  return { ok: true, state: { ...state, events: [...state.events, { origin, destination, service, member, type, date, reference }].slice(-100) } };
}

export function addHandoffCorrection(state, correction) {
  if (!validCorrection(correction)) return { ok: false, state };
  const { origin, destination, service, source, reason, date } = correction;
  return { ok: true, state: { ...state, corrections: [...state.corrections, { origin, destination, service, source, reason, date }].slice(-100) } };
}

export function removeHandoffEvent(state, event, correctedOn) {
  const index = state.events.indexOf(event);
  if (index < 0 || !validEvent(event) || !validDate(correctedOn)) return { ok: false, state };
  const { origin, destination, service, member, type, date } = event;
  return { ok: true, state: { ...state, events: state.events.filter((_, i) => i !== index),
    eventCorrections: [...state.eventCorrections, { origin, destination, service, member, type, date, correctedOn }].slice(-100) } };
}

export function handoffSummary({ origin, destination, service, state, steps, today }) {
  const graph = buildFamilyGraph({ origin, destination, service, today, corrections: state.corrections });
  const inCorridor = item => item.origin === origin && item.destination === destination && item.service === service;
  return { schemaVersion: HANDOFF_SCHEMA_VERSION, origin, destination, service, checkedOn: today,
    status: graph.status, equivalence: graph.equivalence || 'unknown', explanation: graph.explanation || 'manualRule',
    reuse: graph.reuse || 'askReuse', steps: steps || [],
    sources: (graph.sourceIds || []).map(id => ({ id, ...handoffSources[id] })),
    events: state.events.filter(inCorridor), corrections: state.corrections.filter(inCorridor),
    eventCorrections: state.eventCorrections.filter(inCorridor),
    sourceChanges: state.changes.filter(c => graph.sourceIds?.includes(c.source)),
  };
}
