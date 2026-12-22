/**
 * @file StatusTracker.jsx
 * @description Tracks and displays the audit status lifecycle for a
 * government school building safety audit. Shows current status, allowed
 * transitions, and provides status change controls. Enforces statutory
 * transition rules (e.g., ACKNOWLEDGED → RESOLVED requires inspection).
 */

import {
  AUDIT_STATUSES,
  AUDIT_STATUS_LABELS,
  ALLOWED_STATUS_TRANSITIONS,
  canTransitionAuditStatus,
} from '../schemas/governmentSchoolBuildingSafetySchema.js';

export default function StatusTracker({
  currentStatus,
  onStatusChange,
  showTransitionControls = true,
}) {
  const [status, setStatus] = React.useState(currentStatus);

  // Compute allowed next statuses
  const allowedNext = currentStatus
    ? (ALLOWED_STATUS_TRANSITIONS[currentStatus] || [])
    : [];

  const canResolve =
    currentStatus === AUDIT_STATUSES.INSPECTED ||
    currentStatus === AUDIT_STATUSES.INTERIM_MEASURE_IMPLEMENTED;

  const handleStatusChange = (newStatus) => {
    const validation = canTransitionAuditStatus(currentStatus, newStatus);
    if (validation.allowed) {
      setStatus(newStatus);
      onStatusChange?.(newStatus);
    } else {
      // Show error to user
      alert(validation.reason || 'Invalid status transition');
    }
  };

  return (
    <div style={{ maxWidth: '500px' }}>
      <div style={{
        background: 'var(--bg-card, #ffffff)',
        border: '1px solid var(--border-light, #e2e8f0)',
        borderRadius: '0.5rem',
        padding: '1rem',
        marginBottom: '1rem',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '1.125rem', fontWeight: 600 }}>
            {AUDIT_STATUS_LABELS[status] || status}
          </span>
          {showTransitionControls && (
            <select
              style={{
                padding: '0.25rem 0.5rem', fontSize: '0.75rem',
                border: '1px solid var(--border-light, #e2e8f0)',
                borderRadius: '0.375rem',
                background: 'white',
              }}
              onChange={(e) => handleStatusChange(e.target.value)}
            >
              <option value="" disabled>{-- Select target status --}</option>
              {allowedNext.map((statusId) => (
                <option
                  key={statusId}
                  value={statusId}
                  disabled={
                    statusId === AUDIT_STATUSES.RESOLVED &&
                    !canResolve
                  }
                >
                  {AUDIT_STATUS_LABELS[statusId]}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Status description */}
      {status && (
        <div style={{
          marginTop: '0.5rem', fontSize: '0.813rem', color: 'var(--text-secondary)',
        }}>
          {getStatusDescription(status)}
        </div>
      )}

      {/* Transition rules info */}
      {!showTransitionControls && currentStatus && (
        <div style={{
          marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)',
        }}>
          <strong>Transition rules:</strong> {getTransitionRules(currentStatus)}
        </div>
      )}
    </div>
  );
}

// Helper functions
function getStatusDescription(status) {
  const descriptions = {
    [AUDIT_STATUSES.REPORTED]: 'Audit report submitted, awaiting acknowledgment from the authority.',
    [AUDIT_STATUSES.ACKNOWLEDGED]: 'Authority has acknowledged the report. Next: schedule field inspection.',
    [AUDIT_STATUSES.INSPECTION_SCHEDULED]: 'Field inspection has been scheduled. After inspection: implement interim measures or resolve.',
    [AUDIT_STATUSES.INSPECTED]: 'Site inspection completed. Options: implement interim safety measures or permanently resolve.',
    [AUDIT_STATUSES.INTERIM_MEASURE_IMPLEMENTED]: 'Interim safety measure has been implemented. Ready for permanent resolution.',
    [AUDIT_STATUSES.RESOLVED]: 'Audit permanently resolved. Hazard addressed and closed.',
    [AUDIT_STATUSES.TRANSFERRED]: 'Jurisdiction has been transferred to another authority.',
  };
  return descriptions[status] || '';
}

function getTransitionRules(currentStatus) {
  const rules = {
    [AUDIT_STATUSES.REPORTED]: '→ Acknowledged or Transferred only. Cannot resolve directly.',
    [AUDIT_STATUSES.ACKNOWLEDGED]: '→ Inspection Scheduled, Inspected, Interim Measure, or Transferred. RESOLVED requires inspection first.',
    [AUDIT_STATUSES.INSPECTION_SCHEDULED]: '→ Inspected or Transferred.',
    [AUDIT_STATUSES.INSPECTED]: '→ Interim Measure Implemented, Resolved, or Transferred.',
    [AUDIT_STATUSES.INTERIM_MEASURE_IMPLEMENTED]: '→ Resolved or Inspection Scheduled.',
    [AUDIT_STATUSES.RESOLVED]: 'Terminal status. Can transition back to Reported if hazard returns.',
    [AUDIT_STATUSES.TRANSFERRED]: '→ Acknowledged only.',
  };
  return rules[currentStatus] || '';
}

export default StatusTracker;