import { describe, it, expect } from 'vitest';
import {
  AUDIT_STATUSES,
  AUDIT_STATUS_LABELS,
  ALLOWED_STATUS_TRANSITIONS,
  canTransitionAuditStatus,
} from '../schemas/governmentSchoolBuildingSafetySchema.js';
import {
  getComplaintChannelForDimension,
  getAvailableChannelsForAudit,
  getEscalationPathForObservation,
  validateAuditStatusTransition,
  getStatusTransitionDescription,
  canAuditBeResolved,
} from '../utils/complaintChannelUtils.js';

describe('Government School Building Safety - Complaint Channel Utils', () => {
  describe('getComplaintChannelForDimension', () => {
    it('should return a channel for classrooms dimension', () => {
      const channel = getComplaintChannelForDimension('classrooms');
      expect(channel).toBeDefined();
      expect(channel.id).toBeDefined();
      expect(channel.tier).toBeDefined();
      expect(channel.jurisdiction).toBeDefined();
    });

    it('should return a channel for fireExits dimension', () => {
      const channel = getComplaintChannelForDimension('fireExits');
      expect(channel).toBeDefined();
      expect(channel.id).toBe('CH-DISTRICT-DMA');
    });
  });

  describe('getAvailableChannelsForAudit', () => {
    it('should return channels for dimensions with data', () => {
      const auditRecord = {
        inspectionDimensions: {
          classrooms: 75,
          sanitation: 60,
          drinkingWater: 70,
          electricalSafety: 80,
          fireExits: 90,
          ramps: 55,
          repairFollowUp: 40,
        },
      };
      const channels = getAvailableChannelsForAudit(auditRecord);
      expect(channels.length).toBeGreaterThan(0);
    });

    it('should return empty array for audit with no dimension data', () => {
      const auditRecord = {
        inspectionDimensions: {
          classrooms: null,
          sanitation: null,
          drinkingWater: null,
          electricalSafety: null,
          fireExits: null,
          ramps: null,
          repairFollowUp: null,
        },
      };
      const channels = getAvailableChannelsForAudit(auditRecord);
      expect(channels.length).toBe(0);
    });
  });

  describe('getEscalationPathForObservation', () => {
    it('should return escalation path for classrooms dimension', () => {
      const path = getEscalationPathForObservation('classrooms', 'critical');
      expect(path).toBeDefined();
      expect(path.primaryAuthority).toBeDefined();
    });

    it('should return escalation path with fallback channels for critical severity', () => {
      const path = getEscalationPathForObservation('electricalSafety', 'critical');
      expect(path.immediateAction).toBe(true);
      expect(path.fallbackChannels).toBeDefined();
    });
  });

  describe('validateAuditStatusTransition', () => {
    it('should allow REPORTED -> ACKNOWLEDGED', () => {
      const result = validateAuditStatusTransition(AUDIT_STATUSES.REPORTED, AUDIT_STATUSES.ACKNOWLEDGED);
      expect(result.valid).toBe(true);
    });

    it('should disallow REPORTED -> RESOLVED', () => {
      const result = validateAuditStatusTransition(AUDIT_STATUSES.REPORTED, AUDIT_STATUSES.RESOLVED);
      expect(result.valid).toBe(false);
    });

    it('should allow ACKNOWLEDGED -> INSPECTION_SCHEDULED', () => {
      const result = validateAuditStatusTransition(AUDIT_STATUSES.ACKNOWLEDGED, AUDIT_STATUSES.INSPECTION_SCHEDULED);
      expect(result.valid).toBe(true);
    });

    it('should disallow ACKNOWLEDGED -> RESOLVED (key acceptance criterion)', () => {
      const result = validateAuditStatusTransition(AUDIT_STATUSES.ACKNOWLEDGED, AUDIT_STATUSES.RESOLVED);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('cannot be marked resolved solely because it was acknowledged');
    });
  });

  describe('canAuditBeResolved', () => {
    it('should return true for INSPECTED status with dimension data', () => {
      const result = canAuditBeResolved({
        status: AUDIT_STATUSES.INSPECTED,
        inspectionDimensions: {
          classrooms: 75,
          sanitation: 60,
          drinkingWater: 70,
          electricalSafety: 80,
          fireExits: 90,
          ramps: 55,
          repairFollowUp: 40,
        },
        sourceProvenance: {
          isVerifiedOfficial: true,
        },
      });
      expect(result).toBe(true);
    });

    it('should return false for REPORTED status', () => {
      const result = canAuditBeResolved({
        status: AUDIT_STATUSES.REPORTED,
        inspectionDimensions: {
          classrooms: 75,
          sanitation: 60,
          drinkingWater: 70,
          electricalSafety: 80,
          fireExits: 90,
          ramps: 55,
          repairFollowUp: 40,
        },
        sourceProvenance: {
          isVerifiedOfficial: true,
        },
      });
      expect(result).toBe(false);
    });
  });
});
