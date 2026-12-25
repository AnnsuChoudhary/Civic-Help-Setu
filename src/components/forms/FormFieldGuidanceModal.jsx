import { useState, useMemo } from 'react';
import {
  FileText,
  Search,
  AlertTriangle,
  X,
  Info,
  BookOpen,
  ShieldCheck,
} from 'lucide-react';
import {
  getFormFieldGuidance,
  extractCandidateFieldsFromService,
} from '../../services/formFieldGuidanceService';

export default function FormFieldGuidanceModal({
  service,
  isOpen,
  onClose,
}) {
  const candidateFields = useMemo(
    () => extractCandidateFieldsFromService(service),
    [service]
  );

  const [selectedField, setSelectedField] = useState(
    candidateFields[0] || 'National ID Number'
  );
  const [customSearch, setCustomSearch] = useState('');

  const activeFieldLabel = customSearch.trim() || selectedField;
  const guidance = useMemo(
    () => getFormFieldGuidance(activeFieldLabel, service),
    [activeFieldLabel, service]
  );

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="form-guidance-title"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '1rem',
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '0.85rem',
          maxWidth: '740px',
          width: '100%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '1rem',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <BookOpen style={{ width: '1.25rem', height: '1.25rem', color: '#2563eb' }} />
              <h2 id="form-guidance-title" style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#0f172a' }}>
                Application Form Field Explainer
              </h2>
            </div>
            <p style={{ margin: 0, fontSize: '0.875rem', color: '#64748b' }}>
              Field-by-field guidance for <strong>{service?.title || service?.name || 'Civic Service'}</strong>
            </p>
            <div
              id="form-field-guidance-hint"
              role="note"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '.55rem',
                marginTop: '.65rem',
                padding: '.65rem .75rem',
                border: '1px solid #bfdbfe',
                borderRadius: '.55rem',
                background: '#eff6ff',
                color: '#1e3a8a',
                fontSize: '.8rem',
                lineHeight: 1.5,
              }}
            >
              <Info aria-hidden="true" style={{ width: '1rem', height: '1rem', flexShrink: 0, marginTop: '.1rem' }} />
              <span>
                Help is available as explanatory text and can be read without submitting or changing an application.
                Close the explainer to return to your form without altering any entered values.
                Ask the responsible office when the meaning of a field remains uncertain.
                Do not share private credentials while requesting clarification.
                Explanations are available for reading only and do not auto-fill application fields.
                Check the label and any nearby hint text on the original form.
                Select a field to see a plain-language explanation. Help text explains wording only;
                it does not decide whether a field is compulsory or replace the official form instructions.
              </span>
            </div>

            <ul style={{ margin: '0.55rem 0 0', paddingLeft: '1.15rem', fontSize: '.82rem', lineHeight: 1.6, color: '#334155' }}>
              <li>Use the exact field label printed on the form when searching.</li>
              <li>Check the issuing authority&apos;s instructions for examples and accepted formats.</li>
              <li>Do not assume a field is optional merely because the explainer has no matching entry.</li>
            </ul>
            <p style={{ margin: '.45rem 0 0', fontSize: '.78rem', lineHeight: 1.5, color: '#64748b' }}>
              The explanation is informational only. It does not submit data, change a form, or
              replace help from the department that issued the form.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form guidance"
            style={{
              background: 'transparent',
              border: 'none',
              padding: '0.35rem',
              cursor: 'pointer',
              color: '#94a3b8',
              borderRadius: '0.375rem',
            }}
          >
            <X style={{ width: '1.25rem', height: '1.25rem' }} />
          </button>
        </div>

        {/* Tooltip Note */}
        <style>{`
          .form-field-guidance-tooltip { display: flex; align-items: flex-start; gap: .55rem; border-radius: .55rem; }
          .form-field-guidance-tooltip strong { font-weight: 800; }
          .form-field-guidance-tooltip p { margin: 0; line-height: 1.55; }
          .form-field-guidance-tooltip button { min-height: 2.5rem; }
          .form-field-guidance-tooltip :focus-visible { outline: 3px solid #2563eb; outline-offset: 3px; }
          @media (max-width: 560px) {
            .form-field-guidance-tooltip { font-size: .82rem; flex-direction: column; }
            .form-field-guidance-tooltip button { width: 100%; justify-content: center; }
          }
          @media (prefers-reduced-motion: reduce) {
            .form-field-guidance-tooltip * { transition: none !important; animation: none !important; }
          }
          @media (forced-colors: active) {
            .form-field-guidance-tooltip { border: 1px solid CanvasText; background: Canvas; color: CanvasText; }
          }
        `}</style>
        <p
          id="form-field-tooltip-note"
          style={{
            margin: '0 1.5rem',
            padding: '.65rem .8rem',
            borderLeft: '3px solid #2563eb',
            background: '#f8fafc',
            color: '#334155',
            fontSize: '.82rem',
            lineHeight: 1.55,
          }}
        >
          <strong>Field help:</strong> choose the closest matching label, or search for the wording
          printed on your form. If a term is not listed, use the official form instructions rather
          than guessing. You can close this panel without changing or submitting the form.
        </p>

        {/* Modal Body */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
          }}
        >
          <p role="note" style={{ margin: 0, fontSize: '.8rem', lineHeight: 1.55, color: '#475569' }}>
            A required marker is an instruction from the form issuer, not a recommendation from
            Civic Help Setu. The current form version and its own validation messages take priority.
          </p>

          <div
            role="note"
            aria-label="How to identify required form fields"
            style={{
              display: 'grid',
              gap: '.35rem',
              padding: '.8rem .9rem',
              border: '1px solid #cbd5e1',
              borderRadius: '.6rem',
              background: '#f8fafc',
              color: '#334155',
              fontSize: '.82rem',
              lineHeight: 1.55,
            }}
          >
            <strong style={{ display: 'flex', alignItems: 'center', gap: '.4rem', color: '#0f172a' }}>
              <Info aria-hidden="true" style={{ width: '1rem', height: '1rem' }} />
              Required and optional fields
            </strong>
            <span>
              Follow the required-field markers and validation instructions printed on the official
              form. A star or a word such as “Required” may identify a mandatory field; only treat a
              field as optional when the form explicitly says so.
            </span>
            <span>
              This explainer does not change form validation or determine which documents or details
              an authority requires. If instructions are unclear, confirm with the issuing department.
            </span>
            <span>
              Do not enter passwords, one-time codes or unrelated personal information into
              explanatory search fields.
            </span>
          </div>

          <div
            role="note"
            aria-label="Required field checklist"
            style={{
              display: 'grid',
              gap: '.35rem',
              padding: '.75rem .85rem',
              border: '1px solid #cbd5e1',
              borderRadius: '.6rem',
              background: '#f8fafc',
              color: '#334155',
              fontSize: '.8rem',
              lineHeight: 1.55,
            }}
          >
            <strong>Before you submit a form</strong>
            <span>Use the same spelling and document name that appears in the current form version.</span>
            <span>When a form uses conditional sections, review the instructions shown after each selection.</span>
            <span>Keep a copy of the completed form and any receipt using the issuing portal&apos;s supported process.</span>

            <ul style={{ margin: 0, paddingLeft: '1.15rem' }}>
              <li>Look for a visible asterisk or an explicit required label.</li>
              <li>Read any field-specific instruction beside the input.</li>
              <li>Check whether a dependent field becomes required after a selection.</li>
              <li>Use the form&apos;s own validation message when it identifies a missing value.</li>
              <li>Do not assume that an empty field is optional unless the official form says so.</li>
            </ul>
            <span>These reminders do not alter validation rules or replace the issuing authority&apos;s instructions.</span>
            <span>When a form is updated, re-check the latest instructions before reusing an older saved draft.</span>
            <span>Do not leave a mandatory field blank simply because an example in this explainer does not mention it.</span>
            <span>Where the portal provides a helpdesk or official FAQ, use that channel to resolve unclear field requirements.</span>
            <span>Required and optional status should be visible in text as well as colour or iconography.</span>
            <span>Use the same required-field indicator throughout the form so applicants do not have to relearn it on each step.</span>
            <span>Do not infer required status from the order of fields or from an example alone.</span>
            <span>Use the form issuer&apos;s current version when older copies show different field markers.</span>
            <span>These reminders do not create new requirements for any government service.</span>
            <span>Use the issuing portal&apos;s support channel if the required marker is missing or ambiguous.</span>
            <span>These notes explain form labels; they do not add mandatory steps to an application.</span>
            <span>
              Follow the current instructions displayed by the authority at the time of submission.
              If the official portal changes its form, review the updated labels before continuing.
              The explainer does not determine the legal effect of any field or declaration.
            </span>
            <span>Read any instruction linked to a field before deciding what information to enter.</span>
            <span>Ask the department for clarification when two official instructions appear inconsistent.</span>
          </div>

          <div
            role="note"
            aria-label="Using contextual field explanations"
            style={{
              display: 'grid',
              gap: '.35rem',
              padding: '.7rem .85rem',
              border: '1px solid #dbeafe',
              borderRadius: '.55rem',
              background: '#f8fbff',
              color: '#334155',
              fontSize: '.8rem',
              lineHeight: 1.55,
            }}
          >
            <strong>How to use this help</strong>
            <span>Match the wording on your application form to the field name shown in this guide.</span>
            <span>Compare the explanation with the official instructions before entering a value.</span>
            <span>If the field asks for a document or identifier you do not have, contact the issuing authority rather than entering unrelated details.</span>
            <span>These explanations are general language support and do not establish eligibility or guarantee acceptance of an application.</span>
          </div>

          {/* Safety & Non-Submission Disclaimer */}
          <div
            style={{
              display: 'flex',
              gap: '0.65rem',
              padding: '0.85rem 1rem',
              backgroundColor: '#f8fafc',
              borderLeft: '4px solid #2563eb',
              borderRadius: '0.4rem',
              fontSize: '0.8125rem',
              color: '#334155',
              lineHeight: 1.45,
            }}
          >
            <ShieldCheck style={{ width: '1.25rem', height: '1.25rem', color: '#2563eb', flexShrink: 0, marginTop: '0.1rem' }} />
            <div>
              <strong>Safety Guardrail:</strong> This tool explains the meaning, document location, and formatting of form fields. We <strong>never invent personal answers</strong>, request passwords or OTPs, or submit applications to external government servers.
            </div>
          </div>

          {/* Field Selection & Search */}
          <div>
            <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#475569', marginBottom: '0.5rem' }}>
              Select a Documented Form Field:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.75rem' }}>
              {candidateFields.map((field) => (
                <button
                  key={field}
                  type="button"
                  onClick={() => {
                    setSelectedField(field);
                    setCustomSearch('');
                  }}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '999px',
                    border: '1px solid',
                    borderColor: selectedField === field && !customSearch ? '#2563eb' : '#cbd5e1',
                    backgroundColor: selectedField === field && !customSearch ? '#eff6ff' : '#ffffff',
                    color: selectedField === field && !customSearch ? '#1d4ed8' : '#334155',
                    fontSize: '0.775rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {field}
                </button>
              ))}
            </div>

            {/* Custom Search Input */}
            <div style={{ position: 'relative' }}>
              <Search style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', width: '1rem', height: '1rem', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="Or type any form field label (e.g., Khasra, EPIC, IFSC, Domicile)..."
                value={customSearch}
                onChange={(e) => setCustomSearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem 0.75rem 0.5rem 2.2rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                }}
              />
            </div>
          </div>

          {/* Active Field Explanation Card */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '0.65rem',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            {/* Field Title & Status */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
              <div>
                <span style={{ fontSize: '0.725rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }}>
                  Active Field
                </span>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
                  {guidance.fieldLabel}
                </h3>
              </div>
              {guidance.isRecognized ? (
                <span style={{ backgroundColor: '#dcfce7', color: '#166534', padding: '0.2rem 0.55rem', borderRadius: '0.25rem', fontSize: '0.75rem', fontWeight: 600 }}>
                  Standard Civic Field
                </span>
              ) : (
                <span style={{ backgroundColor: '#fffbeb', color: '#b45309', padding: '0.2rem 0.55rem', borderRadius: '0.25rem', fontSize: '0.75rem', fontWeight: 600 }}>
                  Custom / Ambiguous Field
                </span>
              )}
            </div>

            {/* Meaning */}
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.25rem' }}>
                Meaning & Purpose:
              </div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569', lineHeight: 1.5 }}>
                {guidance.meaning}
              </p>
            </div>

            {/* Where to find it */}
            <div style={{ backgroundColor: '#f8fafc', padding: '0.85rem 1rem', borderRadius: '0.5rem', border: '1px solid #f1f5f9' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#2563eb', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <FileText style={{ width: '0.95rem', height: '0.95rem' }} />
                Where to Find This Information:
              </div>
              <p style={{ margin: 0, fontSize: '0.825rem', color: '#334155', lineHeight: 1.45 }}>
                {guidance.whereToFind}
              </p>
            </div>

            {/* Format Rule */}
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.25rem' }}>
                Prescribed Format Rule:
              </div>
              <code
                style={{
                  display: 'block',
                  backgroundColor: '#f1f5f9',
                  padding: '0.5rem 0.75rem',
                  borderRadius: '0.35rem',
                  fontSize: '0.8rem',
                  color: '#0f172a',
                  fontFamily: 'monospace',
                }}
              >
                {guidance.formatRule}
              </code>
            </div>

            {/* Pitfalls & Mistakes */}
            <div style={{ display: 'flex', gap: '0.5rem', padding: '0.75rem', backgroundColor: '#fef2f2', border: '1px solid #fee2e2', borderRadius: '0.5rem', fontSize: '0.8rem', color: '#991b1b' }}>
              <AlertTriangle style={{ width: '1.1rem', height: '1.1rem', flexShrink: 0, marginTop: '0.1rem' }} />
              <div>
                <strong>Common Pitfalls to Avoid:</strong> {guidance.pitfalls}
              </div>
            </div>

            {/* Official Confirmation Banner if Required */}
            {guidance.requiresOfficialConfirmation && (
              <div style={{ display: 'flex', gap: '0.5rem', padding: '0.75rem', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '0.5rem', fontSize: '0.8rem', color: '#92400e' }}>
                <Info style={{ width: '1.1rem', height: '1.1rem', flexShrink: 0, marginTop: '0.1rem' }} />
                <div>
                  <strong>Official Confirmation Required:</strong> Formatting or sub-categories for this field vary by state/portal. Verify with the latest department circular before submitting.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '1rem 1.5rem',
            borderTop: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
            Never enter personal values or passwords into third-party tools.
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '0.45rem 1.1rem',
              borderRadius: '0.375rem',
              backgroundColor: '#2563eb',
              border: 'none',
              color: '#ffffff',
              fontSize: '0.8125rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Close Guidance
          </button>
        </div>
      </div>
    </div>
  );
}