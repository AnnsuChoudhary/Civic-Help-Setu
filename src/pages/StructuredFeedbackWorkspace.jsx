import { useState, useMemo } from 'react';
import {
  FEEDBACK_CATEGORIES,
  getStructuredFeedbackSummary,
  submitStructuredFeedback,
  moderateStructuredFeedback,
  hasForbiddenPII,
} from '../services/structuredFeedbackCategoriesService';
import { getAllServices } from '../services/serviceCatalog';
import { safeHttpUrl } from '../utils/safeContent';

export default function StructuredFeedbackWorkspace({ initialServices = null }) {
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [categoryId, setCategoryId] = useState(FEEDBACK_CATEGORIES[0].id);
  const [summary, setSummary] = useState('');
  const [observedUrl, setObservedUrl] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [actorRole] = useState('citizen');
  const [feedback, setFeedback] = useState(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const { services, report, allReport, error } = useMemo(() => {
    void refreshNonce;
    try {
      const svcList = Array.isArray(initialServices) ? initialServices : getAllServices();
      const summaryReport = getStructuredFeedbackSummary({ categoryId: filterCategory });
      const allReport = getStructuredFeedbackSummary({ categoryId: 'all' });
      return { services: svcList, report: summaryReport, allReport, error: null };
    } catch (err) {
      return {
        services: [],
        report: { categories: FEEDBACK_CATEGORIES, total: 0, byCategory: {}, entries: [] },
        allReport: { categories: FEEDBACK_CATEGORIES, total: 0, byCategory: {}, entries: [] },
        error: err.message || 'Unable to load structured feedback.',
      };
    }
  }, [initialServices, filterCategory, refreshNonce]);

  const activeService = useMemo(() => {
    if (services.length === 0) return null;
    return services.find((s) => s.id === selectedServiceId) || services[0];
  }, [services, selectedServiceId]);

  const activeCategory = FEEDBACK_CATEGORIES.find((c) => c.id === categoryId) || FEEDBACK_CATEGORIES[0];
  const visibleEntries = report.entries.filter((entry) => filterStatus === 'all' || entry.status === filterStatus);
  const statusCounts = allReport.entries.reduce((counts, entry) => {
    const status = entry.status || 'pending';
    counts[status] = (counts[status] || 0) + 1;
    return counts;
  }, { pending: 0, reviewed: 0, resolved: 0 });
  const reload = () => setRefreshNonce((n) => n + 1);

  const handleSubmit = (e) => {
    e.preventDefault();
    setFeedback(null);
    if (hasForbiddenPII(summary)) {
      setFeedback({
        type: 'error',
        text: 'Feedback must not contain personal data (emails, phone numbers, or 12-digit IDs).',
      });
      return;
    }

    try {
      const entry = submitStructuredFeedback({
        serviceId: activeService?.id,
        categoryId,
        summary,
        observedUrl: observedUrl.trim(),
        services: initialServices,
      });
      setSummary('');
      setObservedUrl('');
      setFeedback({
        type: 'success',
        text: `Submitted "${entry.categoryLabel}" feedback (marked as user-provided content).`,
      });
      reload();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to submit feedback.' });
    }
  };

  const handleModerate = (feedbackId, status) => {
    setFeedback(null);
    try {
      moderateStructuredFeedback({ feedbackId, status, actor: { role: actorRole } });
      setFeedback({ type: 'success', text: `Marked feedback as "${status}".` });
      reload();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Moderation denied.' });
    }
  };

  const officialUrl = safeHttpUrl(
    activeService?.officialUrl || activeService?.applyUrl || activeService?.sourceUrl || ''
  );

  return (
    <main className="page-container" style={{ maxWidth: '1120px', margin: '0 auto', padding: '1.5rem' }}>
      <header style={{ marginBottom: '1.25rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 700, marginBottom: '0.35rem' }}>
          Structured Civic-Service Feedback Categories
        </h1>
        <p style={{ color: 'var(--color-text-secondary, #475569)', margin: 0 }}>
          Submit categorized, PII-free feedback on civic service entries. Official service sources
          and verification dates are displayed separately from user-submitted reports.
        </p>
      </header>

      {error && (
        <div role="alert" style={{ padding: '1rem', border: '1px solid #fecaca', borderRadius: '0.75rem', marginBottom: '1rem' }}>
          <p style={{ margin: '0 0 0.5rem 0', color: '#b91c1c' }}>{error}</p>
          <button type="button" onClick={reload}>
            Retry
          </button>
        </div>
      )}

      {!error && services.length > 0 && (
        <form
          onSubmit={handleSubmit}
          aria-label="Structured feedback form"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
            padding: '1.25rem',
            borderRadius: '0.75rem',
            border: '1px solid var(--color-border, #e2e8f0)',
            backgroundColor: 'var(--color-surface, #ffffff)',
            marginBottom: '1.25rem',
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.75rem' }}>
            <div>
              <label htmlFor="sf-service" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600 }}>
                Service entry
              </label>
              <select
                id="sf-service"
                value={activeService?.id || ''}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                style={{ width: '100%', padding: '0.45rem 0.6rem', marginTop: '0.25rem' }}
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name || s.title || s.id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sf-category" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600 }}>
                Feedback category
              </label>
              <select
                id="sf-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                style={{ width: '100%', padding: '0.45rem 0.6rem', marginTop: '0.25rem' }}
              >
                {FEEDBACK_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>


          </div>

          <div
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: '0.5rem',
              backgroundColor: '#eff6ff',
              border: '1px solid #bfdbfe',
              fontSize: '0.82rem',
            }}
          >
            <strong>Official Record Context:</strong>{' '}
            {activeService?.lastVerified ? `Last verified ${activeService.lastVerified}` : 'Verification date not listed'}
            {officialUrl ? (
              <>
                {' · '}
                <a href={officialUrl} target="_blank" rel="noopener noreferrer">
                  Official Source
                </a>
              </>
            ) : null}
            <div style={{ marginTop: '0.25rem', color: '#1e3a8a' }}>
              <strong>Guidance for {activeCategory.label}:</strong> {activeCategory.recommendedNextAction}
            </div>
          </div>

          <div>
            <label htmlFor="sf-summary" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600 }}>
              Feedback summary (5-300 chars, no PII)
            </label>
            <textarea
              id="sf-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Describe what you observed without sharing personal details..."
              style={{ width: '100%', padding: '0.45rem 0.6rem', marginTop: '0.25rem' }}
              required
            />
          </div>

          <div>
            <label htmlFor="sf-url" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600 }}>
              Observed official page URL (optional)
            </label>
            <input
              id="sf-url"
              type="url"
              value={observedUrl}
              onChange={(e) => setObservedUrl(e.target.value)}
              placeholder="https://..."
              style={{ width: '100%', padding: '0.45rem 0.6rem', marginTop: '0.25rem' }}
            />
          </div>

          <div>
            <button type="submit">Submit Structured Feedback</button>
          </div>
        </form>
      )}

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '0.5rem',
            marginBottom: '1rem',
            backgroundColor: feedback.type === 'error' ? '#fef2f2' : '#f0fdf4',
            color: feedback.type === 'error' ? '#b91c1c' : '#166534',
            border: `1px solid ${feedback.type === 'error' ? '#fecaca' : '#bbf7d0'}`,
          }}
        >
          {feedback.text}
        </div>
      )}

      <section aria-label="Submitted structured feedback">
        <div aria-label="Feedback status summary" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.65rem', marginBottom: '1rem' }}>
          {[
            { label: 'All reports', value: allReport.total },
            { label: 'Pending', value: statusCounts.pending },
            { label: 'Reviewed', value: statusCounts.reviewed },
            { label: 'Resolved', value: statusCounts.resolved },
          ].map((metric) => (
            <div key={metric.label} style={{ padding: '.8rem', border: '1px solid var(--color-border, #e2e8f0)', borderRadius: '.65rem', background: 'var(--color-surface, #fff)' }}>
              <div style={{ color: 'var(--color-text-secondary, #475569)', fontSize: '.78rem' }}>{metric.label}</div>
              <strong style={{ fontSize: '1.35rem' }}>{metric.value}</strong>
            </div>
          ))}
        </div>
        <p role="note" style={{ fontSize: '.82rem', color: 'var(--color-text-secondary, #475569)' }}>
          This browser-backed workspace is a local triage aid. It is not an authenticated server moderation queue; do not treat client-selected roles as access control.
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '.65rem', marginBottom: '0.75rem' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
            User-Submitted Feedback ({report.total})
          </h2>
          <select
            aria-label="Filter by feedback category"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            style={{ padding: '0.35rem 0.55rem' }}
          >
            <option value="all">All categories</option>
            {FEEDBACK_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
          <label style={{ display: 'flex', alignItems: 'center', gap: '.4rem' }}>
            <span>Status</span>
            <select aria-label="Filter by feedback status" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="reviewed">Reviewed</option>
              <option value="resolved">Resolved</option>
            </select>
          </label>
        </div>

        {visibleEntries.length === 0 ? (
          <div role="status" style={{ padding: '1.5rem', textAlign: 'center', border: '1px dashed #cbd5e1', borderRadius: '0.75rem' }}>
            No feedback entries match the selected category and status filters.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {visibleEntries.map((item) => (
              <article
                key={item.feedbackId}
                style={{
                  padding: '0.9rem',
                  borderRadius: '0.65rem',
                  border: '1px solid var(--color-border, #e2e8f0)',
                  backgroundColor: 'var(--color-surface, #ffffff)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <strong>
                    [{item.categoryLabel}] {item.serviceName}
                  </strong>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                    User Feedback (Unofficial) · {item.status.toUpperCase()}
                  </span>
                </div>
                <p style={{ margin: '0.35rem 0', fontSize: '0.86rem' }}>{item.summary}</p>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => handleModerate(item.feedbackId, 'reviewed')}>
                    Mark Reviewed
                  </button>
                  <button type="button" onClick={() => handleModerate(item.feedbackId, 'resolved')}>
                    Mark Resolved
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
