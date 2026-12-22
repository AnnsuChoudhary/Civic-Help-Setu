/**
 * @file AuditForm.jsx
 * @description Form for conducting a government school building safety
 * essential facilities audit. Captures inspection dimensions (classrooms,
 * sanitation, drinking water, electrical safety, fire exits, ramps, and
 * repair follow-up) with dimension values (0-100 readiness), observations,
 * and complaint channel routing.
 */

import {
  INSPECTION_DIMENSIONS,
  DIMENSION_META,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
  AUDIT_STATUSES,
  AUDIT_STATUS_LABELS,
} from '../schemas/governmentSchoolBuildingSafetySchema.js';
import {
  evaluateDimensionFreshness,
  calculateOverallReadiness,
  extractDimensionValues,
} from '../utils/sourceUtils.js';
import {
  getComplaintChannelForDimension,
  getAvailableChannelsForAudit,
  getEscalationPathForObservation,
} from '../utils/complaintChannelUtils.js';

const defaultDimensionValues = {
  classrooms: 0,
  sanitation: 0,
  drinkingWater: 0,
  electricalSafety: 0,
  fireExits: 0,
  ramps: 0,
  repairFollowUp: 0,
};

const severityOptions = [
  { value: 'critical', label: 'Critical - Immediate action required' },
  { value: 'moderate', label: 'Moderate - Action needed soon' },
  { value: 'advisory', label: 'Advisory - Monitor and plan' },
];

export default function AuditForm({
  school,
  onDimensionChange,
  onObservationChange,
  onStatusChange,
  onSubmit,
  onCancel,
  initialStatus = AUDIT_STATUSES.REPORTED,
  sourceProvenance,
}) {
  // State for dimension values
  const [dimensions, setDimensions] = React.useState(() => {
    if (sourceProvenance && sourceProvenance.dimensionValues) {
      return sourceProvenance.dimensionValues;
    }
    return { ...defaultDimensionValues };
  });

  // State for observation text
  const [observation, setObservation] = React.useState('');

  // State for selected severity
  const [severity, setSeverity] = React.useState('advisory');

  // Compute overall readiness
  const overallReadiness = calculateOverallReadiness(dimensions);

  // Compute available complaint channels for dimensions with data
  const availableChannels = getAvailableChannelsForAudit({
    inspectionDimensions: dimensions,
  });

  // Compute escalation path
  const escalationPath = getEscalationPathForObservation(
    Object.keys(dimensions).find(
      (dim) => dimensions[dim] !== undefined && dimensions[dim] !== null
    ) || 'repairFollowUp',
    severity
  );

  // Handle dimension value change
  const handleDimensionChange = (dimensionId, value) => {
    setDimensions({
      ...dimensions,
      [dimensionId]: value,
    });
    onDimensionChange?.(dimensions, value);
  };

  // Handle observation change
  const handleObservationChange = (e) => {
    setObservation(e.target.value);
    onObservationChange?.(e.target.value);
  };

  // Handle severity change
  const handleSeverityChange = (newSeverity) => {
    setSeverity(newSeverity);
    onStatusChange?.('severity_change', newSeverity);
  };

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    const auditRecord = {
      schoolId: school?.id,
      schoolName: school?.name,
      inspectionDimensions: dimensions,
      overallReadiness,
      severity,
      observation,
      status: initialStatus,
      sourceProvenance,
      generatedAt: new Date().toISOString(),
    };
    onSubmit(auditRecord);
  };

  // Handle cancel
  const handleCancel = () => {
    onCancel();
  };

  return (
    <div style={{ maxWidth: '600px', padding: '1.5rem' }}>
      <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>
        {school?.name ? `Safety Audit: ${school.name}` : 'New School Building Safety Audit'}
      </h2>

      {/* Summary card */}
      <div style={{
        background: 'var(--bg-card, #ffffff)',
        border: '1px solid var(--border-light, #e2e8f0)',
        borderRadius: '0.5rem',
        padding: '1rem',
        marginBottom: '1rem',
      }}>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          Overall Readiness: <strong style={{ color: 'var(--primary, #2563eb)' }}>
            {overallReadiness}/100
          </strong>
        </p>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          Inspection Dimensions:
        </p>
        <ul style={{ margin: '0.5rem 0 0 1.2rem', fontSize: '0.813rem' }}>
          {INSPECTION_DIMENSIONS.map((dim) => {
            const value = dimensions[dim] || 0;
            const meta = DIMENSION_META[dim];
            return (
              <li key={dim} style={{ marginBottom: '0.25rem' }}>
                {meta?.plainLabel || dim}: &
nbsp;{value}/100
              </li>
            );
          })}
        </ul>
      </div>

      {/* Dimension values form */}
      <form onSubmit={handleSubmit} style={{ marginBottom: '1.5rem' }}>
        {/* Classrooms */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{
            display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.35rem'
          }}>
            {DIMENSION_META.classrooms?.plainLabel || 'Classrooms'}
          </label>
          <input
            type="range"
            min="0"
            max="100"
            value={dimensions.classrooms || 0}
            onChange={(e) => handleDimensionChange('classrooms', parseInt(e.target.value))}
            style={{
              width: '100%', height: '0.5rem', accentColor: 'var(--primary, #2563eb)',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;0</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;100</span>
          </div>
        </div>

        {/* Sanitation & Toilets */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{
            display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.35rem'
          }}>
            {DIMENSION_META.sanitation?.plainLabel || 'Sanitation & Toilets'}
          </label>
          <input
            type="range"
            min="0"
            max="100"
            value={dimensions.sanitation || 0}
            onChange={(e) => handleDimensionChange('sanitation', parseInt(e.target.value))}
            style={{
              width: '100%', height: '0.5rem', accentColor: 'var(--primary, #2563eb)',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;0</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;100</span>
          </div>
        </div>

        {/* Safe Drinking Water */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{
            display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.35rem'
          }}>
            {DIMENSION_META.drinkingWater?.plainLabel || 'Safe Drinking Water'}
          </label>
          <input
            type="range"
            min="0"
            max="100"
            value={dimensions.drinkingWater || 0}
            onChange={(e) => handleDimensionChange('drinkingWater', parseInt(e.target.value))}
            style={{
              width: '100%', height: '0.5rem', accentColor: 'var(--primary, #2563eb)',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;0</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;100</span>
          </div>
        </div>

        {/* Electrical Safety */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{
            display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.35rem'
          }}>
            {DIMENSION_META.electricalSafety?.plainLabel || 'Electrical Safety'}
          </label>
          <input
            type="range"
            min="0"
            max="100"
            value={dimensions.electricalSafety || 0}
            onChange={(e) => handleDimensionChange('electricalSafety', parseInt(e.target.value))}
            style={{
              width: '100%', height: '0.5rem', accentColor: 'var(--primary, #2563eb)',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;0</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;100</span>
          </div>
        </div>

        {/* Fire Exits */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{
            display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.35rem'
          }}>
            {DIMENSION_META.fireExits?.plainLabel || 'Fire Exits & Egress'}
          </label>
          <input
            type="range"
            min="0"
            max="100"
            value={dimensions.fireExits || 0}
            onChange={(e) => handleDimensionChange('fireExits', parseInt(e.target.value))}
            style={{
              width: '100%', height: '0.5rem', accentColor: 'var(--primary, #2563eb)',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;0</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;100</span>
          </div>
        </div>

        {/* Ramps */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{
            display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.35rem'
          }}>
            {DIMENSION_META.ramps?.plainLabel || 'Universal Accessibility (Ramps)'}
          </label>
          <input
            type="range"
            min="0"
            max="100"
            value={dimensions.ramps || 0}
            onChange={(e) => handleDimensionChange('ramps', parseInt(e.target.value))}
            style={{
              width: '100%', height: '0.5rem', accentColor: 'var(--primary, #2563eb)',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;0</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;100</span>
          </div>
        </div>

        {/* Repair Follow-Up */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{
            display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.35rem'
          }}>
            {DIMENSION_META.repairFollowUp?.plainLabel || 'Repair Follow-Up'}
          </label>
          <input
            type="range"
            min="0"
            max="100"
            value={dimensions.repairFollowUp || 0}
            onChange={(e) => handleDimensionChange('repairFollowUp', parseInt(e.target.value))}
            style={{
              width: '100%', height: '0.5rem', accentColor: 'var(--primary, #2563eb)',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;0</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&nbsp;100</span>
          </div>
        </div>

        {/* Observation notes */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{
            display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.35rem'
          }}>
            Observation Notes
          </label>
          <textarea
            rows={3}
            value={observation}
            onChange={handleObservationChange}
            placeholder="Describe the observed condition of the school facilities..."
            style={{
              width: '100%', height: '120px', padding: '0.5rem',
              border: '1px solid var(--border-light, #e2e8f0)',
              borderRadius: '0.375rem', fontSize: '0.875rem',
            }}
          />
        </div>

        {/* Severity selection */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{
            display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.35rem'
          }}>
            Severity Level
          </label>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
            {severityOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                style={{
                  padding: '0.5rem 0.75rem',
                  fontSize: '0.813rem',
                  fontWeight: 500,
                  border: `1px solid ${severity === opt.value ? 'var(--primary, #2563eb)' : 'var(--border-light, #e2e8f0)'}`,
                  borderRadius: '0.375rem',
                  background: severity === opt.value ? 'var(--primary, #2563eb)' : 'transparent',
                  color: severity === opt.value ? '#ffffff' : 'var(--text-primary)',
                }}
                onClick={() => handleSeverityChange(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Complaint channels recommendation */}
        {availableChannels.length > 0 && (
          <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'rgba(37, 99, 235, 0.05)', borderRadius: '0.375rem' }}>
            <p style={{ fontSize: '0.75rem', fontWeight: 500, marginBottom: '0.25rem', color: 'var(--primary, #2563eb)' }}>
              Recommended Complaint Channels
            </p>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              {availableChannels.map((channel, i) => (
                <div key={channel.id} style={{ marginBottom: '0.25rem' }}>
                  <strong>{channel.name.plain}</strong> &ndash; {channel.tier}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Escalation path info */}
        {escalationPath.primaryAuthority && (
          <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'rgba(15, 34, 57, 0.03)', borderRadius: '0.375rem' }}>
            <p style={{ fontSize: '0.75rem', fontWeight: 500, marginBottom: '0.25rem' }}>
              Escalation Authority
            </p>
            <p style={{ fontSize: '0.813rem', color: 'var(--text-secondary)' }}>
              Primary: {escalationPath.primaryAuthority}
              {escalationPath.portalUrl && (
                <a
                  href={escalationPath.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--primary, #2563eb)', textDecoration: 'underline' }}
                >
                  {escalationPath.portalUrl}
                </a>
              )}
            </p>
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem' }}>
          <button
            type="button"
            onClick={handleCancel}
            style={{
              flex: 1, padding: '0.5rem 1rem', fontSize: '0.875rem',
              fontWeight: 500, border: '1px solid var(--border-light, #e2e8f0)',
              borderRadius: '0.375rem', background: 'white', color: 'var(--text-primary)',
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            style={{
              flex: 1, padding: '0.5rem 1rem', fontSize: '0.875rem',
              fontWeight: 600, background: 'var(--primary, #2563eb)', color: '#ffffff',
              border: 'none', borderRadius: '0.375rem',
            }}
          >
            Generate Audit Report
          </button>
        </div>
      </form>
    </div>
  );
}