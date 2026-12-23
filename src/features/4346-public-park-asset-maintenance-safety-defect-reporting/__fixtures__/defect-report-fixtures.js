/**
 * __fixtures__/defect-report-fixtures.js
 * Fixture data for defect report model tests.
 *
 * These fixtures represent realistic defect report records with provenance
 * tracking, covering various defect types, severities, and statuses.
 * Each report is linked to a park asset via assetId.
 */

import {
  DefectType,
  DefectSeverity,
  DefectReportStatus,
  AssetCategory,
  AssetStatus,
  JURISDICTION,
} from '../models/index.js';

/**
 * Sample defect report fixtures.
 *
 * Each fixture is a DefectReport instance serialized to JSON-friendly form.
 * Defect types cover the main categories: unsafe play equipment, damaged paths,
 * irrigation faults, lighting defects, damaged signage, and damaged amenities.
 * Severities range from low to critical. Statuses track the report lifecycle.
 */
export const DEFECT_REPORT_FIXTURES = [
  {
    reportId: 'DR-2026-DL-001',
    assetId: 'PA-2026-DL-001',
    reportedBy: 'citizen_local',
    reportedAt: '2026-12-01T14:30:00Z',
    defectType: DefectType.UNSAFE_PLAY_EQUIPMENT,
    severity: DefectSeverity.HIGH,
    description:
      'Two swing chains show visible corrosion; one seat is cracked. Area cordoned off.',
    location: 'Swing area, Green Park, Delhi',
    jurisdiction: JURISDICTION.DISTRICT,
    sourceProvenance: {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: '2026-12-01T14:30:00Z',
      verifiedBy: null,
      verificationStatus: 'pending',
      lastVerifiedAt: null,
    },
    versionLastVerified: new Date('2026-12-10'),
    changeHistory: [],
    status: DefectReportStatus.SUBMITTED,
    isActive: true,
  },
  {
    reportId: 'DR-2026-MUM-015',
    assetId: 'PA-2026-MUM-015',
    reportedBy: 'citizen_local',
    reportedAt: '2026-10-15T09:15:00Z',
    defectType: DefectType.DAMAGED_PATH,
    severity: DefectSeverity.MEDIUM,
    description:
      'Pathway surface has several cracks up to 10mm wide and some uneven settling.',
    location: 'Main pathway, Sector 12 Garden, Mumbai',
    jurisdiction: JURISDICTION.MUNICIPAL,
    sourceProvenance: {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: '2026-10-15T09:15:00Z',
      verifiedBy: null,
      verificationStatus: 'under_review',
      lastVerifiedAt: null,
    },
    versionLastVerified: new Date('2026-10-15'),
    changeHistory: [],
    status: DefectReportStatus.UNDER_REVIEW,
    isActive: true,
  },
  {
    reportId: 'DR-2026-CHE-042',
    assetId: 'PA-2026-CHE-042',
    reportedBy: 'citizen_local',
    reportedAt: '2026-08-05T11:00:00Z',
    defectType: DefectType.IRRIGATION_FAULT,
    severity: DefectSeverity.MEDIUM,
    description:
      'Several emitters clogged; water pressure inconsistent across zones. Under review for repair.',
    location: 'Irrigation zone 3, Central Park, Chennai',
    jurisdiction: JURISDICTION.STATE,
    sourceProvenance: {
      type: 'official_record',
      originalSource: 'state_irrigation_dept',
      capturedAt: '2026-08-05T11:00:00Z',
      verifiedBy: 'eng-005',
      verificationStatus: 'under_review',
      lastVerifiedAt: '2026-08-05T11:30:00Z',
    },
    versionLastVerified: new Date('2026-08-05'),
    changeHistory: [],
    status: DefectReportStatus.UNDER_REVIEW,
    isActive: true,
  },
  {
    reportId: 'DR-2026-BLR-008',
    assetId: 'PA-2026-BLR-008',
    reportedBy: 'citizen_local',
    reportedAt: '2026-12-10T16:45:00Z',
    defectType: DefectType.LIGHTING_DEFECT,
    severity: DefectSeverity.LOW,
    description:
      'One faulty LED replaced on 2026-12-15. All lights functional.',
    location: 'Pathway lighting, Tech Park Layout, Bengaluru',
    jurisdiction: JURISDICTION.INSTITUTIONAL,
    sourceProvenance: {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: '2026-12-10T16:45:00Z',
      verifiedBy: 'park-admin-001',
      verificationStatus: 'verified',
      lastVerifiedAt: '2026-12-15T10:00:00Z',
    },
    versionLastVerified: new Date('2026-12-15'),
    changeHistory: [],
    status: DefectReportStatus.RESOLVED,
    isActive: true,
  },
  {
    reportId: 'DR-2026-KOL-012',
    assetId: 'PA-2026-KOL-012',
    reportedBy: 'citizen_local',
    reportedAt: '2021-01-15T10:00:00Z',
    defectType: DefectType.DAMAGED_SIGNAGE,
    severity: DefectSeverity.LOW,
    description:
      'Information signage damaged beyond repair; scheduled for replacement in next budget cycle.',
    location: 'Garden entrance, Eco Garden, Kolkata',
    jurisdiction: JURISDICTION.STATE,
    sourceProvenance: {
      type: 'official_record',
      originalSource: 'state_park_rules',
      capturedAt: '2021-01-15T10:00:00Z',
      verifiedBy: 'admin-001',
      verificationStatus: 'verified',
      lastVerifiedAt: '2021-01-15T10:00:00Z',
    },
    versionLastVerified: new Date('2021-01-15'),
    changeHistory: [],
    status: DefectReportStatus.CLOSED,
    isActive: false,
  },
  {
    reportId: 'DR-2026-ABC-003',
    assetId: 'PA-2026-ABC-003',
    reportedBy: 'citizen_local',
    reportedAt: '2026-06-18T10:15:00Z',
    defectType: DefectType.DAMAGED_AMENITY,
    severity: DefectSeverity.MEDIUM,
    description:
      'Paint peeling on bench frame; table surface has minor water damage. Scheduled maintenance.',
    location: 'Zone B, ABC Municipal Park',
    jurisdiction: JURISDICTION.MUNICIPAL,
    sourceProvenance: {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: '2026-06-18T10:15:00Z',
      verifiedBy: null,
      verificationStatus: 'pending',
      lastVerifiedAt: null,
    },
    versionLastVerified: new Date('2026-06-22'),
    changeHistory: [],
    status: DefectReportStatus.SUBMITTED,
    isActive: true,
  },
];

/**
 * Get fixture by reportId.
 */
export function getReportFixture(reportId) {
  return DEFECT_REPORT_FIXTURES.find(fixture => fixture.reportId === reportId) || null;
}

/**
 * Get reports filtered by defect type.
 */
export function getReportsByDefectType(defectType) {
  return DEFECT_REPORT_FIXTURES.filter(
    fixture => fixture.defectType === defectType
  );
}

/**
 * Get reports filtered by severity.
 */
export function getReportsBySeverity(severity) {
  return DEFECT_REPORT_FIXTURES.filter(
    fixture => fixture.severity === severity
  );
}

/**
 * Get reports filtered by status.
 */
export function getReportsByStatus(status) {
  return DEFECT_REPORT_FIXTURES.filter(fixture => fixture.status === status);
}

/**
 * Get recent reports (within last 30 days).
 */
export function getRecentReports(reports = DEFECT_REPORT_FIXTURES, days = 30) {
  const now = new Date();
  const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return reports.filter(
    fixture => new Date(fixture.reportedAt) >= cutoff
  );
}

/**
 * Get critical/high severity reports that need urgent attention.
 */
export function getUrgentReports(reports = DEFECT_REPORT_FIXTURES) {
  return reports.filter(
    fixture =>
      fixture.severity === DefectSeverity.HIGH ||
      fixture.severity === DefectSeverity.CRITICAL
  );
}