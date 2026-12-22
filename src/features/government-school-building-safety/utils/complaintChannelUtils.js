/**
 * @file complaintChannelUtils.js
 * @description Utility functions for complaint channel management,
 * authority mapping, and escalation routing for the Government School
 * Building Safety and Essential Facilities Audit feature (#4310).
 */

import {
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
  INSPECTION_DIMENSIONS,
  DIMENSION_META,
  AUDIT_STATUSES,
  AUDIT_STATUS_LABELS,
  ALLOWED_STATUS_TRANSITIONS,
  canTransitionAuditStatus,
} from '../schemas/governmentSchoolBuildingSafetySchema.js';

/**
 * Maps a dimension to the primary complaint channel for reporting.
 * Each inspection dimension has a default tier and authority responsible
 * for resolution.
 */
export function getComplaintChannelForDimension(dimensionId) {
  const channelMap = {
    classrooms: {
      id: 'CH-STATE-ED',
      tier: 'Tier 2 • State Education Department',
      name: {
        standard: 'State Education Department - School Infrastructure',
        plain: 'State Education Department - School Infrastructure',
      },
      whenToUse: {
        standard:
          'Classroom shortages, structural damage, or unusable classrooms requiring civil works or grant allocation.',
        plain:
          'Report when classrooms are overcrowded, have structural damage, or are otherwise unusable.',
      },
      requiredEvidence: {
        standard:
          'Dimension value, photographic evidence (no students), room count, and proposed capacity fix.',
        plain:
          'Share photos (without children) of the classroom condition, how many students are affected, and the repair needed.',
      },
      expectedResponseWindow: '30–45 days (state infrastructure sanction)',
      jurisdiction: 'state',
      portalUrl: 'https://samagra.education.gov.in/',
    },
    sanitation: {
      id: 'CH-DISTRICT-WASH',
      tier: 'Tier 2 • District Water & Sanitation',
      name: {
        standard: 'District Water & Sanitation Authority',
        plain: 'District Water & Sanitation Authority',
      },
      whenToUse: {
        standard:
          'Blocked toilets, missing handwashing facilities, or sanitation shortfalls below RTE norms.',
        plain:
          'Report when toilets are non-functional, missing, or handwashing stations are absent.',
      },
      requiredEvidence: {
        standard:
          'Dimension value, count of non-functional units, photos (facility-only), and SMC resolution request.',
        plain:
          'Note how many toilets are broken, take photos of the facility (no children), and request SMC action.',
      },
      expectedResponseWindow: '15–30 days (repair cycle)',
      jurisdiction: 'district',
      portalUrl: 'https://samagra.education.gov.in/',
    },
    drinkingWater: {
      id: 'CH-JJM-PHED',
      tier: 'Tier 2 • Jal Jeevan Mission / PHED',
      name: {
        standard: 'Jal Jeevan Mission / Public Health Engineering Dept',
        plain: 'Jal Jeevan Mission / Local Water Department',
      },
      whenToUse: {
        standard:
          'Dry piped connections, contaminated water, failed FTK tests, or damaged borewell/overhead tank plumbing.',
        plain:
          'Report when school water taps are dry, water looks dirty, or the tank leaks.',
      },
      requiredEvidence: {
        standard:
          'Tap count vs. working taps, FTK test date & parameters, tank cleaning log gap.',
        plain:
          'Note how many taps work, the date and result of any water test, and when the tank was last cleaned.',
      },
      expectedResponseWindow: '7–21 days (urgent priority for unsafe drinking water)',
      jurisdiction: 'district',
      portalUrl: 'https://jaljeevanmission.gov.in/',
    },
    electricalSafety: {
      id: 'CH-STATE-ELECTRICAL',
      tier: 'Tier 2 • State Electrical Inspector',
      name: {
        standard: 'State Electrical Inspectorate',
        plain: 'State Electrical Inspectorate',
      },
      whenToUse: {
        standard:
          'Exposed wiring, outdated electrical panels, lack of ELCB/MCB protection, or other electrical hazards.',
        plain:
          'Report when wiring is exposed, panels are old, or there is no electrical safety protection.',
      },
      requiredEvidence: {
        standard:
          'Dimension value, photos of electrical fixtures (no students), description of hazard, and prior complaint reference.',
        plain:
          'Share photos (without children) of the electrical issue and describe the hazard.',
      },
      expectedResponseWindow: '15–30 days (inspection & rectification)',
      jurisdiction: 'district',
      portalUrl: 'https:// powerdept.gov.in/', // Placeholder - state specific
    },
    fireExits: {
      id: 'CH-DISTRICT-DMA',
      tier: 'Tier 2 • District Disaster Management Authority',
      name: {
        standard: 'District Disaster Management Authority',
        plain: 'District Disaster Management Authority',
      },
      whenToUse: {
        standard:
          'Blocked or locked fire exits, missing fire extinguishers, or inadequate evacuation routes.',
        plain:
          'Report when fire exits are blocked, locked, or there are not enough exits for the school size.',
      },
      requiredEvidence: {
        standard:
          'Dimension value, photos of fire exits (no students), count of fire extinguishers, and evacuation route description.',
        plain:
          'Photo the exits (no children), count extinguishers, and describe the evacuation routes.',
      },
      expectedResponseWindow: '15–45 days (inspection & compliance)',
      jurisdiction: 'district',
      portalUrl: 'https://ndma.gov.in/',
    },
    ramps: {
      id: 'CH-STATE-RPWD',
      tier: 'Tier 2 • State RPwD / Accessibility',
      name: {
        standard: 'State RPwD Act Implementation Committee',
        plain: 'State RPwD Act Implementation Committee',
      },
      whenToUse: {
        standard:
          'Ramps too steep, missing handrails, doorway widths below RPwD minimum, or inaccessible toilet fittings.',
        plain:
          'Report when ramps are steep, rails are missing, or doors are too narrow for wheelchairs.',
      },
      requiredEvidence: {
        standard:
          'Dimension value, ramp slope measurement, handrail presence, doorway width, and photos (facility-only).',
        plain:
          'Measure the ramp slope, check for handrails, measure doorway width, and share facility photos (no children).',
      },
      expectedResponseWindow: '30–60 days (civil remediation)',
      jurisdiction: 'state',
      portalUrl: 'https://disabilityaffairs.gov.in/',
    },
    repairFollowUp: {
      id: 'CH-BEO-DEO',
      tier: 'Tier 2 • Block Education Officer / DEO',
      name: {
        standard: 'Block Education Officer (BEO) / District Education Officer (DEO)',
        plain: 'Block or District Education Officer (BEO / DEO)',
      },
      whenToUse: {
        standard:
          'Any unresolved infrastructure issue after SMC escalation, or issues requiring block/district level work order sanction.',
        plain:
          'Use if the school committee did not fix an issue, or for bigger needs like missing ramps, unsafe wiring, leaking roofs, or missing textbooks.',
      },
      requiredEvidence: {
        standard:
          'Structured observation log with school code, prior SMC submission date, measurements/counts, and safety severity.',
        plain:
          'Share your structured report with the school code, date you informed the SMC, exact counts/measurements, and why it affects student safety.',
      },
      expectedResponseWindow: '15–30 days (inspection & work-order sanction)',
      jurisdiction: 'district',
      portalUrl: 'https://samagra.education.gov.in/',
    },
  };

  return channelMap[dimensionId] || {
    id: 'CH-INSTITUTIONAL',
    tier: 'Tier 3 • Institutional Authority',
    name: {
      standard: 'Institutional Authority',
      plain: 'Institutional Authority',
    },
    whenToUse: {
      standard: 'Issues not covered by standard channels',
      plain: 'Issues not covered by standard channels',
    },
    requiredEvidence: {
      standard: 'Detailed observation log with all available facts',
      plain: 'Detailed observation log with all available facts',
    },
    expectedResponseWindow: 'Variable (case-dependent)',
    jurisdiction: 'institutional',
    portalUrl: '',
  };
}

/**
 * Gets all available complaint channels for an audit record,
 * filtered by the dimensions that have data.
 */
export function getAvailableChannelsForAudit(auditRecord) {
  if (!auditRecord) return [];

  const dimensions = auditRecord.inspectionDimensions || {};
  const channels = [];

  for (const dim of INSPECTION_DIMENSIONS) {
    if (dimensions[dim] !== undefined && dimensions[dim] !== null) {
      const channel = getComplaintChannelForDimension(dim);
      channels.push(channel);
    }
  }

  // Remove duplicates (same channel can be recommended for multiple dimensions)
  const uniqueChannels = channels.filter(
    (channel, index, self) => self.findIndex(c => c.id === channel.id) === index
  );

  return uniqueChannels;
}

/**
 * Determines the recommended escalation path for an audit observation.
 * Returns the primary authority and tier level.
 */
export function getEscalationPathForObservation(dimensionId, severity = 'advisory') {
  const channel = getComplaintChannelForDimension(dimensionId);

  // Base escalation on severity and dimension
  const escalation = {
    primaryAuthority: channel.jurisdiction,
    tier: channel.tier,
    portalUrl: channel.portalUrl,
  };

  // Add severity-based adjustments
  if (severity === 'critical') {
    escalation.immediateAction = true;
    escalation.fallbackChannels = [
      getComplaintChannelForDimension('fireExits'),
      getComplaintChannelForDimension('electricalSafety'),
    ];
  } else if (severity === 'moderate') {
    escalation.fallbackChannels = [
      getComplaintChannelForDimension('repairFollowUp'),
    ];
  }

  return escalation;
}

/**
 * Validates that an audit status transition is allowed according to
 * statutory rules. Enforces the invariant that ACKNOWLEDGED -> RESOLVED
 * is not allowed without a documented field inspection or interim safety measure.
 */
export function validateAuditStatusTransition(currentStatus, targetStatus) {
  if (!currentStatus || !targetStatus) {
    return {
      valid: false,
      error: 'Both currentStatus and targetStatus are required.',
    };
  }

  if (currentStatus === targetStatus) {
    return {
      valid: false,
      error: `Audit is already in status "${AUDIT_STATUS_LABELS[currentStatus] || currentStatus}".`,
    };
  }

  // Explicit check for the key acceptance criterion rule
  if (
    currentStatus === AUDIT_STATUSES.ACKNOWLEDGED &&
    targetStatus === AUDIT_STATUSES.RESOLVED
  ) {
    return {
      valid: false,
      error:
        'A report cannot be marked resolved solely because it was acknowledged. A verified site inspection or interim safety measure must be documented first.',
    };
  }

  const allowedNext = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
  if (!allowedNext.includes(targetStatus)) {
    return {
      valid: false,
      error: `Illegal state transition from "${AUDIT_STATUS_LABELS[currentStatus] || currentStatus}" to "${AUDIT_STATUS_LABELS[targetStatus] || targetStatus}".`,
    };
  }

  return { valid: true };
}

/**
 * Generates a plain-language description of the audit status transition.
 */
export function getStatusTransitionDescription(currentStatus, targetStatus) {
  const transition = validateAuditStatusTransition(currentStatus, targetStatus);

  if (!transition.valid) {
    return `Invalid transition: ${transition.error}`;
  }

  const transitions = {
    [AUDIT_STATUSES.REPORTED]: 'Submitted audit report → acknowledged by authority',
    [AUDIT_STATUSES.ACKNOWLEDGED]: 'Acknowledged by authority → inspection scheduled or conducted',
    [AUDIT_STATUSES.INSPECTION_SCHEDULED]: 'Field inspection scheduled → inspection completed',
    [AUDIT_STATUSES.INSPECTED]: 'Site inspection completed → interim measure or resolution',
    [AUDIT_STATUSES.INTERIM_MEASURE_IMPLEMENTED]: 'Interim safety measure implemented → permanent resolution',
    [AUDIT_STATUSES.RESOLVED]: 'Permanently resolved → audit closed',
    [AUDIT_STATUSES.TRANSFERRED]: 'Jurisdiction transferred to another authority',
  };

  const fromLabel = AUDIT_STATUS_LABELS[currentStatus] || currentStatus;
  const toLabel = AUDIT_STATUS_LABELS[targetStatus] || targetStatus;

  const fromDesc = transitions[currentStatus] || `status: ${fromLabel}`;
  const toDesc = transitions[targetStatus] || `status: ${toLabel}`;

  return `${fromDesc} → ${toDesc}`;
}

/**
 * Checks if an audit can be safely resolved from its current status.
 * Returns true only if the transition is allowed and proper documentation exists.
 */
export function canAuditBeResolved(auditRecord) {
  if (!auditRecord || !auditRecord.status) return false;

  // Must not be in a state that allows immediate resolution
  const validTransitions = [
    AUDIT_STATUSES.INSPECTED,
    AUDIT_STATUSES.INTERIM_MEASURE_IMPLEMENTED,
  ];

  if (!validTransitions.includes(auditRecord.status)) return false;

  // Check that inspection dimensions have data (not all null)
  const dimensions = auditRecord.inspectionDimensions || {};
  const hasData = Object.values(dimensions).some(
    (v) => v !== null && v !== undefined
  );

  if (!hasData) return false;

  // Check that source provenance is verified
  const source = auditRecord.sourceProvenance || {};
  if (source.isVerifiedOfficial !== true) return false;

  return true;
}

export default {
  getComplaintChannelForDimension,
  getAvailableChannelsForAudit,
  getEscalationPathForObservation,
  validateAuditStatusTransition,
  getStatusTransitionDescription,
  canAuditBeResolved,
};