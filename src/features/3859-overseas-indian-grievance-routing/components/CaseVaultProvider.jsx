/**
 * Case Vault Provider
 * 
 * Context provider for managing case vault state across the application.
 * Handles case data, version history, export configuration, and expiry controls.
 */

import { createCaseVault, createVersion, validateCaseVault } from '../schemas/case-vault-schema.js';

// Initial state for the case vault
const initialState = {
  currentCase: null,
  versionHistory: [],
  isEditing: false,
  isExporting: false,
  isStale: false,
  showRedactionChecklist: false,
  showExpiryControls: false,
};

/**
 * Reduces case vault actions.
 * @param {Object} state - Current state
 * @param {Object} action - Action to perform
 * @returns {Object} New state
 */
function caseVaultReducer(state, action) {
  switch (action.type) {
    case 'SET_CURRENT_CASE':
      return {
        ...state,
        currentCase: action.caseVault,
        versionHistory: action.caseVault.versionHistory,
        isStale: action.caseVault.isStale || false,
        updatedAt: action.caseVault.updatedAt,
      };

    case 'UPDATE_CASE':
      if (!state.currentCase) return state;
      const updatedCase = {
        ...state.currentCase,
        ...action.updates,
        updatedAt: new Date().toISOString(),
      };
      const validationErrors = validateCaseVault(updatedCase);
      if (validationErrors.length > 0) {
        console.error('Validation errors during update:', validationErrors);
        return state;
      }
      return {
        ...state,
        currentCase: updatedCase,
        versionHistory: [...(state.versionHistory || []), {
          version: `${(state.versionHistory.length || 0) + 1}.0.0`,
          createdAt: new Date().toISOString(),
          createdBy: action.by || 'system',
          changes: action.updatesChanges || 'Updated case record',
        }],
      };

    case 'ADD_VERSION':
      if (!state.currentCase) return state;
      const newVersion = createVersion(state.currentCase, {
        changes: options.changes,
        createdBy: options.by,
      });
      return {
        ...state,
        versionHistory: [...(state.versionHistory || []), newVersion],
        currentCase: {
          ...state.currentCase,
          versionHistory: [...state.currentCase.versionHistory, newVersion],
          updatedAt: new Date().toISOString(),
        },
      };

    case 'TOGGLE_EDIT':
      return {
        ...state,
        isEditing: action.enabled,
      };

    case 'TOGGLE_EXPORT':
      return {
        ...state,
        isExporting: action.enabled,
      };

    case 'SET_STALE':
      return {
        ...state,
        isStale: action.isStale,
      };

    case 'TOGGLE_REDACTION_CHECKLIST':
      return {
        ...state,
        showRedactionChecklist: action.show,
      };

    case 'TOGGLE_EXPIRY_CONTROLS':
      return {
        ...state,
        showExpiryControls: action.show,
      };

    case 'UPDATE_REDACTION':
      if (!state.currentCase) return state;
      const fieldName = action.fieldName;
      const existingRedaction = (state.currentCase.redactionChecklist || []).find(
        item => item.fieldName === fieldName
      );

      let updatedRedactionChecklist;
      if (existingRedaction) {
        updatedRedactionChecklist = state.currentCase.redactionChecklist.map(
          item => item.fieldName === fieldName
            ? { ...item, redacted: action.redacted, redactionReason: action.reason, redactedBy: action.by, redactedAt: new Date().toISOString() }
            : item
        );
      } else {
        updatedRedactionChecklist = [
          ...(state.currentCase.redactionChecklist || []),
          {
            fieldName,
            redacted: action.redacted,
            redactionReason: action.reason,
            redactedBy: action.by,
            redactedAt: new Date().toISOString(),
          },
        ];
      }

      const updatedCase = {
        ...state.currentCase,
        redactionChecklist: updatedRedactionChecklist,
        updatedAt: new Date().toISOString(),
      };

      return {
        ...state,
        currentCase: updatedCase,
      };

    default:
      return state;
  }
}

export { caseVaultReducer, initialState };