import { scanSensitiveConsultationInput } from '../../services/environmentalConsultationService';
import { topics } from './catalog.js';

export const stages = ['prepare', 'checking', 'contacted', 'followup', 'closed'];
export const results = ['unknown', 'found', 'failed', 'conflict'];
export const blank = { topic: 'permission', result: 'unknown', stage: 'prepare', observation: '', notes: '', date: '', done: [] };

function day(value) {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

export function freshness(record, now = Date.now()) {
  if (!day(record.checked) || Date.parse(record.checked) > now) return 'unknown';
  return now - Date.parse(record.checked) >= 90 * 86400000 ? 'stale' : 'recent';
}

export function validCase(data) {
  return topics.includes(data?.topic) && stages.includes(data.stage) && results.includes(data.result) &&
    (data.date === '' || (day(data.date) && data.date <= new Date(Date.now() + 19800000).toISOString().slice(0, 10))) &&
    Array.isArray(data.done) && data.done.length <= 3 && data.done.every(i => [0, 1, 2].includes(i)) &&
    [data.notes, data.observation].every(text => typeof text === 'string' && text.length <= 800 &&
      !scanSensitiveConsultationInput(text).blocked && !/biometric|fingerprint|(?:\d[ -]*){10}/i.test(text));
}

export function saveDraft(record, data) {
  if (!validCase(data)) throw Error('Invalid case');
  return JSON.stringify({ schema: 1, project: record.id, source: JSON.stringify(record), data });
}

export function restoreDraft(record, text) {
  const saved = JSON.parse(text);
  if (saved?.schema !== 1 || saved.project !== record.id || !validCase(saved.data)) throw Error('Invalid case');
  const data = Object.fromEntries(Object.keys(blank).map(k => [k, saved.data[k]]));
  const changed = saved.source !== JSON.stringify(record);
  return { changed, data: changed ? { ...data, done: [], result: 'unknown', stage: 'checking' } : data };
}

export function summary(record, data, tasks) {
  return ['Historical public record', record.name, record.district + ', ' + record.state, record.authority,
    record.source, record.url, record.index, record.period, 'Source checked ' + record.checked + ' · ' + freshness(record),
    'Validity ' + (record.start || 'unknown') + ' to ' + (record.end || 'unknown'),
    'Removal figure ' + (record.trees ?? 'unknown'), record.permission,
    'Planting target ' + (record.plants ?? 'unknown'), record.planting, record.inspection, record.conflict || '',
    'Unverified citizen observation · no official submission or legal finding', data.topic, data.stage, data.result,
    ...tasks.map((task, i) => (data.done.includes(i) ? '[x] ' : '[ ] ') + task),
    data.date || 'Observation date unknown', data.observation].join('\n');
}
