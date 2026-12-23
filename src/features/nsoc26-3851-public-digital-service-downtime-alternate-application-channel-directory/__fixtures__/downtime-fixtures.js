//
// Synthetic fixtures for the Public Digital Service Downtime and Alternate Application Channel Directory (#3851).
// These are clearly marked as synthetic and are replaced through the editor.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3851
//

/** Sample downtime event - synthetic data. */
export const SAMPLE_DOWNTIME_EVENT = {
  id: 'downtime_sample_1',
  state: 'published',
  synthetic: true,
  version: 1,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  serviceUrl: 'https://example.gov.in/portal',
  authority: 'Example Municipal Corporation',
  impact: 'Online application portal unavailable',
  sourceUrl: 'https://example.gov.in/portal-status',
  lastVerifiedAt: '2026-12-01',
  history: [
    { version: 1, at: '2026-12-01T00:00:00Z', by: 'System seed', action: 'created', changes: [] },
  ],
};

/** Sample alternate channel - synthetic data. */
export const SAMPLE_ALTERNATE_CHANNEL = {
  id: 'channel_sample_1',
  state: 'published',
  synthetic: true,
  version: 1,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  name: 'Example State Portal Fallback',
  channelType: 'website',
  channelUrl: 'https://fallback.example.gov.in',
  authority: 'Example State Government',
  jurisdiction: 'Example State',
  sourceUrl: 'https://example.gov.in/fallback-scheme',
  lastVerifiedAt: '2026-12-01',
  history: [
    { version: 1, at: '2026-12-01T00:00:00Z', by: 'System seed', action: 'created', changes: [] },
  ],
};

/** Sample anti-phishing entry - synthetic data. */
export const SAMPLE_ANTI_PHISHING_ENTRY = {
  id: 'anti_phishing_sample_1',
  state: 'verified',
  synthetic: true,
  version: 1,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  suspiciousUrl: 'http://fake-example-portal.in',
  legitimateUrl: 'https://example.gov.in/portal',
  explanation: 'This domain mimics the official portal to collect applicant credentials.',
  userProvidedContext: 'Received SMS with this link claiming to update application status.',
  lastVerifiedAt: '2026-12-01',
  history: [
    { version: 1, at: '2026-12-01T00:00:00Z', by: 'System seed', action: 'created', changes: [] },
  ],
};

/** Full seed state for testing. */
export const SEED_STATE = {
  schemaVersion: 1,
  records: [SAMPLE_DOWNTIME_EVENT],
};

/** Full alternate channel seed state for testing. */
export const ALTERNATE_SEED_STATE = {
  schemaVersion: 1,
  records: [SAMPLE_ALTERNATE_CHANNEL],
};

/** Full anti-phishing seed state for testing. */
export const ANTI_PHISHING_SEED_STATE = {
  schemaVersion: 1,
  records: [SAMPLE_ANTI_PHISHING_ENTRY],
};