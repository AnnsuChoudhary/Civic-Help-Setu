import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  CHILD_SAFETY_INSTRUCTION,
  EQUIPMENT_REPAIR_STATUSES,
  ParkEquipmentError,
  assertNoChildImagesOrPii,
  correctEquipmentReport,
  createAuthorityInspectionRecord,
  createEquipmentReport,
  filterBoardItems,
  getParkCatalog,
  getSeedBoardState,
  transitionEquipmentReportStatus,
  validateEquipmentReportInput,
} from './parkEquipmentRepairService.js';
import {
  PARK_EQUIPMENT_REPAIR_STORAGE_KEY,
  addParkEquipmentReport,
  editParkEquipmentReport,
  loadParkEquipmentBoardState,
  resetParkEquipmentBoardState,
  updateParkEquipmentReportStatus,
} from './parkEquipmentRepairStorage.js';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';

const NOW_1 = Date.parse('2026-12-18T10:00:00.000Z');
const NOW_2 = Date.parse('2026-12-18T11:30:00.000Z');
const NOW_3 = Date.parse('2026-12-18T14:00:00.000Z');

describe('parkEquipmentRepairService (#3599)', () => {
  it('exposes parks with official maintenance contacts, rules, and safety instruction', () => {
    const catalog = getParkCatalog(NOW_1);
    expect(catalog.length).toBeGreaterThanOrEqual(3);
    expect(CHILD_SAFETY_INSTRUCTION.toLowerCase()).toContain('keep children away');
    for (const park of catalog) {
      expect(park.maintenanceAuthority.name).toBeTruthy();
      expect(park.maintenanceAuthority.officerContact).toContain('@');
      expect(park.parkRules.length).toBeGreaterThan(0);
    }
  });

  describe('input validation', () => {
    it('accepts valid park, equipment category, defect, and observed date', () => {
      const clean = validateEquipmentReportInput(
        {
          parkId: 'park_ka_blr_001',
          equipmentCategory: 'swings',
          observedDefect: 'Broken swing chain hook near north play area.',
          observedDate: '2026-12-17',
        },
        { nowMs: NOW_1 }
      );
      expect(clean.parkId).toBe('park_ka_blr_001');
      expect(clean.equipmentCategory).toBe('swings');
      expect(clean.observedDate).toBe('2026-12-17');
    });

    it('rejects missing park, invalid category, short defect, invalid calendar date, and future date', () => {
      expect(() =>
        validateEquipmentReportInput({ parkId: 'unknown-park' }, { nowMs: NOW_1 })
      ).toThrow(ParkEquipmentError);

      expect(() =>
        validateEquipmentReportInput(
          {
            parkId: 'park_ka_blr_001',
            equipmentCategory: 'rollercoaster',
            observedDefect: 'Loose bolt on swing frame',
            observedDate: '2026-12-17',
          },
          { nowMs: NOW_1 }
        )
      ).toThrow(/equipment category/i);

      expect(() =>
        validateEquipmentReportInput(
          {
            parkId: 'park_ka_blr_001',
            equipmentCategory: 'slides',
            observedDefect: 'Bad',
            observedDate: '2026-12-17',
          },
          { nowMs: NOW_1 }
        )
      ).toThrow(/at least 8 characters/i);

      expect(() =>
        validateEquipmentReportInput(
          {
            parkId: 'park_ka_blr_001',
            equipmentCategory: 'slides',
            observedDefect: 'Cracked slide chute edge near step',
            observedDate: '2026-02-30',
          },
          { nowMs: NOW_1 }
        )
      ).toThrow(/YYYY-MM-DD/i);

      expect(() =>
        validateEquipmentReportInput(
          {
            parkId: 'park_ka_blr_001',
            equipmentCategory: 'slides',
            observedDefect: 'Cracked slide chute edge near step',
            observedDate: '2026-12-25',
          },
          { nowMs: NOW_1 }
        )
      ).toThrow(/future/i);
    });
  });

  describe('privacy boundaries (no child images or personal information)', () => {
    it('rejects image fields, base64 data URIs, and image filenames', () => {
      expect(() =>
        assertNoChildImagesOrPii({
          parkId: 'park_ka_blr_001',
          childImage: 'photo-123',
        })
      ).toThrow(/prohibited/i);

      expect(() =>
        validateEquipmentReportInput(
          {
            parkId: 'park_ka_blr_001',
            equipmentCategory: 'swings',
            observedDefect: 'See attached data:image/png;base64,AAAA1234567890 for broken swing',
            observedDate: '2026-12-17',
          },
          { nowMs: NOW_1 }
        )
      ).toThrow(/image or media/i);

      expect(() =>
        validateEquipmentReportInput(
          {
            parkId: 'park_ka_blr_001',
            equipmentCategory: 'swings',
            observedDefect: 'Broken swing photo saved as child_swing.jpg near gate',
            observedDate: '2026-12-17',
          },
          { nowMs: NOW_1 }
        )
      ).toThrow(/image or media/i);
    });

    it('rejects PII (mobile numbers, Aadhaar, PAN, emails) and child-identifying fields', () => {
      expect(() =>
        validateEquipmentReportInput(
          {
            parkId: 'park_ka_blr_001',
            equipmentCategory: 'slides',
            observedDefect: 'Call me at 9876543210 about the broken slide.',
            observedDate: '2026-12-17',
          },
          { nowMs: NOW_1 }
        )
      ).toThrow(/personal information/i);

      expect(() =>
        validateEquipmentReportInput(
          {
            parkId: 'park_ka_blr_001',
            equipmentCategory: 'slides',
            observedDefect: 'Report by citizen@gmail.com for loose slide rail.',
            observedDate: '2026-12-17',
          },
          { nowMs: NOW_1 }
        )
      ).toThrow(/personal information/i);

      expect(() =>
        assertNoChildImagesOrPii({
          childName: 'Aarav',
          observedDefect: 'Broken slide rail',
        })
      ).toThrow(/prohibited/i);

      expect(() =>
        validateEquipmentReportInput(
          {
            parkId: 'park_ka_blr_001',
            equipmentCategory: 'swings',
            observedDefect: 'My daughter Ananya fell near the broken swing.',
            observedDate: '2026-12-17',
          },
          { nowMs: NOW_1 }
        )
      ).toThrow(/child-identifying/i);
    });

    it('redirects active injury/emergency text without storing it', () => {
      expect(() =>
        validateEquipmentReportInput(
          {
            parkId: 'park_ka_blr_001',
            equipmentCategory: 'lighting_pole',
            observedDefect: 'Child got hurt and is bleeding near open junction box.',
            observedDate: '2026-12-17',
          },
          { nowMs: NOW_1 }
        )
      ).toThrow(/Call 112/i);
    });
  });

  describe('timestamps, corrections, and state transitions', () => {
    it('creates timestamped reports and supports auditable corrections', () => {
      const report = createEquipmentReport(
        {
          parkId: 'park_ka_blr_001',
          equipmentCategory: 'swings',
          observedDefect: 'Left swing seat plank split down the middle.',
          observedDate: '2026-12-17',
        },
        { nowMs: NOW_1 }
      );

      expect(report.status).toBe(EQUIPMENT_REPAIR_STATUSES.REPORTED);
      expect(report.createdAt).toBe('2026-12-18T10:00:00.000Z');
      expect(report.updatedAt).toBe('2026-12-18T10:00:00.000Z');
      expect(report.revisionHistory).toHaveLength(1);

      const corrected = correctEquipmentReport(
        report,
        {
          equipmentCategory: 'climbing_frame',
          observedDefect: 'Upper monkey bar weld cracked near central climbing frame.',
          correctionReason: 'Updated category after closer visual check from outside fence',
        },
        { nowMs: NOW_2 }
      );

      expect(corrected.createdAt).toBe('2026-12-18T10:00:00.000Z');
      expect(corrected.updatedAt).toBe('2026-12-18T11:30:00.000Z');
      expect(corrected.correctionCount).toBe(1);
      expect(corrected.equipmentCategory).toBe('climbing_frame');
      expect(corrected.revisionHistory).toHaveLength(2);
      expect(corrected.revisionHistory[1].changes).toHaveLength(2);
    });

    it('rejects no-op corrections or missing correction reason', () => {
      const report = createEquipmentReport(
        {
          parkId: 'park_ka_blr_001',
          equipmentCategory: 'swings',
          observedDefect: 'Left swing seat plank split down the middle.',
          observedDate: '2026-12-17',
        },
        { nowMs: NOW_1 }
      );

      expect(() =>
        correctEquipmentReport(report, { correctionReason: 'Ok' }, { nowMs: NOW_2 })
      ).toThrow(/Correction reason/i);

      expect(() =>
        correctEquipmentReport(
          report,
          {
            observedDefect: 'Left swing seat plank split down the middle.',
            correctionReason: 'Checking without changing fields',
          },
          { nowMs: NOW_2 }
        )
      ).toThrow(/Change at least one field/i);
    });

    it('enforces valid state transitions: reported -> acknowledged -> verified_repaired', () => {
      const initial = createEquipmentReport(
        {
          parkId: 'park_ka_blr_002',
          equipmentCategory: 'slides',
          observedDefect: 'Slide handrail bolt sheared off at platform top.',
          observedDate: '2026-12-17',
        },
        { nowMs: NOW_1 }
      );

      // Cannot skip acknowledged directly to verified_repaired
      expect(() =>
        transitionEquipmentReportStatus(
          initial,
          {
            nextStatus: EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED,
            authorityUnit: 'BBMP South Zone',
            note: 'Attempted skip transition',
            inspectionRef: 'REF-101',
          },
          { nowMs: NOW_2 }
        )
      ).toThrow(/Cannot transition report from 'reported' to 'verified_repaired'/i);

      const acked = transitionEquipmentReportStatus(
        initial,
        {
          nextStatus: EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED,
          authorityUnit: 'BBMP South Zone Parks Wing',
          note: 'Slide cordoned off; repair team scheduled.',
        },
        { nowMs: NOW_2 }
      );
      expect(acked.status).toBe(EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED);
      expect(acked.acknowledgedAt).toBe('2026-12-18T11:30:00.000Z');

      // Requires inspectionRef to mark verified_repaired
      expect(() =>
        transitionEquipmentReportStatus(
          acked,
          {
            nextStatus: EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED,
            authorityUnit: 'BBMP South Zone Parks Wing',
            note: 'Bolt replaced and tested.',
            inspectionRef: '',
          },
          { nowMs: NOW_3 }
        )
      ).toThrow(/inspection reference ID is required/i);

      const repaired = transitionEquipmentReportStatus(
        acked,
        {
          nextStatus: EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED,
          authorityUnit: 'BBMP South Zone Parks Wing',
          note: 'Bolt replaced and guardrail load-tested safe.',
          inspectionRef: 'BBMP-INSP-2026-77',
        },
        { nowMs: NOW_3 }
      );
      expect(repaired.status).toBe(EQUIPMENT_REPAIR_STATUSES.VERIFIED_REPAIRED);
      expect(repaired.verifiedRepairedAt).toBe('2026-12-18T14:00:00.000Z');
      expect(repaired.statusHistory).toHaveLength(3);

      // Cannot reverse or silently edit once verified_repaired
      expect(() =>
        transitionEquipmentReportStatus(
          repaired,
          {
            nextStatus: EQUIPMENT_REPAIR_STATUSES.REPORTED,
            authorityUnit: 'BBMP South Zone',
            note: 'Reopen attempt',
          },
          { nowMs: NOW_3 }
        )
      ).toThrow(/Cannot transition report/i);

      expect(() =>
        correctEquipmentReport(
          repaired,
          {
            observedDefect: 'Trying to edit verified repaired record.',
            correctionReason: 'Post repair edit',
          },
          { nowMs: NOW_3 }
        )
      ).toThrow(/locked/i);
    });

    it('creates authority inspection records and filters published vs unpublished histories', () => {
      const seed = getSeedBoardState();
      const lodhi = filterBoardItems({
        reports: seed.reports,
        inspections: seed.inspections,
        parkId: 'park_dl_nd_001',
      });
      expect(lodhi.inspections).toHaveLength(0);

      const insp = createAuthorityInspectionRecord(
        {
          parkId: 'park_dl_nd_001',
          equipmentCategory: 'open_gym_fitness',
          inspectorUnit: 'NDMC Safety Inspectorate',
          inspectionRef: 'NDMC-2026-501',
          inspectedDate: '2026-12-18',
          outcome: 'hazard_confirmed',
          summary: 'Cross-trainer pedal pin missing; equipment taped out of service.',
        },
        { nowMs: NOW_1 }
      );

      expect(insp.publishedByAuthority).toBe(true);
      expect(insp.inspectionRef).toBe('NDMC-2026-501');
    });
  });

  describe('storage adapter and allowlist compliance', () => {
    beforeEach(() => {
      resetParkEquipmentBoardState();
      vi.restoreAllMocks();
    });

    it('registers storage key in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
      expect(STORAGE_INVENTORY_ALLOWLIST[PARK_EQUIPMENT_REPAIR_STORAGE_KEY]).toMatchObject({
        storageType: 'localStorage',
        consentRequired: true,
      });
    });

    it('supports report lifecycle in storage and recovers cleanly from corrupt localStorage JSON', () => {
      const created = addParkEquipmentReport(
        {
          parkId: 'park_ka_blr_001',
          equipmentCategory: 'park_bench_seating',
          observedDefect: 'Wooden bench slat broken with protruding screw.',
          observedDate: '2026-12-17',
        },
        { nowMs: NOW_1 }
      );

      const corrected = editParkEquipmentReport(
        created.report.reportId,
        {
          observedDefect: 'Two wooden bench slats broken with exposed screw near fountain.',
          correctionReason: 'Added location detail near fountain',
        },
        { nowMs: NOW_2 }
      );
      expect(corrected.report.correctionCount).toBe(1);

      const acked = updateParkEquipmentReportStatus(
        created.report.reportId,
        {
          nextStatus: EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED,
          authorityUnit: 'Horticulture Maintenance Division',
          note: 'Bench cordoned and scheduled for carpentry repair.',
        },
        { nowMs: NOW_3 }
      );
      expect(acked.report.status).toBe(EQUIPMENT_REPAIR_STATUSES.ACKNOWLEDGED);

      // Simulate corrupt localStorage payload
      vi.stubGlobal('window', {
        localStorage: {
          getItem: () => '{broken-json',
          setItem: () => {},
          removeItem: () => {},
        },
      });
      const recovered = loadParkEquipmentBoardState();
      expect(recovered.storageWarning).toContain('could not be read');
      expect(recovered.state.reports.length).toBeGreaterThan(0);
    });
  });
});
