import { describe, it, expect } from 'vitest';
import {
  GOV_SCHOOL_AUDIT_SCHEMA_VERSION,
} from '../schemas/governmentSchoolBuildingSafetySchema.js';

describe('source utils test', () => {
  it('can load schema version', () => {
    expect(GOV_SCHOOL_AUDIT_SCHEMA_VERSION).toBe('1.0.0');
  });
});
