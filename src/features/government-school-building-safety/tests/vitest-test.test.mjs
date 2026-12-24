import { describe, it, expect } from 'vitest';
import {
  GOV_SCHOOL_AUDIT_SCHEMA_VERSION,
  SUPPORTED_SCHEMA_VERSIONS,
  INSPECTION_DIMENSIONS,
  DIMENSION_META,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
  AUDIT_STATUSES,
  AUDIT_STATUS_LABELS,
  ALLOWED_STATUS_TRANSITIONS,
  canTransitionAuditStatus,
} from './schemas/governmentSchoolBuildingSafetySchema.js';

describe('test', () => {
  it('should load schema', () => {
    expect(GOV_SCHOOL_AUDIT_SCHEMA_VERSION).toBe('1.0.0');
  });
});
