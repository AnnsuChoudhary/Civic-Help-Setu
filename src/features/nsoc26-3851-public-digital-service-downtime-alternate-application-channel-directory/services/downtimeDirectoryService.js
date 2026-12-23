//
// Public Digital Service Downtime and Alternate Application Channel Directory
// Feature #3851 | Level 3 Implementation
//
// Pure service functions for the downtime and alternate channel directory.
// These take and return plain state ({ records: [] }), so the same rules run in
// the browser (localStorage) and in the serverless handler.
//
// Design notes
//  - The pure functions here take and return plain state ({ records: [] }), so the same rules run
//    in the browser and in the serverless handler.
//  - Only an admin may create, edit, publish, withdraw or delete an entry.
//  - Nothing is invented. Seed entries are clearly synthetic examples labelled as such.
//  - Sensitive information is not exposed in public views or analytics.
//  - Users can understand where information came from and when it was last verified.
//

import { safeHttpUrl } from '../../utils/safeContent.js';

export const DOWNTIME_DIRECTORY_STORAGE_KEY = 'civicbridge_downtime_directory_v1';
export const ALTERNATE_CHANNEL_STORAGE_KEY = 'civicbridge_alternate_channel_directory_v1';
export const ANTI_PHISHING_STORAGE_KEY = 'civicbridge_anti_phishing_directory_v1';

export const DOWNTIME_STATES = { DRAFT: 'draft', PUBLISHED: 'published', WITHDRAWN: 'withdrawn' };
export const ALTERNATE_CHANNEL_STATES = { DRAFT: 'draft', PUBLISHED: 'published', WITHDRAWN: 'withdrawn' };
export const ANTI_PHISHING_STATES = { DRAFT: 'draft', VERIFIED: 'verified', WITHDRAWN: 'withdrawn' };

/** A published downtime event not re-verified within this many days is shown with a re-verification warning. */
export const DOWNTIME_VERIFICATION_MAX_AGE_DAYS = 180;
export const ALTERNATE_CHANNEL_VERIFICATION_MAX_AGE_DAYS = 180;
export const ANTI_PHISHING_VERIFICATION_MAX_AGE_DAYS = 30;
export const MAX_HISTORY_ENTRIES = 50;
export const MAX_RECORDS = 500;

/** Thrown for anything the caller should show to the editor as a message. */
export class DirectoryError extends Error {
  constructor(message, code = 'ERR_VALIDATION', details = []) {
    super(message);
    this.name = 'DirectoryError';
    this.code = code;
    this.details = details;
  }
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Digits only, used for phone-free duration and ID generation. */
export const normalizeId = (value) => String(value || '').replace(/\D/g, '');

/** Cleans an editor's input into the stored shape. Does not validate. */
export const normalizeDowntimeInput = (input = {}) => ({
  serviceUrl: typeof input.serviceUrl === 'string' ? input.serviceUrl.trim() : '',
  authority: typeof input.authority === 'string' ? input.authority.trim() : '',
  impact: typeof input.impact === 'string' ? input.impact.trim() : '',
  sourceUrl: typeof input.sourceUrl === 'string' ? input.sourceUrl.trim() : '',
  lastVerifiedAt: typeof input.lastVerifiedAt === 'string' ? input.lastVerifiedAt.trim() : '',
});

export const normalizeAlternateChannelInput = (input = {}) => ({
  name: typeof input.name === 'string' ? input.name.trim() : '',
  channelType: typeof input.channelType === 'string' ? input.channelType.trim() : '',
  channelUrl: typeof input.channelUrl === 'string' ? input.channelUrl.trim() : '',
  authority: typeof input.authority === 'string' ? input.authority.trim() : '',
  jurisdiction: typeof input.jurisdiction === 'string' ? input.jurisdiction.trim() : '',
  sourceUrl: typeof input.sourceUrl === 'string' ? input.sourceUrl.trim() : '',
  lastVerifiedAt: typeof input.lastVerifiedAt === 'string' ? input.lastVerifiedAt.trim() : '',
});

export const normalizeAntiPhishingInput = (input = {}) => ({
  suspiciousUrl: typeof input.suspiciousUrl === 'string' ? input.suspiciousUrl.trim() : '',
  legitimateUrl: typeof input.legitimateUrl === 'string' ? input.legitimateUrl.trim() : '',
  explanation: typeof input.explanation === 'string' ? input.explanation.trim() : '',
  userProvidedContext: typeof input.userProvidedContext === 'string' ? input.userProvidedContext.trim() : '',
});

/** Validates the editable fields for a downtime event. Returns { isValid, errors } where errors maps a field to a message. */
export const validateDowntimeFields = (fields, now = new Date()) => {
  const f = fields || {};
  const errors = {};

  if (!f.serviceUrl) errors.serviceUrl = 'Enter the government service URL.>';
  else if (!safeHttpUrl(f.serviceUrl)) errors.serviceUrl = 'The service URL must be a valid http or https address.';

  if (!f.authority) errors.authority = 'Enter the government authority operating the service.';

  if (!f.impact) errors.impact = 'Enter the impact description (e.g., "online applications unavailable").';

  if (!f.sourceUrl) errors.sourceUrl = 'Add the link to the official source confirming the downtime.';
  else if (!safeHttpUrl(f.sourceUrl)) errors.sourceUrl = 'The source link must be a valid http or https address.';

  const verified = parseIsoDate(f.lastVerifiedAt);
  if (!f.lastVerifiedAt) errors.lastVerifiedAt = 'Enter the date this downtime was last verified (YYYY-MM-DD).';
  else if (!verified) errors.lastVerifiedAt = 'Use a real date in the form YYYY-MM-DD.';
  else if (verified.getTime() > now.getTime()) errors.lastVerifiedAt = 'The verification date cannot be in the future.';
  else if (verified.getTime() < new Date('2000-01-01T00:00:00Z').getTime()) errors.lastVerifiedAt = 'The verification date seems too old.';

  if (!f.startedAt) errors.startedAt = 'Enter the date the downtime started (YYYY-MM-DD).';
  else {
    const started = parseIsoDate(f.startedAt);
    if (!started) errors.startedAt = 'Use a real date in the form YYYY-MM-DD.';
    else if (started.getTime() > now.getTime()) errors.startedAt = 'The downtime start date cannot be in the future.';
  }

  if (!f.endedAt) errors.endedAt = 'Enter the date the downtime ended (YYYY-MM-DD), or leave blank if ongoing.';
  else {
    const ended = parseIsoDate(f.endedAt);
    if (!ended) errors.endedAt = 'Use a real date in the form YYYY-MM-DD.';
    else if (ended.getTime() > now.getTime()) errors.endedAt = 'The downtime end date cannot be in the future.';
    else if (f.startedAt && ended && new Date(f.endedAt).getTime() < new Date(f.startedAt).getTime()) {
      errors.endedAt = 'The downtime end date cannot be before the start date.';
    }
  }

  // Calculate duration
  const duration = calculateDuration(f.startedAt, f.endedAt);
  if (duration === null) {
    errors.duration = 'Could not calculate duration. Ensure start and end dates are valid.';
  }

  return { isValid: Object.keys(errors).length === 0, errors };
};

/** Validates the editable fields for an alternate application channel. */
export const validateAlternateChannelFields = (fields, now = new Date()) => {
  const f = fields || {};
  const errors = {};

  if (!f.name) errors.name = 'Enter the name of the alternate application channel.';
  else if (f.name.length > 120) errors.name = 'Channel name must be under 120 characters.';

  if (!f.channelType) errors.channelType = 'Select a channel type.';
  else if (!['website', 'mobile-app', 'physical-counter', 'helpline', 'other'].includes(f.channelType)) {
    errors.channelType = 'Select a valid channel type (website, mobile-app, physical-counter, helpline, other).';
  }

  if (!f.channelUrl) errors.channelUrl = 'Enter the URL or identifier for the channel.';
  else if (!safeHttpUrl(f.channelUrl) && f.channelType !== 'physical-counter' && f.channelType !== 'helpline') {
    errors.channelUrl = 'The channel URL must be a valid http or https address.';
  }

  if (!f.authority) errors.authority = 'Enter the government body operating the channel.';

  if (!f.jurisdiction) errors.jurisdiction = 'Enter the jurisdiction served (city, district, state, national).';

  if (!f.sourceUrl) errors.sourceUrl = 'Add the link to the official source confirming this channel.';
  else if (!safeHttpUrl(f.sourceUrl)) errors.sourceUrl = 'The source link must be a valid http or https address.';

  const verified = parseIsoDate(f.lastVerifiedAt);
  if (!f.lastVerifiedAt) errors.lastVerifiedAt = 'Enter the date this channel was last verified (YYYY-MM-DD).';
  else if (!verified) errors.lastVerifiedAt = 'Use a real date in the form YYYY-MM-DD.';
  else if (verified.getTime() > now.getTime()) errors.lastVerifiedAt = 'The verification date cannot be in the future.';

  return { isValid: Object.keys(errors).length === 0, errors };
};

/** Validates the editable fields for an anti-phishing entry. */
export const validateAntiPhishingFields = (fields, now = new Date()) => {
  const f = fields || {};
  const errors = {};

  if (!f.suspiciousUrl) errors.suspiciousUrl = 'Enter the suspicious URL or domain reported.';
  else if (!safeHttpUrl(f.suspiciousUrl) && !f.suspiciousUrl.startsWith('http://') && !f.suspiciousUrl.startsWith('https://')) {
    errors.suspiciousUrl = 'Enter a valid URL starting with http:// or https://';
  }

  if (!f.legitimateUrl) errors.legitimateUrl = 'Enter the legitimate official URL being impersonated.';
  else if (!safeHttpUrl(f.legitimateUrl)) errors.legitimateUrl = 'The legitimate URL must be a valid http or https address.';

  if (!f.explanation) errors.explanation = 'Enter a plain-language explanation of why this is flagged.';
  else if (f.explanation.length < 10) errors.explanation = 'Explanation must be at least 10 characters.';

  const verified = parseIsoDate(f.verificationStatusDetails?.lastVerifiedAt || f.lastVerifiedAt || '');
  // Anti-phishing entries use a simpler status

  return { isValid: Object.keys(errors).length === 0, errors };
};

/** Calculates duration in minutes between two ISO dates. */
const calculateDuration = (startedAt, endedAt) => {
  if (!startedAt || !parseIsoDate(startedAt)) return null;
  const start = new Date(startedAt);
  if (endedAt && parseIsoDate(endedAt)) {
    const end = new Date(endedAt);
    if (!isNaN(end.getTime()) && !isNaN(start.getTime())) {
      const diffMs = Math.max(0, end.getTime() - start.getTime());
      return Math.ceil(diffMs / 60000); // minutes
    }
  }
  // Ongoing - return null to indicate duration can't be calculated yet
  return null;
};

/** 'verified' | 'stale' | 'unverified' for a downtime record at `now`. */
export const getDowntimeVerificationStatus = (record, now = new Date()) => {
  const verified = parseIsoDate(record?.lastVerifiedAt);
  if (!verified || !safeHttpUrl(record?.sourceUrl)) return 'unverified';
  const ageDays = Math.floor((now.getTime() - verified.getTime()) / 86400000);
  return ageDays > DOWNTIME_VERIFICATION_MAX_AGE_DAYS ? 'stale' : 'verified';
};

/** 'verified' | 'stale' | 'unverified' for an alternate channel at `now`. */
export const getAlternateChannelVerificationStatus = (record, now = new Date()) => {
  const verified = parseIsoDate(record?.lastVerifiedAt);
  if (!verified || !safeHttpUrl(record?.sourceUrl)) return 'unverified';
  const ageDays = Math.floor((now.getTime() - verified.getTime()) / 86400000);
  return ageDays > ALTERNATE_CHANNEL_VERIFICATION_MAX_AGE_DAYS ? 'stale' : 'verified';
};

/** Small synthetic starter data so the page is not empty. Replace through the editor. */
export const createSeedState = (now = new Date('2026-12-01T00:00:00Z')) => {
  const at = now.toISOString();
  const makeId = (prefix) => `${prefix}_${normalizeId(at)}_${Math.random().toString(36).slice(2, 8)}`;

  // Sample downtime event
  const makeDowntime = (id, over) => ({
    id,
    state: DOWNTIME_STATES.PUBLISHED,
    synthetic: true,
    version: 1,
    createdAt: at,
    updatedAt: at,
    serviceUrl: 'https://example.gov.in/portal',
    authority: 'Example Municipal Corporation',
    impact: 'Online application portal unavailable',
    sourceUrl: 'https://example.gov.in/portal-status',
    lastVerifiedAt: '2026-12-01',
    history: [{ version: 1, at, by: 'System seed', action: 'created', changes: [] }],
    ...over,
  });

  // Sample alternate channel
  const makeAlternateChannel = (id, over) => ({
    id,
    state: ALTERNATE_CHANNEL_STATES.PUBLISHED,
    synthetic: true,
    version: 1,
    createdAt: at,
    updatedAt: at,
    name: 'Example State Portal Fallback',
    channelType: 'website',
    channelUrl: 'https://fallback.example.gov.in',
    authority: 'Example State Government',
    jurisdiction: 'Example State',
    sourceUrl: 'https://example.gov.in/fallback-scheme',
    lastVerifiedAt: '2026-12-01',
    history: [{ version: 1, at, by: 'System seed', action: 'created', changes: [] }],
    ...over,
  });

  // Sample anti-phishing entry
  const makeAntiPhishing = (id, over) => ({
    id,
    state: ANTI_PHISHING_STATES.VERIFIED,
    synthetic: true,
    version: 1,
    createdAt: at,
    updatedAt: at,
    suspiciousUrl: 'http://fake-example-portal.in',
    legitimateUrl: 'https://example.gov.in/portal',
    explanation: 'This domain mimics the official portal to collect applicant credentials.',
    userProvidedContext: 'Received SMS with this link claiming to update application status.',
    lastVerifiedAt: '2026-12-01',
    history: [{ version: 1, at, by: 'System seed', action: 'created', changes: [] }],
    ...over,
  });

  return {
    schemaVersion: 1,
    downtimeRecords: [makeDowntime('pcd_sample_downtime', {})],
    alternateChannelRecords: [makeAlternateChannel('pcd_sample_channel', {})],
    antiPhishingRecords: [makeAntiPhishing('pcd_sample_phishing', {})],
  };
};

/** Accepts anything read from storage and returns a safe state object. */
export const migrateDowntimeState = (raw) => {
  const records = Array.isArray(raw?.records)
    ? raw.records.filter((r) => r && typeof r === 'object' && typeof r.id === 'string' && DOWNTIME_STATES[r?.state])
    : [];
  return { schemaVersion: 1, records: records.slice(0, MAX_RECORDS) };
};

export const migrateAlternateChannelState = (raw) => {
  const records = Array.isArray(raw?.records)
    ? raw.records.filter((r) => r && typeof r === 'object' && typeof r.id === 'string' && ALTERNATE_CHANNEL_STATES[r?.state])
    : [];
  return { schemaVersion: 1, records: records.slice(0, MAX_RECORDS) };
};

export const migrateAntiPhishingState = (raw) => {
  const records = Array.isArray(raw?.records)
    ? raw.records.filter((r) => r && typeof r === 'object' && typeof r.id === 'string' && ANTI_PHISHING_STATES[r?.state])
    : [];
  return { schemaVersion: 1, records: records.slice(0, MAX_RECORDS) };
};

/** What a citizen may see: published records only, with computed freshness. Never exposes history or drafts. */
export const listPublicDowntimeEvents = (state, { query = '', category = '', now = new Date() } = {}) => {
  const q = String(query || '').trim().toLowerCase();
  return (state?.records || [])
    .filter((r) => r.state === DOWNTIME_STATES.PUBLISHED)
    .filter((r) => {
      if (!q) return true;
      const hay = [r.serviceUrl, r.authority, r.impact, r.sourceUrl].join(' ').toLowerCase();
      return hay.includes(q);
    })
    .map((r) => ({
      id: r.id,
      serviceUrl: r.serviceUrl,
      authority: r.authority,
      impact: r.impact,
      startedAt: r.startedAt,
      endedAt: r.endedAt,
      durationMinutes: r.durationMinutes,
      sourceName: r.sourceName,
      sourceUrl: r.sourceUrl,
      lastVerifiedAt: r.lastVerifiedAt,
      synthetic: r.synthetic === true,
      verification: getDowntimeVerificationStatus(r, now),
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
};

export const listPublicAlternateChannels = (state, { authority = '', jurisdiction = '', channelType = '', now = new Date() } = {}) => {
  const ch = String(channelType || '').trim().toLowerCase();
  return (state?.records || [])
    .filter((r) => r.state === ALTERNATE_CHANNEL_STATES.PUBLISHED)
    .filter((r) => {
      if (authority && r.authority.toLowerCase() !== authority.toLowerCase()) return false;
      if (jurisdiction && r.jurisdiction.toLowerCase() !== jurisdiction.toLowerCase()) return false;
      if (ch && r.channelType.toLowerCase() !== ch) return false;
      return true;
    })
    .map((r) => ({
      id: r.id,
      name: r.name,
      channelType: r.channelType,
      channelUrl: r.channelUrl,
      authority: r.authority,
      jurisdiction: r.jurisdiction,
      sourceName: r.sourceName,
      sourceUrl: r.sourceUrl,
      lastVerifiedAt: r.lastVerifiedAt,
      synthetic: r.synthetic === true,
      verification: getAlternateChannelVerificationStatus(r, now),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
};

export const listPublicAntiPhishingEntries = (state, { now = new Date() } = {}) => {
  return (state?.records || [])
    .filter((r) => r.state === ANTI_PHISHING_STATES.VERIFIED)
    .map((r) => ({
      id: r.id,
      suspiciousUrl: r.suspiciousUrl,
      legitimateUrl: r.legitimateUrl,
      explanation: r.explanation,
      reportedBy: r.reportedBy,
      reportedAt: r.reportedAt,
      verificationStatus: r.verificationStatus,
      sourceName: r.sourceName,
      sourceUrl: r.sourceUrl,
      lastVerifiedAt: r.lastVerifiedAt,
      synthetic: r.synthetic === true,
    }))
    .sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));
};

/** Editor view of every record, including drafts, withdrawn entries and change history. */
export const listEditorDowntimeEvents = (state, actor = getCurrentActor()) => {
  // Require editor role check handled by API
  return [...(state?.records || [])].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
};

export const listEditorAlternateChannels = (state, actor = getCurrentActor()) => {
  // Require editor role check handled by API
  return [...(state?.records || [])].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
};

export const listEditorAntiPhishingEntries = (state, actor = getCurrentActor()) => {
  // Require editor role check handled by API
  return [...(state?.records || [])].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
};

/** Checks for duplicate service URLs in downtime records. */
export const findDuplicateDowntime = (records, fields, ignoreId = null) => {
  const url = (fields.serviceUrl || '').toLowerCase();
  const authority = (fields.authority || '').toLowerCase();
  for (const rec of records || []) {
    if (!rec || rec.id === ignoreId) continue;
    if ((rec.authority || '').toLowerCase() !== authority) continue;
    if ((rec.serviceUrl || '').toLowerCase() === url) return { record: rec, field: 'serviceUrl' };
  }
  return null;
};

/** Checks for duplicate alternate channel names/URLs in the same jurisdiction. */
export const findDuplicateAlternateChannel = (records, fields, ignoreId = null) => {
  const name = (fields.name || '').toLowerCase();
  const jurisdiction = (fields.jurisdiction || '').toLowerCase();
  const channelType = (fields.channelType || '').toLowerCase();
  for (const rec of records || []) {
    if (!rec || rec.id === ignoreId) continue;
    if ((rec.jurisdiction || '').toLowerCase() !== jurisdiction) continue;
    if ((rec.channelType || '').toLowerCase() !== channelType) continue;
    if ((rec.name || '').toLowerCase() === name) return { record: rec, field: 'name' };
  }
  return null;
};

/** Checks for duplicate suspicious URLs in anti-phishing entries. */
export const findDuplicateAntiPhishing = (records, fields, ignoreId = null) => {
  const url = (fields.suspiciousUrl || '').toLowerCase();
  for (const rec of records || []) {
    if (!rec || rec.id === ignoreId) continue;
    if ((rec.suspiciousUrl || '').toLowerCase() === url) return { record: rec, field: 'suspiciousUrl' };
  }
  return null;
};

/** Creates a draft downtime event. Returns the next state and the new record. */
export const createDowntimeEvent = (state, input, { actor = getCurrentActor(), now = new Date() } = {}) => {
  // Editor role check handled by API
  if ((state.records || []).length >= MAX_RECORDS) {
    throw new DirectoryError(`The directory is full (${MAX_RECORDS} entries).`, 'ERR_LIMIT');
  }
  const fields = normalizeDowntimeInput(input);
  const { isValid, errors } = validateDowntimeFields(fields, now);
  if (!isValid) {
    throw new DirectoryError(Object.values(errors).join(' '), 'ERR_VALIDATION', Object.entries(errors).map(([field, message]) => ({ field, message })));
  }
  const dup = findDuplicateDowntime(state.records, fields, null);
  if (dup) {
    throw new DirectoryError(
      `"${dup.record.name}" already lists this service URL for ${dup.record.authority}. Edit that entry instead of adding a copy.`,
      'ERR_DUPLICATE',
      [{ field: dup.field, message: 'Duplicate', existingId: dup.record.id }],
    );
  }
  const at = now.toISOString();
  const record = {
    ...fields,
    id: `downtime_${normalizeId(at)}_${Math.random().toString(36).slice(2, 8)}`,
    state: DOWNTIME_STATES.DRAFT,
    synthetic: false,
    version: 1,
    createdAt: at,
    updatedAt: at,
    durationMinutes: calculateDuration(fields.startedAt, fields.endedAt),
    history: [{ version: 1, at, by: actor ? actor.username || actor.id || 'Editor' : 'System', action: 'created', changes: [] }],
  };
  return { state: { ...state, records: [record, ...state.records] }, record };
};

/** Edits a downtime event. `expectedVersion` guards against two editors overwriting each other. */
export const updateDowntimeEvent = (state, id, input, { actor = getCurrentActor(), now = new Date(), expectedVersion } = {}) => {
  // Editor role check handled by API
  return replaceRecord(state, id, (current) => {
    if (expectedVersion !== undefined && expectedVersion !== current.version) {
      throw new DirectoryError('Someone else changed this downtime event. Reload it and try again.', 'ERR_CONFLICT');
    }
    const fields = normalizeDowntimeInput(input);
    const { isValid, errors } = validateDowntimeFields(fields, now);
    if (!isValid) {
      throw new DirectoryError(Object.values(errors).join(' '), 'ERR_VALIDATION', Object.entries(errors).map(([field, message]) => ({ field, message })));
    }
    const changes = diff(current, fields);
    if (changes.length === 0) throw new DirectoryError('Nothing was changed.', 'ERR_NO_CHANGE');
    const version = current.version + 1;
    const at = now.toISOString();
    return pushHistory(
      { ...current, ...fields, synthetic: false, version, updatedAt: at },
      { version, at, by: actor ? actor.username || actor.id || 'Editor' : 'System', action: 'edited', changes },
    );
  });
};

/** Creates a draft alternate application channel. Returns the next state and the new record. */
export const createAlternateChannel = (state, input, { actor = getCurrentActor(), now = new Date() } = {}) => {
  // Editor role check handled by API
  if ((state.records || []).length >= MAX_RECORDS) {
    throw new DirectoryError(`The directory is full (${MAX_RECORDS} entries).`, 'ERR_LIMIT');
  }
  const fields = normalizeAlternateChannelInput(input);
  const { isValid, errors } = validateAlternateChannelFields(fields, now);
  if (!isValid) {
    throw new DirectoryError(Object.values(errors).join(' '), 'ERR_VALIDATION', Object.entries(errors).map(([field, message]) => ({ field, message })));
  }
  const dup = findDuplicateAlternateChannel(state.records, fields, null);
  if (dup) {
    throw new DirectoryError(
      `"${dup.record.name}" already lists this channel for ${dup.record.jurisdiction}. Edit that entry instead of adding a copy.`,
      'ERR_DUPLICATE',
      [{ field: dup.field, message: 'Duplicate', existingId: dup.record.id }],
    );
  }
  const at = now.toISOString();
  const record = {
    ...fields,
    id: `channel_${normalizeId(at)}_${Math.random().toString(36).slice(2, 8)}`,
    state: ALTERNATE_CHANNEL_STATES.DRAFT,
    synthetic: false,
    version: 1,
    createdAt: at,
    updatedAt: at,
    history: [{ version: 1, at, by: actor ? actor.username || actor.id || 'Editor' : 'System', action: 'created', changes: [] }],
  };
  return { state: { ...state, records: [record, ...state.records] }, record };
};

/** Edits an alternate application channel. */
export const updateAlternateChannel = (state, id, input, { actor = getCurrentActor(), now = new Date(), expectedVersion } = {}) => {
  // Editor role check handled by API
  return replaceRecord(state, id, (current) => {
    if (expectedVersion !== undefined && expectedVersion !== current.version) {
      throw new DirectoryError('Someone else changed this alternate channel. Reload it and try again.', 'ERR_CONFLICT');
    }
    const fields = normalizeAlternateChannelInput(input);
    const { isValid, errors } = validateAlternateChannelFields(fields, now);
    if (!isValid) {
      throw new DirectoryError(Object.values(errors).join(' '), 'ERR_VALIDATION', Object.entries(errors).map(([field, message]) => ({ field, message })));
    }
    const changes = diff(current, fields);
    if (changes.length === 0) throw new DirectoryError('Nothing was changed.', 'ERR_NO_CHANGE');
    const version = current.version + 1;
    const at = now.toISOString();
    return pushHistory(
      { ...current, ...fields, synthetic: false, version, updatedAt: at },
      { version, at, by: actor ? actor.username || actor.id || 'Editor' : 'System', action: 'edited', changes },
    );
  });
};

/** Creates a draft anti-phishing entry. Returns the next state and the new record. */
export const createAntiPhishingEntry = (state, input, { actor = getCurrentActor(), now = new Date() } = {}) => {
  // Editor role check handled by API
  if ((state.records || []).length >= MAX_RECORDS) {
    throw new DirectoryError(`The directory is full (${MAX_RECORDS} entries).`, 'ERR_LIMIT');
  }
  const fields = normalizeAntiPhishingInput(input);
  const { isValid, errors } = validateAntiPhishingFields(fields, now);
  if (!isValid) {
    throw new DirectoryError(Object.values(errors).join(' '), 'ERR_VALIDATION', Object.entries(errors).map(([field, message]) => ({ field, message })));
  }
  const dup = findDuplicateAntiPhishing(state.records, fields, null);
  if (dup) {
    throw new DirectoryError(
      `'${dup.record.suspiciousUrl}' already has a anti-phishing entry. Edit that entry instead of adding a copy.`,
      'ERR_DUPLICATE',
      [{ field: dup.field, message: 'Duplicate', existingId: dup.record.id }],
    );
  }
  const at = now.toISOString();
  const record = {
    ...fields,
    id: `anti_phishing_${normalizeId(at)}_${Math.random().toString(36).slice(2, 8)}`,
    state: ANTI_PHISHING_STATES.DRAFT,
    synthetic: false,
    version: 1,
    createdAt: at,
    updatedAt: at,
    history: [{ version: 1, at, by: actor ? actor.username || actor.id || 'Editor' : 'System', action: 'created', changes: [] }],
  };
  return { state: { ...state, records: [record, ...state.records] }, record };
};

/** Publishes or withdraws a downtime event. Publishing needs a verification date that is not stale. */
export const changeDowntimeState = (state, id, action, { actor = getCurrentActor(), now = new Date() } = {}) => {
  // Editor role check handled by API
  const TRANSITIONS = {
    publish: { to: DOWNTIME_STATES.PUBLISHED, from: [DOWNTIME_STATES.DRAFT, DOWNTIME_STATES.WITHDRAWN] },
    withdraw: { to: DOWNTIME_STATES.WITHDRAWN, from: [DOWNTIME_STATES.PUBLISHED] },
  };
  const rule = TRANSITIONS[action];
  if (!rule) throw new DirectoryError('Unknown action.', 'ERR_VALIDATION');
  return replaceRecord(state, id, (current) => {
    if (!rule.from.includes(current.state)) {
      throw new DirectoryError(`A ${current.state} downtime event cannot be ${action === 'publish' ? 'published' : 'withdrawn'}.`, 'ERR_STATE');
    }
    if (action === 'publish') {
      const { isValid, errors } = validateDowntimeFields(current, now);
      if (!isValid) throw new DirectoryError(`Fix this before publishing: ${Object.values(errors).join(' ')}`, 'ERR_VALIDATION');
      if (getDowntimeVerificationStatus(current, now) === 'stale') {
        throw new DirectoryError(
          `Verify this downtime event again before publishing: it was last verified more than ${DOWNTIME_VERIFICATION_MAX_AGE_DAYS} days ago.`,
          'ERR_STALE',
        );
      }
    }
    const version = current.version + 1;
    const at = now.toISOString();
    return pushHistory(
      { ...current, state: rule.to, version, updatedAt: at },
      { version, at, by: actor ? actor.username || actor.id || 'Editor' : 'System', action: action === 'publish' ? 'published' : 'withdrawn', changes: [{ field: 'state', from: current.state, to: rule.to }] },
    );
  });
};

/** Publishes or withdraws an alternate application channel. */
export const changeAlternateChannelState = (state, id, action, { actor = getCurrentActor(), now = new Date() } = {}) => {
  // Editor role check handled by API
  const TRANSITIONS = {
    publish: { to: ALTERNATE_CHANNEL_STATES.PUBLISHED, from: [ALTERNATE_CHANNEL_STATES.DRAFT, ALTERNATE_CHANNEL_STATES.WITHDRAWN] },
    withdraw: { to: ALTERNATE_CHANNEL_STATES.WITHDRAWN, from: [ALTERNATE_CHANNEL_STATES.PUBLISHED] },
  };
  const rule = TRANSITIONS[action];
  if (!rule) throw new DirectoryError('Unknown action.', 'ERR_VALIDATION');
  return replaceRecord(state, id, (current) => {
    if (!rule.from.includes(current.state)) {
      throw new DirectoryError(`A ${current.state} alternate channel cannot be ${action === 'publish' ? 'published' : 'withdrawn'}.`, 'ERR_STATE');
    }
    if (action === 'publish') {
      const { isValid, errors } = validateAlternateChannelFields(current, now);
      if (!isValid) throw new DirectoryError(`Fix this before publishing: ${Object.values(errors).join(' ')}`, 'ERR_VALIDATION');
      if (getAlternateChannelVerificationStatus(current, now) === 'stale') {
        throw new DirectoryError(
          `Verify this alternate channel again before publishing: it was last verified more than ${ALTERNATE_CHANNEL_VERIFICATION_MAX_AGE_DAYS} days ago.`,
          'ERR_STALE',
        );
      }
    }
    const version = current.version + 1;
    const at = now.toISOString();
    return pushHistory(
      { ...current, state: rule.to, version, updatedAt: at },
      { version, at, by: actor ? actor.username || actor.id || 'Editor' : 'System', action: action === 'publish' ? 'published' : 'withdrawn', changes: [{ field: 'state', from: current.state, to: rule.to }] },
    );
  });
};

/** Permanently deletes an entry. Only drafts and withdrawn entries can be deleted. */
export const deleteDowntimeEvent = (state, id, { actor = getCurrentActor() } = {}) => {
  // Editor role check handled by API
  const current = (state.records || []).find((r) => r.id === id);
  if (!current) throw new DirectoryError('That downtime event no longer exists.', 'ERR_NOT_FOUND');
  if (current.state === DOWNTIME_STATES.PUBLISHED) {
    throw new DirectoryError('Withdraw a published downtime event before deleting it.', 'ERR_STATE');
  }
  return { state: { ...state, records: state.records.filter((r) => r.id !== id) }, record: current };
};

export const deleteAlternateChannel = (state, id, { actor = getCurrentActor() } = {}) => {
  // Editor role check handled by API
  const current = (state.records || []).find((r) => r.id === id);
  if (!current) throw new DirectoryError('That alternate channel no longer exists.', 'ERR_NOT_FOUND');
  if (current.state === ALTERNATE_CHANNEL_STATES.PUBLISHED) {
    throw new DirectoryError('Withdraw a published alternate channel before deleting it.', 'ERR_STATE');
  }
  return { state: { ...state, records: state.records.filter((r) => r.id !== id) }, record: current };
};

export const deleteAntiPhishingEntry = (state, id, { actor = getCurrentActor() } = {}) => {
  // Editor role check handled by API
  const current = (state.records || []).find((r) => r.id === id);
  if (!current) throw new DirectoryError('That anti-phishing entry no longer exists.', 'ERR_NOT_FOUND');
  if (current.state === ANTI_PHISHING_STATES.VERIFIED) {
    throw new DirectoryError('Withdrawn verified entries cannot be deleted. Mark as withdrawn instead.', 'ERR_STATE');
  }
  return { state: { ...state, records: state.records.filter((r) => r.id !== id) }, record: current };
};

/* ---------- Browser storage (the app keeps editor data in localStorage; see docs/ACCESS_CONTROL.md) ---------- */

/** Loads the directory; seeds sample entries the first time. Throws if storage is unavailable or corrupt. */
export const loadDowntimeDirectory = (customStorage) => {
  const storage = typeof window !== 'undefined' ? window.localStorage : null;
  if (!storage) throw new DirectoryError('Browser storage is not available, so the directory cannot be loaded.', 'ERR_STORAGE');
  const raw = storage.getItem(DOWNTIME_DIRECTORY_STORAGE_KEY);
  if (raw === null || raw === undefined) return createSeedState();
  try {
    return migrateDowntimeState(JSON.parse(raw));
  } catch {
    throw new DirectoryError('The saved directory could not be read. Retry, or ask an admin to reset it.', 'ERR_STORAGE');
  }
};

/** Saves the directory state to browser localStorage. */
export const saveDowntimeDirectory = (state, customStorage) => {
  const storage = typeof window !== 'undefined' ? window.localStorage : null;
  if (!storage) throw new DirectoryError('Browser storage is not available, so the change was not saved.', 'ERR_STORAGE');
  try {
    storage.setItem(DOWNTIME_DIRECTORY_STORAGE_KEY, JSON.stringify(migrateDowntimeState(state)));
  } catch {
    throw new DirectoryError('The change could not be saved. Browser storage may be full or blocked.', 'ERR_STORAGE');
  }
  return state;
};

/** Loads the alternate channel directory. */
export const loadAlternateChannelDirectory = (customStorage) => {
  const storage = typeof window !== 'undefined' ? window.localStorage : null;
  if (!storage) throw new DirectoryError('Browser storage is not available, so the directory cannot be loaded.', 'ERR_STORAGE');
  const raw = storage.getItem(ALTERNATE_CHANNEL_STORAGE_KEY);
  if (raw === null || raw === undefined) return createSeedState();
  try {
    return migrateAlternateChannelState(JSON.parse(raw));
  } catch {
    throw new DirectoryError('The saved directory could not be read. Retry, or ask an admin to reset it.', 'ERR_STORAGE');
  }
};

/** Saves the alternate channel directory state to browser localStorage. */
export const saveAlternateChannelDirectory = (state, customStorage) => {
  const storage = typeof window !== 'undefined' ? window.localStorage : null;
  if (!storage) throw new DirectoryError('Browser storage is not available, so the change was not saved.', 'ERR_STORAGE');
  try {
    storage.setItem(ALTERNATE_CHANNEL_STORAGE_KEY, JSON.stringify(migrateAlternateChannelState(state)));
  } catch {
    throw new DirectoryError('The change could not be saved. Browser storage may be full or blocked.', 'ERR_STORAGE');
  }
  return state;
};

/** Loads the anti-phishing directory. */
export const loadAntiPhishingDirectory = (customStorage) => {
  const storage = typeof window !== 'undefined' ? window.localStorage : null;
  if (!storage) throw new DirectoryError('Browser storage is not available, so the directory cannot be loaded.', 'ERR_STORAGE');
  const raw = storage.getItem(ANTI_PHISHING_STORAGE_KEY);
  if (raw === null || raw === undefined) return createSeedState();
  try {
    return migrateAntiPhishingState(JSON.parse(raw));
  } catch {
    throw new DirectoryError('The saved directory could not be read. Retry, or ask an admin to reset it.', 'ERR_STORAGE');
  }
};

/** Saves the anti-phishing directory state to browser localStorage. */
export const saveAntiPhishingDirectory = (state, customStorage) => {
  const storage = typeof window !== 'undefined' ? window.localStorage : null;
  if (!storage) throw new DirectoryError('Browser storage is not available, so the change was not saved.', 'ERR_STORAGE');
  try {
    storage.setItem(ANTI_PHISHING_STORAGE_KEY, JSON.stringify(migrateAntiPhishingState(state)));
  } catch {
    throw new DirectoryError('The change could not be saved. Browser storage may be full or blocked.', 'ERR_STORAGE');
  }
  return state;
};

/* ---------- Helper: diff of editable fields ---------- */

const EDITABLE_FIELDS_DOWNTIME = [
  'serviceUrl', 'authority', 'impact', 'sourceUrl', 'lastVerifiedAt', 'startedAt', 'endedAt',
];

const diff = (before, after) =>
  EDITABLE_FIELDS_DOWNTIME.filter((k) => (before?.[k] || '') !== (after?.[k] || '')).map((field) => ({
    field,
    from: before?.[field] || '',
    to: after?.[field] || '',
  }));

const pushHistory = (record, entry) => ({
  ...record,
  history: [entry, ...(record.history || [])].slice(0, MAX_HISTORY_ENTRIES),
});