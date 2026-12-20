/**
 * src/services/parkEquipmentRepairStorage.js
 *
 * Offline-first local storage adapter for Public Park Equipment Repair and Inspection History Board (#3599).
 * Uses sensitiveStorageGuardService allowlist + leak guard before persisting any state.
 */

import {
  correctEquipmentReport,
  createAuthorityInspectionRecord,
  createEquipmentReport,
  migrateBoardState,
  transitionEquipmentReportStatus,
} from './parkEquipmentRepairService.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';

export const PARK_EQUIPMENT_REPAIR_STORAGE_KEY = 'civicbridge_park_equipment_repair_v1';

let memoryFallback = null;

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore restricted storage access
  }
  return null;
}

export function loadParkEquipmentBoardState() {
  const storage = getStorage();
  if (storage) {
    try {
      const raw = storage.getItem(PARK_EQUIPMENT_REPAIR_STORAGE_KEY);
      if (raw) {
        return {
          state: migrateBoardState(JSON.parse(raw)),
          storageWarning: '',
        };
      }
    } catch {
      return {
        state: migrateBoardState(memoryFallback),
        storageWarning: 'Saved local board data could not be read; loaded verified baseline records instead.',
      };
    }
  }
  return {
    state: migrateBoardState(memoryFallback),
    storageWarning: '',
  };
}

export function saveParkEquipmentBoardState(nextState) {
  const migrated = migrateBoardState(nextState);
  memoryFallback = migrated;
  const storage = getStorage();
  let persistedToLocalStorage = false;
  if (storage) {
    persistedToLocalStorage = safeStorageWrite(PARK_EQUIPMENT_REPAIR_STORAGE_KEY, migrated, storage);
  }
  return {
    state: migrated,
    persistedToLocalStorage,
  };
}

export function resetParkEquipmentBoardState() {
  memoryFallback = null;
  const storage = getStorage();
  if (storage) {
    try {
      storage.removeItem(PARK_EQUIPMENT_REPAIR_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}

export function addParkEquipmentReport(input, options = {}) {
  const { state } = loadParkEquipmentBoardState();
  const report = createEquipmentReport(input, options);
  const { state: saved, persistedToLocalStorage } = saveParkEquipmentBoardState({
    ...state,
    reports: [report, ...state.reports],
  });
  return { report, state: saved, persistedToLocalStorage };
}

export function editParkEquipmentReport(reportId, patch, options = {}) {
  const { state } = loadParkEquipmentBoardState();
  const existing = state.reports.find((r) => r.reportId === reportId);
  const updated = correctEquipmentReport(existing, patch, options);
  const { state: saved, persistedToLocalStorage } = saveParkEquipmentBoardState({
    ...state,
    reports: state.reports.map((r) => (r.reportId === reportId ? updated : r)),
  });
  return { report: updated, state: saved, persistedToLocalStorage };
}

export function updateParkEquipmentReportStatus(reportId, transitionInput, options = {}) {
  const { state } = loadParkEquipmentBoardState();
  const existing = state.reports.find((r) => r.reportId === reportId);
  const updated = transitionEquipmentReportStatus(existing, transitionInput, options);
  const { state: saved, persistedToLocalStorage } = saveParkEquipmentBoardState({
    ...state,
    reports: state.reports.map((r) => (r.reportId === reportId ? updated : r)),
  });
  return { report: updated, state: saved, persistedToLocalStorage };
}

export function addAuthorityInspectionRecord(input, options = {}) {
  const { state } = loadParkEquipmentBoardState();
  const inspection = createAuthorityInspectionRecord(input, options);
  const { state: saved, persistedToLocalStorage } = saveParkEquipmentBoardState({
    ...state,
    inspections: [inspection, ...state.inspections],
  });
  return { inspection, state: saved, persistedToLocalStorage };
}
