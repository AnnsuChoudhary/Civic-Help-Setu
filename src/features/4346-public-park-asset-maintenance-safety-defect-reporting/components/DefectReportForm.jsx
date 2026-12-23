/**
 * src/features/4346-public-park-asset-maintenance-safety-defect-reporting/components/DefectReportForm.jsx
 * 
 * Form for reporting park asset defects and safety issues.
 * Accessible, keyboard-operable, with real-time validation.
 */

import { useId, useState } from 'react';
import {
  DefectType,
  DefectSeverity,
  DefectReportStatus,
  AssetCategory,
  AssetStatus,
  JURISDICTION,
} from '../models/index.js';

/**
 * Default values for the defect report form
 */
const DEFAULT_VALUES = {
  assetId: '',
  defectType: DefectType.OTHER,
  severity: DefectSeverity.MEDIUM,
  description: '',
  location: '',
  jurisdiction: '',
};

/**
 * DefectReportForm - form for submitting park asset defect reports
 */
function DefectReportForm({ onSubmit, initialAsset = {} }) {
  const id = useId();
  const [form, setForm] = useState({
    ...DEFAULT_VALUES,
    ...initialAsset,
  });
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [showSuccess, setShowSuccess] = useState(false);

  // Validation logic
  const validate = () => {
    const newErrors = {};

    // Required: description
    if (!form.description || form.description.trim().length === 0) {
      newErrors.description = 'Description of the defect is required';
    }

    // Required: location
    if (!form.location || form.location.trim().length === 0) {
      newErrors.location = 'Location within the park is required';
    }

    // Required: defect type selection (other is allowed but needs description)
    if (form.defectType === DefectType.OTHER && (!form.description || form.description.trim().length < 10)) {
      newErrors.defectType = 'Please provide a detailed description when selecting "Other"';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({
      ...form,
      [name]: value === '' ? '' : value,
    });
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: '',
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    setShowSuccess(false);

    try {
      const reportData = {
        ...form,
        reportId: `DR-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`,
        reportedAt: new Date(),
        status: DefectReportStatus.SUBMITTED,
        sourceProvenance: {
          type: 'citizen_submission',
          originalSource: 'user_input',
          capturedAt: new Date().toISOString(),
          verifiedBy: null,
          verificationStatus: 'pending',
          lastVerifiedAt: null,
        },
      };

      await onSubmit(reportData);
      setShowSuccess(true);

      // Reset form after successful submission
      setForm({ ...DEFAULT_VALUES, ...initialAsset });
      setErrors({});
    } catch (err) {
      console.error('Failed to submit defect report:', err);
      // Keep the form state for user to retry
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className "space-y-4 max-w-2xl"
        aria-labelledby={`${id}-form-title`}
      >
        <h2 id={`${id}-form-title`} className="text-xl font-semibold">
          Report Park Asset Defect
        </h2>

        {showSuccess && (
          <div className="bg-green-100 border-green-400 text-green-800 rounded px-4 py-3">
            <p className="text-sm">Thank you! Your defect report has been submitted.</p>
          </div>
        )}

        {/* Error summary */}
        {Object.keys(errors).length > 0 && (
          <div className="bg-red-100 border-red-400 text-red-800 rounded px-4 py-3">
            <p className="text-sm">
              Please fix the following errors:{' '}
              {Object.values(errors).map((err, i) => (
                <span key={i} className="mr-2">
                  {err}{i < Object.values(errors).length - 1 && ', '}
                </span>
              ))}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Asset ID - hidden or pre-filled */}
          <div>
            <label htmlFor={`${id}-assetId`} className="sr-only">
              Asset ID
            </label>
            <input
              type="text"
              name="assetId"
              id={`${id}-assetId`}
              value={form.assetId}
              onChange={handleChange}
              disabled
              className="mt-1 block w-full rounded border"
              aria-describedby={`${id}-assetId-help`}
            />
            <p id={`${id}-assetId-help`} className="text-xs text-muted-foreground">
              Select an existing asset or leave blank for new report
            </p>
          </div>

          {/* Defect Type */}
          <div>
            <label htmlFor={`${id}-defectType`} className="text-sm font-medium">
              Defect Type
            </label>
            <select
              name="defectType"
              id={`${id}-defectType`}
              value={form.defectType}
              onChange={handleChange}
              className="mt-1 block w-full rounded border"
              aria-label="Type of park asset defect"
            >
              <option value="">Select defect type</option>
              <option value={DefectType.UNSAFE_PLAY_EQUIPMENT}>
                Unsafe Play Equipment
              </option>
              <option value={DefectType.DAMAGED_PATH}>
                Damaged Path
              </option>
              <option value={DefectType.IRRIGATION_FAULT}>
                Irrigation Fault
              </option>
              <option value={DefectType.LIGHTING_DEFECT}>
                Lighting Defect
              </option>
              <option value={DefectType.DAMAGED_SIGNAGE}>
                Damaged Signage
              </option>
              <option value={DefectType.DAMAGED_AMENITY}>
                Damaged Amenity
              </option>
              <option value={DefectType.OTHER}>
                Other
              </option>
            </select>
          </div>

          {/* Severity */}
          <div>
            <label htmlFor={`${id}-severity`} className="text-sm font-medium">
              Severity
            </label>
            <select
              name="severity"
              id={`${id}-severity`}
              value={form.severity}
              onChange={handleChange}
              className="mt-1 block w-full rounded border"
              aria-label="Severity level of the defect"
            >
              <option value="">Select severity</option>
              <option value={DefectSeverity.LOW}>Low</option>
              <option value={DefectSeverity.MEDIUM}>Medium</option>
              <option value={DefectSeverity.HIGH}>High</option>
              <option value={DefectSeverity.CRITICAL}>Critical</option>
            </select>
          </div>

          {/* Description */}
          <div>
            <label htmlFor={`${id}-description`} className="text-sm font-medium">
              Description
            </label>
            <textarea
              name="description"
              id={`${id}-description`}
              rows={3}
              value={form.description}
              onChange={handleChange}
              className="mt-1 block w-full rounded border resize-none"
              aria-label="Detailed description of the defect"
              required
            >
              {form.description}
            </textarea>
            {errors.description && (
              <p className="text-error text-xs mt-1">
                {errors.description}
              </p>
            )}
          </div>

          {/* Location */}
          <div>
            <label htmlFor={`${id}-location`} className="text-sm font-medium">
              Location in Park
            </label>
            <input
              type="text"
              name="location"
              id={`${id}-location`}
              value={form.location}
              onChange={handleChange}
              className="mt-1 block w-full rounded border"
              aria-label="Specific location within the park where the defect was found"
              required
            />
            {errors.location && (
              <p className="text-error text-xs mt-1">
                {errors.location}
              </p>
            )}
          </div>

          {/* Jurisdiction */}
          <div>
            <label htmlFor={`${id}-jurisdiction`} className="text-sm font-medium">
              Jurisdiction
            </label>
            <select
              name="jurisdiction"
              id={`${id}-jurisdiction`}
              value={form.jurisdiction}
              onChange={handleChange}
              className="mt-1 block w-full rounded border"
              aria-label="Administrative jurisdiction for the park"
            >
              <option value="">Select jurisdiction</option>
              <option value={JURISDICTION.CENTRAL}>Central Government</option>
              <option value={JURISDICTION.STATE}>State Government</option>
              <option value={JURISDICTION.DISTRICT}>District Administration</option>
              <option value={JURISDICTION.MUNICIPAL}>Municipal Corporation</option>
              <option value={JURISDICTION.INSTITUTIONAL}>Institutional</option>
            </select>
          </div>

          {/* Submit button */}
          <div>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary w-full"
              aria-disabled={submitting}
              aria-label="Submit defect report"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </div>
      </form>

      {/* Success state after submit */}
      {showSuccess && !submitting && (
        <div className="bg-green-100 border-green-400 text-green-800 rounded px-4 py-4 max-w-2xl">
          <p className="text-sm">
            Your defect report has been submitted successfully. Report ID:{' '}
          </p>
          <p className="font-medium" id={`${id}-reportId`}>
            DR-{new Date().getFullYear()}-{Math.floor(10000 + Math.random() * 90000)}
          </p>
          <p className="text-caption text-muted-foreground mt-2">
            You can track the status of your report using the report ID. Authorities
            will review and assign it for resolution based on severity and jurisdiction.
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Export component
 */
export { DefectReportForm };