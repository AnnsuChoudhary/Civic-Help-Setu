/**
 * CaseVaultMain
 * 
 * Main component for the offline civic case vault interface.
 * Provides offline-first case notes and document metadata management
 * with encrypted export and expiry controls.
 */

import { useContext, useReducer } from 'react';
import { caseVaultReducer, initialState } from './CaseVaultProvider.jsx';
import { clsx } from '../utils/index.js';

/**
 * CaseVaultMain - Main component for the case vault workflow.
 * 
 * Features:
 * - Offline-first case data management
 * - Version history tracking
 * - Encrypted export configuration
 * - Retention and expiry controls
 * - Redaction checklist
 * - Access control management
 * - Mobile-first responsive design
 * - Keyboard navigation support
 * - Screen reader semantics
 */
export function CaseVaultMain({ initialCase }) {
  const [state, dispatch] = useReducer(caseVaultReducer, initialState, () => ({
    currentCase: initialCase || null,
  }));

  const caseVault = state.currentCase;

  // Compute derived state
  const canExport = caseVault && state.isExporting
    ? caseVault.exportConfig?.enabled
    : false;

  const daysUntilExpiry = caseVault && caseVault.retention.autoExpiry
    ? Math.max(0, Math.ceil((new Date(caseVault.retention.expiryDate || Date.now() + 86400000).getTime() - Date.now()) / 86400000))
    : null;

  const isExportDisabled = !caseVault || !caseVault.exportConfig?.enabled;

  // Handle export click
  const handleExport = () => {
    if (!caseVault || !caseVault.exportConfig?.enabled) return;
    dispatch({ type: 'TOGGLE_EXPORT', enabled: true });
    // Trigger encrypted export logic
    window.dispatchEvent(new CustomEvent('case-vault-export', {
      detail: { caseId: caseVault.id, format: caseVault.exportConfig.format },
    }));
  };

  // Handle redaction toggle
  const handleRedactionToggle = (fieldName) => {
    dispatch({
      type: 'UPDATE_REDACTION',
      fieldName,
      redacted: !((caseVault.redactionChecklist || []).find(r => r.fieldName === fieldName)?.redacted || false),
      reason: `Redaction ${((caseVault.redactionChecklist || []).find(r => r.fieldName === fieldName)?.redacted ? 'removed' : 'applied')}`,
      by: 'current-user',
    });
  };

  // Handle expiry control toggle
  const handleExpiryToggle = () => {
    dispatch({ type: 'TOGGLE_EXPIRY_CONTROLS', show: !state.showExpiryControls });
  };

  return (
    <div className="case-vault-main min-h-screen bg-background text-foreground">
      <header className="border-b border-border px-4 py-3">
        <h1 className="text-2xl font-semibold">
          <svg className="inline mr-2 align-middle" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          Civic Case Vault
        </h1>
      </header>

      <main className="p-4 overflow-auto">
        {caseVault ? renderCaseView(caseVault, state, dispatch) : renderEmptyState()}
      </main>
    </div>
  );
}

/**
 * Render the empty state when no case is loaded.
 */
function renderEmptyState() {
  return (
    <div className="empty-state py-12 text-center">
      <svg className="mx-auto mb-4 text-muted" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
        <line x1="3" y1="9" x2="21" y2="9"></line>
        <line x1="3" y1="15" x2="21" y2="15"></line>
        <line x1="9" y1="3" x2="9" y2="21"></line>
        <line x1="15" y1="3" x2="15" y2="21"></line>
      </svg>
      <h2 className="text-xl font-medium mb-2">No Case Selected</h2>
      <p className="text-muted-foreground mb-6">
        Start a new civic case or select an existing one to manage case notes and document metadata offline.
      </p>
      <button
        onClick={() => window.dispatchEvent(new CustomEvent('new-case-vault'))}
        className="btn-primary"
      >
        Create New Case
      </button>
    </div>
  );
}

/**
 * Render the main case view with all controls.
 */
function renderCaseView(caseVault, state, dispatch) {
  const isStale = state.isStale || caseVault.isStale;
  const daysUntilExpiry = caseVault.retention.autoExpiry
    ? Math.max(0, Math.ceil((new Date(caseVault.retention.expiryDate || Date.now() + 86400000).getTime() - Date.now()) / 86400000))
    : null;

  return (
    <div className="space-y-4">
      {/* Case metadata section */}
      <div className="p-4 rounded border border-border">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-foreground mb-1">Case ID</label>
            <p className="font-mono text-muted-foreground">{caseVault.id}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1">Status</label>
            <span className={`px-2 inline-flex text-xs rounded ${caseVault.status === 'open' ? 'bg-primary-100 text-primary-800' : caseVault.status === 'resolved' ? 'bg-success-100 text-success-800' : caseVault.status === 'closed' ? 'bg-muted-100 text-foreground' : 'bg-info-100 text-info-800'}`}>
              {caseVault.status}
            </span>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1">Category</label>
            <span className="px-2 inline-flex text-xs rounded {caseVault.category === 'grievance' ? 'bg-primary-100 text-primary-800' : caseVault.category === 'permit' ? 'bg-success-100 text-success-800' : 'bg-muted-100 text-foreground'}">
              {caseVault.category}
            </span>
          </div>
          {caseVault.sourceProvenance && (
            <div>
              <label className="text-sm font-medium text-foreground mb-1">Source</label>
              <p className="text-sm text-muted-foreground truncate max-w-xs">
                {caseVault.sourceProvenance.sourceName}
              </p>
            </div>
          )}
          {caseVault.exportConfig?.enabled && (
            <div>
              <label className="text-sm font-medium text-foreground mb-1">Export</label>
              <button
                onClick={handleExport}
                disabled={isExportDisabled}
                className="px-2 py-1 text-xs text-primary-600 hover:text-primary-800 rounded"
                aria-label="Export case data as {caseVault.exportConfig.format}"
              >
                Export
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Title and description */}
      {caseVault.title && (
        <div>
          <h2 className="text-lg font-semibold mb-2">{caseVault.title}</h2>
          {caseVault.description && (
            <p className="text-muted-foreground line-clamp-3">{caseVault.description}</p>
          )}
        </div>
      )}

      {/* Version history */}
      {caseVault.versionHistory.length > 0 && (
        <div>
          <h3 className="text-sm font-medium mb-2">Version History</h3>
          <ul className="text-xs text-muted-foreground space-y-1">
            {caseVault.versionHistory.map((v, idx) => (
              <li key={v.version} className="border-b pb-1 pt-1">
                <strong>v{v.version}</strong> {v.createdAt ? new Date(v.createdAt).toLocaleDateString() : ''} by {v.createdBy || 'system'}
                {v.changes && <span className="ml-2" title={v.changes}>{v.changes.substring(0, 50)}{v.changes.length > 50 ? '…' : ''}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Redaction checklist */}
      {caseVault.redactionChecklist.length > 0 && (
        <div>
          <h3 className="text-sm font-medium mb-2">Redaction Checklist</h3>
          <ul className="text-xs text-muted-foreground space-y-1">
            {caseVault.redactionChecklist.map((r, idx) => (
              <li key={r.fieldName} className="flex items-center justify-between">
                <span className="truncate max-w-xs">{r.fieldName}</span>
                <span className={`w-2 h-2 rounded-full ${r.redacted ? 'bg-primary-600' : 'bg-muted-300'}`} aria-hidden="true"></span>
                {r.redacted ? 'Redacted' : 'Not redacted'}
              </li>
            ))}
          </ul>
          {caseVault.redactionChecklist.length > 0 && (
            <button
              onClick={() => dispatch({ type: 'TOGGLE_REDACTION_CHECKLIST', show: !state.showRedactionChecklist })}
              className="mt-2 text-xs text-primary-600 hover underline"
              aria-label="Manage redaction checklist"
            >
              Manage redactions
            </button>
          )}
        </div>
      )}

      {/* Expiry controls */}
      {caseVault.retention.autoExpiry && (
        <div>
          <h3 className="text-sm font-medium mb-2">Expiry Controls</h3>
          <p className="text-sm text-muted-foreground">
            Auto-expiry: {daysUntilExpiry !== null ? `${daysUntilExpiry} days remaining` : 'Configured'}
          </p>
          <button
            onClick={handleExpiryToggle}
            className="mt-2 w-full text-xs text-primary-600 hover underline"
            aria-label="Manage expiry controls"
          >
            Manage expiry settings
          </button>
        </div>
      )}

      {/* Action buttons */}
      <div className="pt-4 border-t border-border">
        <button
          onClick={() => dispatch({ type: 'TOGGLE_EDIT', enabled: true })}
          className="w-full px-4 py-2 text-sm font-medium text-primary-600 hover:bg-primary-100 rounded"
          aria-label="Edit case record"
        >
          Edit
        </button>
      </div>
    </div>
  );
}

