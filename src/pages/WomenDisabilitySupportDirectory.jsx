import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  HeartHandshake,
  Loader2,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldAlert,
  Trash2,
  Volume2,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import UntranslatedBadge from '../components/common/UntranslatedBadge';
import { LanguageContext } from '../context/LanguageContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { useNetwork } from '../context/NetworkContext';
import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions';
import {
  AGE_BANDS,
  OFFICIAL_PORTAL_FALLBACKS,
  RELATED_CIVIC_GUIDES,
  WOMEN_DISABILITY_SUPPORT_RECORDS,
} from '../data/womenDisabilitySupportDirectory';
import {
  NON_GUARANTEE_DISCLAIMER,
  PRIVATE_OMITTED_URL_NOTE,
  buildSafeSupportAnalyticsEvent,
  buildSafeSupportShareUrl,
  checkDuplicateBenefitConflicts,
  evaluateRecordEligibility,
  filterSupportRecords,
  getEffectiveRecordState,
  getLocalizedField,
  hasSensitivePersonalData,
  hasStateSpecificCoverage,
  parseSupportShareParams,
  validateAgeInput,
} from '../services/womenDisabilitySupportService';
import { getApplicabilityLabel } from '../services/jurisdictionService';
import {
  NOTE_STATUSES,
  deleteAllPrivateSupportNotes,
  deletePrivateSupportNote,
  exportPrivateSupportNotesPayload,
  readPrivateSupportNotes,
  savePrivateSupportNote,
} from '../services/womenDisabilitySupportStorage';
import { copyLinkToClipboard } from '../services/directoryShareLinkService';
import { safeHttpUrl } from '../utils/safeContent';
import { FALLBACK_NOTE, isServiceContentTranslated } from '../utils/translationCoverage';
import './WomenDisabilitySupportDirectory.css';

const DOMAIN_LABELS = {
  all: 'All support domains',
  education_continuation: 'Education continuation',
  safety: 'Safety & crisis support',
  livelihood: 'Livelihood & assistive aids',
  residential_support: 'Residential & hostel support',
  state_cash_assistance: 'State-specific cash assistance',
};

const STATUS_LABELS = {
  active: 'Active',
  expired: 'Expired',
  paused: 'Paused',
  unavailable: 'Unavailable',
  awaiting_verification: 'Unverified / Awaiting verification',
};

const STATUS_BADGE_CLASS = {
  active: 'wds-badge--active',
  expired: 'wds-badge--danger',
  paused: 'wds-badge--warning',
  unavailable: 'wds-badge--danger',
  awaiting_verification: 'wds-badge--warning',
};

const NOTE_STATUS_LABELS = {
  considering: 'Considering',
  preparing_documents: 'Preparing documents',
  applied_on_official_portal: 'Applied on official portal',
};

const CHECKLIST_STEPS = [
  ['udid_or_cert', 'UDID card / disability certificate checked'],
  ['income_or_bpl', 'Income or BPL eligibility document checked'],
  ['official_portal_verified', 'Latest circular checked on official portal'],
];

const formatJurisdiction = (jurisdiction) => getApplicabilityLabel({ jurisdiction });

const formatDateOrFallback = (isoDate, fallbackText) => isoDate || fallbackText;

const RULE_ITEMS = [
  ['eligibility', 'Eligibility'],
  ['ageBand', 'Age band'],
  ['benefitAmount', 'Benefit / support scope'],
  ['applicationChannel', 'Application channel & deadlines'],
];

export default function WomenDisabilitySupportDirectory({
  initialRecords = WOMEN_DISABILITY_SUPPORT_RECORDS,
  initialDirectoryState = 'ready',
  loadRecords,
  offlineOverride,
  referenceDate,
} = {}) {
  const langCtx = useContext(LanguageContext);
  const language = langCtx?.language || 'en';
  const isPlainLanguage = langCtx?.isPlainLanguage || false;
  const togglePlainLanguage = langCtx?.togglePlainLanguage;
  const t = useCallback(
    (key, fallback) => (langCtx?.t ? langCtx.t(key, fallback) : fallback),
    [langCtx]
  );

  const a11y = useAccessibility();
  const network = useNetwork();

  const isOffline =
    typeof offlineOverride === 'boolean'
      ? offlineOverride
      : network
        ? !network.isOnline
        : typeof navigator !== 'undefined'
          ? !navigator.onLine
          : false;

  const [searchParams, setSearchParams] = useSearchParams();
  const initialFromUrl = useMemo(() => parseSupportShareParams(searchParams), [searchParams]);

  const [directoryState, setDirectoryState] = useState(initialDirectoryState);
  const [records, setRecords] = useState(() =>
    initialDirectoryState === 'ready' ? initialRecords : []
  );
  const [loadError, setLoadError] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const [classification, setClassification] = useState(initialFromUrl.classification);
  const [supportDomain, setSupportDomain] = useState(initialFromUrl.supportDomain);
  const [recordKind, setRecordKind] = useState(initialFromUrl.recordKind);
  const [selectedState, setSelectedState] = useState(initialFromUrl.state);
  const [includeNational, setIncludeNational] = useState(true);
  const [ageBand, setAgeBand] = useState(initialFromUrl.ageBand);
  const [ageInput, setAgeInput] = useState('');
  const [disabilityCertFilter, setDisabilityCertFilter] = useState('unspecified');
  const [statusFilter, setStatusFilter] = useState(initialFromUrl.status);
  const [hideStale, setHideStale] = useState(false);
  const [query, setQuery] = useState(initialFromUrl.query);
  const [searchPrivacyNotice, setSearchPrivacyNotice] = useState(
    initialFromUrl.queryBlockedForPrivacy
      ? 'Text resembling personal details was removed from the URL search parameter for privacy.'
      : ''
  );

  const [compareIds, setCompareIds] = useState([]);
  const [shareFeedback, setShareFeedback] = useState('');
  const [storageReadError, setStorageReadError] = useState('');
  const [privateNotes, setPrivateNotes] = useState(() => {
    try {
      return readPrivateSupportNotes();
    } catch {
      return {};
    }
  });
  const [noteDrafts, setNoteDrafts] = useState({});
  const [noteErrors, setNoteErrors] = useState({});
  const [noteFeedback, setNoteFeedback] = useState('');
  const [exportPreview, setExportPreview] = useState('');
  const [openNotesId, setOpenNotesId] = useState(null);

  const resultsRegionRef = useRef(null);

  useEffect(() => {
    document.title = `${t('womenDisabilityDirectory.title', 'Financial Support Directory for Girls & Women with Disabilities')} | Civic Help Setu`;
  }, [t]);

  useEffect(() => {
    try {
      readPrivateSupportNotes();
      setStorageReadError('');
    } catch (err) {
      setStorageReadError(err.message || 'Saved private application notes could not be read.');
    }
  }, []);

  const handleRetryLoad = useCallback(async () => {
    setDirectoryState('loading');
    setLoadError('');
    try {
      const next = loadRecords ? await loadRecords() : initialRecords;
      setRecords(Array.isArray(next) ? next : []);
      setDirectoryState('ready');
      setAnnouncement('Directory loaded.');
      resultsRegionRef.current?.focus();
    } catch {
      setDirectoryState('error');
      setLoadError(
        'The structured scheme directory could not be loaded right now. Use the verified official portal links below or retry.'
      );
    }
  }, [initialRecords, loadRecords]);

  const ageValidation = useMemo(() => validateAgeInput(ageInput), [ageInput]);

  const refDate = useMemo(() => referenceDate || new Date(), [referenceDate]);

  const filteredRecords = useMemo(() => {
    return filterSupportRecords(
      records,
      {
        classification,
        supportDomain,
        recordKind,
        state: selectedState,
        includeNational,
        ageBand,
        age: ageValidation.valid ? ageValidation.age : null,
        status: statusFilter,
        hideStale,
        query,
      },
      refDate
    );
  }, [
    records,
    classification,
    supportDomain,
    recordKind,
    selectedState,
    includeNational,
    ageBand,
    ageValidation,
    statusFilter,
    hideStale,
    query,
    refDate,
  ]);

  const disabilitySpecificRecords = useMemo(
    () => filteredRecords.filter((r) => r.classification === 'disability_specific'),
    [filteredRecords]
  );

  const generalWomenRecords = useMemo(
    () => filteredRecords.filter((r) => r.classification === 'general_women_inclusive'),
    [filteredRecords]
  );

  const duplicateCheck = useMemo(
    () => checkDuplicateBenefitConflicts(compareIds, records),
    [compareIds, records]
  );

  const missingStateCoverage = useMemo(
    () => selectedState !== 'All' && !hasStateSpecificCoverage(records, selectedState),
    [records, selectedState]
  );

  const hasActiveFilters = Boolean(
    classification !== 'all' ||
      supportDomain !== 'all' ||
      recordKind !== 'all' ||
      selectedState !== 'All' ||
      !includeNational ||
      ageBand !== 'all' ||
      ageInput.trim() !== '' ||
      statusFilter !== 'all' ||
      hideStale ||
      query.trim() !== ''
  );

  const syncUrlParams = useCallback(
    (overrides = {}) => {
      const next = {
        classification,
        supportDomain,
        recordKind,
        state: selectedState,
        ageBand,
        status: statusFilter,
        query,
        ...overrides,
      };
      const { path } = buildSafeSupportShareUrl('', next);
      const qs = path.includes('?') ? path.split('?')[1] : '';
      setSearchParams(new URLSearchParams(qs), { replace: true });
    },
    [classification, supportDomain, recordKind, selectedState, ageBand, statusFilter, query, setSearchParams]
  );

  const handleQueryChange = (value) => {
    if (hasSensitivePersonalData(value)) {
      setSearchPrivacyNotice(
        'Do not enter Aadhaar, PAN, UDID numbers, phone numbers, email addresses, or bank details. Sensitive text was blocked from the search and URL.'
      );
      return;
    }
    setSearchPrivacyNotice('');
    setQuery(value);
    syncUrlParams({ query: value });
  };

  const handleResetFilters = () => {
    setClassification('all');
    setSupportDomain('all');
    setRecordKind('all');
    setSelectedState('All');
    setIncludeNational(true);
    setAgeBand('all');
    setAgeInput('');
    setDisabilityCertFilter('unspecified');
    setStatusFilter('all');
    setHideStale(false);
    setQuery('');
    setSearchPrivacyNotice('');
    setSearchParams({}, { replace: true });
    setAnnouncement('All directory filters reset.');
  };

  const handleShareLink = async () => {
    const { path, omitted } = buildSafeSupportShareUrl('/women-disability-support', {
      classification,
      supportDomain,
      recordKind,
      state: selectedState,
      ageBand,
      status: statusFilter,
      query,
      age: ageInput,
      hasPrivateNotes: Object.keys(privateNotes).length > 0,
    });
    const safeEvent = buildSafeSupportAnalyticsEvent('share_filter_link', {
      classification,
      supportDomain,
      recordKind,
      state: selectedState,
      ageBand,
      status: statusFilter,
    });
    const fullUrl =
      typeof window !== 'undefined' ? `${window.location.origin}${path}` : path;
    const copyResult = await copyLinkToClipboard(fullUrl);
    const omittedText =
      omitted.length > 0 ? ` Excluded for privacy: ${omitted.join(', ')}.` : '';
    setShareFeedback(
      copyResult === 'copied'
        ? `Shareable filter link copied.${omittedText}`
        : `Shareable filter link ready: ${fullUrl}.${omittedText}`
    );
    setAnnouncement(`Safe filter link prepared for ${safeEvent.event} without personal data.`);
  };

  const handleToggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const getDraft = (id) =>
    noteDrafts[id] ||
    privateNotes[id] || {
      applicationStatus: 'considering',
      note: '',
      completedChecklist: {},
    };

  const updateDraft = (id, patch) => {
    setNoteDrafts((prev) => ({
      ...prev,
      [id]: { ...getDraft(id), ...patch },
    }));
  };

  const handleSaveNote = (id) => {
    const draft = getDraft(id);
    try {
      const saved = savePrivateSupportNote(id, draft);
      setPrivateNotes((prev) => ({ ...prev, [id]: saved }));
      setNoteErrors((prev) => ({ ...prev, [id]: '' }));
      setExportPreview('');
      setStorageReadError('');
      setNoteFeedback('Private application note saved locally on this device only.');
    } catch (err) {
      setNoteErrors((prev) => ({ ...prev, [id]: err.message }));
    }
  };

  const handleDeleteNote = (id) => {
    try {
      deletePrivateSupportNote(id);
      setPrivateNotes((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setNoteDrafts((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setNoteErrors((prev) => ({ ...prev, [id]: '' }));
      setExportPreview('');
      setNoteFeedback('Saved note deleted from this browser.');
    } catch (err) {
      setNoteErrors((prev) => ({ ...prev, [id]: err.message }));
    }
  };

  const handleDeleteAllNotes = () => {
    try {
      deleteAllPrivateSupportNotes();
      setPrivateNotes({});
      setNoteDrafts({});
      setNoteErrors({});
      setExportPreview('');
      setStorageReadError('');
      setNoteFeedback('All saved application notes deleted from this device.');
    } catch (err) {
      setNoteFeedback(err.message);
    }
  };

  const handleExportNotes = () => {
    try {
      const payload = exportPrivateSupportNotesPayload();
      const json = JSON.stringify(payload, null, 2);
      setExportPreview(json);
      if (typeof document !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
        try {
          const blob = new Blob([json], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'women-disability-support-private-notes.json';
          document.body.appendChild(link);
          link.click();
          link.remove();
          URL.revokeObjectURL(url);
        } catch {
          // Headless/restricted environments fall back to the inline JSON preview below.
        }
      }
      setNoteFeedback('Private notes exported as JSON (local file/preview ready).');
    } catch (err) {
      setExportPreview('');
      setNoteFeedback(err.message);
    }
  };

  const showLanguageFallback = !isServiceContentTranslated(language);

  const renderCard = (record) => {
    const effective = getEffectiveRecordState(record, refDate);
    const localizedTitle = getLocalizedField(record, 'title', language);
    const localizedSummary = getLocalizedField(record, 'plainLanguageOverview', language);
    const officialLink = safeHttpUrl(record.officialSourceUrl);
    const portalLink = safeHttpUrl(record.applicationPortalUrl);
    const eligibilityCheck = evaluateRecordEligibility(
      record,
      {
        age: ageValidation.valid ? ageValidation.age : null,
        state: selectedState,
        hasBenchmarkDisability40Plus: disabilityCertFilter,
      },
      refDate
    );
    const isCompared = compareIds.includes(record.id);
    const isNotesOpen = openNotesId === record.id;
    const draft = getDraft(record.id);
    const hasSavedNote = Boolean(privateNotes[record.id]);

    const isRuleWithheld =
      effective.isStale || effective.isFutureVerification;

    const getRuleDisplayText = (ruleKey, rule) => {
      if (isRuleWithheld) {
        return 'Cautioned / withheld: source verification is stale (>180 days) or unverified — recheck current rules directly on the official source below.';
      }
      const primary = isPlainLanguage ? rule?.plainLanguage : rule?.summary;
      const fallback = primary || rule?.plainLanguage || rule?.summary;
      if (!fallback) {
        return 'Unavailable — not verified from an official source.';
      }
      if (ruleKey === 'applicationChannel') {
        return `${fallback}${record.deadlineNote ? ` (${record.deadlineNote})` : ''}${record.helpline ? ` Helpline: ${record.helpline}.` : ''}`;
      }
      return fallback;
    };

    return (
      <article
        key={record.id}
        className="wds-card"
        aria-labelledby={`wds-title-${record.id}`}
        data-testid={`support-card-${record.id}`}
      >
        <div className="wds-badges">
          <span
            className={`wds-badge ${
              record.classification === 'disability_specific'
                ? 'wds-badge--disability'
                : 'wds-badge--general'
            }`}
          >
            {record.classification === 'disability_specific'
              ? t('womenDisabilityDirectory.trackDisability', 'Disability-specific')
              : t('womenDisabilityDirectory.trackGeneralWomen', 'General women scheme (inclusive)')}
          </span>
          <span className="wds-badge">
            {record.recordKind === 'facility'
              ? t('womenDisabilityDirectory.kindFacility', 'Facility / Helpline')
              : t('womenDisabilityDirectory.kindScheme', 'Financial / Support Scheme')}
          </span>
          <span className="wds-badge">{DOMAIN_LABELS[record.supportDomain]}</span>
          <span className={`wds-badge ${STATUS_BADGE_CLASS[effective.status] || ''}`}>
            {STATUS_LABELS[effective.status] || effective.status}
          </span>
          {effective.isStale && (
            <span className="wds-badge wds-badge--warning">
              Stale source ({effective.ageDays ?? '>180'} days)
            </span>
          )}
        </div>

        <h3 id={`wds-title-${record.id}`} className="wds-card-title">
          {localizedTitle.text}
        </h3>

        {localizedTitle.isFallback && language !== 'en' && (
          <p className="wds-card-summary" style={{ fontSize: '0.82rem' }}>
            Shown in English (official translation unavailable in selected language).
          </p>
        )}

        <p className="wds-card-summary">{localizedSummary.text}</p>

        {effective.transparencyNotice && (
          <div className="wds-banner wds-banner--offline" role="status">
            <strong>Status notice:</strong> {effective.transparencyNotice}
          </div>
        )}

        <dl className="wds-rule-list">
          {RULE_ITEMS.map(([ruleKey, ruleLabel]) => {
            const rule = record.rules?.[ruleKey];
            const ruleStatus = rule?.status || 'unavailable';
            const ruleLink = safeHttpUrl(rule?.officialSourceUrl);
            return (
              <div key={ruleKey} className="wds-rule-item">
                <dt>
                  <span>{ruleLabel}</span>
                  {ruleStatus !== 'active' && (
                    <span className={`wds-badge ${STATUS_BADGE_CLASS[ruleStatus] || ''}`}>
                      {STATUS_LABELS[ruleStatus] || ruleStatus}
                    </span>
                  )}
                </dt>
                <dd>
                  <p style={{ margin: 0 }}>{getRuleDisplayText(ruleKey, rule)}</p>
                  <p className="wds-rule-meta">
                    <span>Authority: {rule?.issuingAuthority || record.issuingAuthority}</span>
                    <span> · Verified: {rule?.lastVerifiedAt || record.lastVerifiedAt}</span>
                    {rule?.publicationDate && <span> · Published: {rule.publicationDate}</span>}
                    {rule?.effectiveDate && <span> · Effective: {rule.effectiveDate}</span>}
                    {ruleLink && (
                      <>
                        {' · '}
                        <a
                          href={ruleLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="wds-link"
                        >
                          Rule source
                          <span className="sr-only"> for {ruleLabel} (opens in a new tab)</span>
                        </a>
                      </>
                    )}
                  </p>
                </dd>
              </div>
            );
          })}
        </dl>

        <div className="wds-safeguard-box">
          <strong>Duplicate-benefit safeguard:</strong>{' '}
          {isPlainLanguage
            ? record.duplicateBenefitSafeguard.plainLanguage
            : record.duplicateBenefitSafeguard.summary}
        </div>

        <div className="wds-banner" role="note" aria-label={`Eligibility guidance for ${record.title}`}>
          <strong>Check summary:</strong> {eligibilityCheck.label}
          {eligibilityCheck.reasons.length > 0 && ` — ${eligibilityCheck.reasons[0]}`}
          {eligibilityCheck.caveats.length > 0 && ` ${eligibilityCheck.caveats[0]}`}
        </div>

        <dl className="wds-provenance" aria-label="Source provenance">
          <div>
            <dt>Issuing authority:</dt>
            <dd>{record.issuingAuthority}</dd>
          </div>
          <div>
            <dt>Jurisdiction:</dt>
            <dd>{formatJurisdiction(record.jurisdiction)}</dd>
          </div>
          <div>
            <dt>Publication date:</dt>
            <dd>{formatDateOrFallback(record.publicationDate, 'Unavailable / unprinted on source')}</dd>
          </div>
          <div>
            <dt>Effective date:</dt>
            <dd>{formatDateOrFallback(record.effectiveDate, 'Unknown / unstated on source')}</dd>
          </div>
          <div>
            <dt>Last verified:</dt>
            <dd>{record.lastVerifiedAt}</dd>
          </div>
          <div>
            <dt>Official source:</dt>
            <dd>
              {officialLink ? (
                <a
                  href={officialLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wds-link"
                >
                  Open official source <ExternalLink size={13} aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                'Unavailable'
              )}
              {portalLink && portalLink !== officialLink && (
                <>
                  {' · '}
                  <a
                    href={portalLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="wds-link"
                  >
                    Application portal <ExternalLink size={13} aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </>
              )}
            </dd>
          </div>
        </dl>

        <div className="wds-actions-row">
          <button
            type="button"
            className={`wds-btn ${isCompared ? 'wds-btn--primary' : ''}`}
            aria-pressed={isCompared}
            onClick={() => handleToggleCompare(record.id)}
          >
            {isCompared ? 'Selected for overlap check' : 'Compare for duplicate-benefit check'}
          </button>

          <button
            type="button"
            className="wds-btn"
            aria-expanded={isNotesOpen}
            onClick={() => setOpenNotesId(isNotesOpen ? null : record.id)}
          >
            {hasSavedNote ? 'Edit private note (saved locally)' : 'Private application note'}
          </button>

          {a11y?.speakText && (
            <button
              type="button"
              className="wds-btn"
              onClick={() =>
                a11y.isSpeaking
                  ? a11y.stopSpeaking()
                  : a11y.speakText(`${record.title}. ${record.plainLanguageOverview}`)
              }
            >
              <Volume2 size={15} aria-hidden="true" />
              <span>{a11y.isSpeaking ? 'Stop audio' : 'Read aloud'}</span>
            </button>
          )}
        </div>

        {isNotesOpen && (
          <div className="wds-notes-box" aria-label={`Private application notes for ${record.title}`}>
            <p style={{ margin: 0, fontSize: '0.84rem' }}>
              Saved only in this browser. Never put Aadhaar, UDID numbers, phone numbers, email addresses, or bank details here.
            </p>
            <div className="wds-field">
              <label htmlFor={`note-status-${record.id}`} className="wds-label">
                Preparation status
              </label>
              <select
                id={`note-status-${record.id}`}
                className="wds-select"
                value={draft.applicationStatus}
                onChange={(e) => updateDraft(record.id, { applicationStatus: e.target.value })}
              >
                {NOTE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {NOTE_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              {CHECKLIST_STEPS.map(([stepId, stepLabel]) => (
                <label key={stepId} className="wds-checkbox-label">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.completedChecklist?.[stepId])}
                    onChange={(e) =>
                      updateDraft(record.id, {
                        completedChecklist: {
                          ...(draft.completedChecklist || {}),
                          [stepId]: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>{stepLabel}</span>
                </label>
              ))}
            </div>

            <div className="wds-field">
              <label htmlFor={`note-text-${record.id}`} className="wds-label">
                Private reminders (no personal identifiers)
              </label>
              <textarea
                id={`note-text-${record.id}`}
                className="wds-textarea"
                maxLength={1000}
                value={draft.note || ''}
                onChange={(e) => updateDraft(record.id, { note: e.target.value })}
              />
            </div>

            {noteErrors[record.id] && (
              <p className="wds-error-text" role="alert">
                {noteErrors[record.id]}
              </p>
            )}

            <div className="wds-actions-row">
              <button
                type="button"
                className="wds-btn wds-btn--primary"
                onClick={() => handleSaveNote(record.id)}
              >
                Save private note
              </button>
              {hasSavedNote && (
                <button
                  type="button"
                  className="wds-btn wds-btn--danger"
                  onClick={() => handleDeleteNote(record.id)}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  <span>Delete note</span>
                </button>
              )}
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="section wds-directory">
      <div className="container">
        <StandardPageHeader
          eyebrow={t('womenDisabilityDirectory.eyebrow', 'Verified Welfare & Protection Guidance')}
          eyebrowIcon={<HeartHandshake size={16} aria-hidden="true" />}
          badgeText={t('womenDisabilityDirectory.badge', 'Disability & Women Support')}
          badgeType="accent"
          title={t(
            'womenDisabilityDirectory.title',
            'Financial Support Directory for Girls & Women with Disabilities'
          )}
          subtitle={t(
            'womenDisabilityDirectory.subtitle',
            'Explore education continuation, safety, livelihood, residential support, and state-specific assistance. Disability-specific benefits are clearly separated from general women schemes.'
          )}
          maxWidth="780px"
        />

        <nav className="wds-skip-links" aria-label="Directory quick jumps">
          <a href="#wds-filters" className="wds-skip-link">
            Jump to filters
          </a>
          <a href="#wds-disability-specific-section" className="wds-skip-link">
            Disability-specific benefits ({disabilitySpecificRecords.length})
          </a>
          <a href="#wds-general-women-section" className="wds-skip-link">
            General women schemes ({generalWomenRecords.length})
          </a>
          <a href="#wds-duplicate-checker" className="wds-skip-link">
            Duplicate-benefit checker
          </a>
          <Link to="/services" className="wds-skip-link">
            Back to Public Services Directory
          </Link>
        </nav>

        {isOffline && (
          <div className="wds-banner wds-banner--offline" role="status" aria-live="polite">
            <WifiOff size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
            <strong>Offline mode:</strong> Showing cached directory records and your local browser notes. External government portals and fresh verification notices require an active internet connection.
          </div>
        )}

        {showLanguageFallback && (
          <div className="wds-banner wds-banner--language" role="status">
            <UntranslatedBadge />
            <p style={{ margin: 0 }}>
              <strong>Language note:</strong> {FALLBACK_NOTE} Scheme records without a reviewed translation fall back to English transparently.
            </p>
          </div>
        )}

        {storageReadError && (
          <div className="wds-banner wds-banner--error" role="alert">
            <strong>Local notes notice:</strong> {storageReadError}{' '}
            <button type="button" className="wds-btn wds-btn--danger" onClick={handleDeleteAllNotes}>
              Clear corrupted local notes
            </button>
          </div>
        )}

        <div className="wds-banner wds-banner--privacy" role="note">
          <strong>Privacy &amp; non-guarantee notice:</strong> {NON_GUARANTEE_DISCLAIMER}{' '}
          {PRIVATE_OMITTED_URL_NOTE}
        </div>

        {/* Track Switcher & Reading Mode */}
        <div className="wds-controls-bar">
          <div
            className="wds-track-tabs"
            role="group"
            aria-label={t('womenDisabilityDirectory.trackLabel', 'Filter by scheme track')}
          >
            {[
              ['all', `All tracks (${records.length})`],
              ['disability_specific', 'Disability-specific benefits only'],
              ['general_women_inclusive', 'General women schemes (inclusive)'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className="wds-tab"
                aria-pressed={classification === value}
                onClick={() => {
                  setClassification(value);
                  syncUrlParams({ classification: value });
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {togglePlainLanguage && (
            <div role="group" aria-label="Reading mode">
              <button
                type="button"
                className="wds-tab"
                aria-pressed={isPlainLanguage}
                onClick={togglePlainLanguage}
              >
                {isPlainLanguage ? 'Plain language: On' : 'Plain language: Off'}
              </button>
            </div>
          )}
        </div>

        {/* Filters */}
        <section id="wds-filters" className="wds-panel" aria-labelledby="wds-filters-heading">
          <h2 id="wds-filters-heading">
            {t('womenDisabilityDirectory.filtersHeading', 'Filter by jurisdiction, support area, age band & status')}
          </h2>

          <div className="wds-filters-grid">
            <div className="wds-field">
              <label htmlFor="wds-search" className="wds-label">
                {t('womenDisabilityDirectory.searchLabel', 'Keyword search')}
              </label>
              <input
                id="wds-search"
                type="search"
                className="wds-input"
                maxLength={100}
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="e.g. scholarship, hostel, 181, ADIP"
              />
            </div>

            <div className="wds-field">
              <label htmlFor="wds-state" className="wds-label">
                {t('womenDisabilityDirectory.stateLabel', 'State / Union Territory')}
              </label>
              <select
                id="wds-state"
                className="wds-select"
                value={selectedState}
                onChange={(e) => {
                  setSelectedState(e.target.value);
                  syncUrlParams({ state: e.target.value });
                }}
              >
                <option value="All">All States &amp; UTs</option>
                {INDIAN_STATES_AND_UTS.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </select>
            </div>

            <div className="wds-field">
              <label htmlFor="wds-domain" className="wds-label">
                {t('womenDisabilityDirectory.domainLabel', 'Support domain')}
              </label>
              <select
                id="wds-domain"
                className="wds-select"
                value={supportDomain}
                onChange={(e) => {
                  setSupportDomain(e.target.value);
                  syncUrlParams({ supportDomain: e.target.value });
                }}
              >
                {Object.entries(DOMAIN_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="wds-field">
              <label htmlFor="wds-kind" className="wds-label">
                Record type
              </label>
              <select
                id="wds-kind"
                className="wds-select"
                value={recordKind}
                onChange={(e) => {
                  setRecordKind(e.target.value);
                  syncUrlParams({ recordKind: e.target.value });
                }}
              >
                <option value="all">Schemes &amp; facilities</option>
                <option value="scheme">Schemes only</option>
                <option value="facility">Facilities &amp; helplines only</option>
              </select>
            </div>

            <div className="wds-field">
              <label htmlFor="wds-age-band" className="wds-label">
                Age band
              </label>
              <select
                id="wds-age-band"
                className="wds-select"
                value={ageBand}
                onChange={(e) => {
                  setAgeBand(e.target.value);
                  syncUrlParams({ ageBand: e.target.value });
                }}
              >
                {AGE_BANDS.map((band) => (
                  <option key={band.id} value={band.id}>
                    {band.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="wds-field">
              <label htmlFor="wds-age-input" className="wds-label">
                Optional age check (0–120, not saved or shared)
              </label>
              <input
                id="wds-age-input"
                type="text"
                inputMode="numeric"
                className="wds-input"
                value={ageInput}
                onChange={(e) => setAgeInput(e.target.value)}
                aria-invalid={!ageValidation.valid ? 'true' : undefined}
                aria-describedby={!ageValidation.valid ? 'wds-age-error' : undefined}
                placeholder="Leave blank or enter age"
              />
              {!ageValidation.valid && (
                <p id="wds-age-error" className="wds-error-text" role="alert">
                  {ageValidation.error}
                </p>
              )}
            </div>

            <div className="wds-field">
              <label htmlFor="wds-cert" className="wds-label">
                UDID / 40%+ disability certificate (optional)
              </label>
              <select
                id="wds-cert"
                className="wds-select"
                value={disabilityCertFilter}
                onChange={(e) => setDisabilityCertFilter(e.target.value)}
              >
                <option value="unspecified">Prefer not to specify</option>
                <option value="yes">Yes (40%+ certified disability / UDID)</option>
                <option value="no">Not yet certified / under 40%</option>
              </select>
            </div>

            <div className="wds-field">
              <label htmlFor="wds-status" className="wds-label">
                Verification status
              </label>
              <select
                id="wds-status"
                className="wds-select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  syncUrlParams({ status: e.target.value });
                }}
              >
                <option value="all">All statuses</option>
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {searchPrivacyNotice && (
            <p className="wds-error-text" role="alert">
              {searchPrivacyNotice}
            </p>
          )}

          <div className="wds-checkbox-row">
            <label className="wds-checkbox-label">
              <input
                type="checkbox"
                checked={includeNational}
                onChange={(e) => setIncludeNational(e.target.checked)}
              />
              <span>Include All-India (National) schemes when a state is selected</span>
            </label>

            <label className="wds-checkbox-label">
              <input
                type="checkbox"
                checked={hideStale}
                onChange={(e) => setHideStale(e.target.checked)}
              />
              <span>Hide records verified more than 180 days ago</span>
            </label>
          </div>

          <div className="wds-actions-row">
            {hasActiveFilters && (
              <button type="button" className="wds-btn" onClick={handleResetFilters}>
                <RotateCcw size={15} aria-hidden="true" />
                <span>Reset filters</span>
              </button>
            )}

            <button type="button" className="wds-btn" onClick={handleShareLink}>
              <Share2 size={15} aria-hidden="true" />
              <span>Copy safe filter link</span>
            </button>

            <button type="button" className="wds-btn" onClick={handleExportNotes}>
              <Download size={15} aria-hidden="true" />
              <span>Export private notes (JSON)</span>
            </button>

            {Object.keys(privateNotes).length > 0 && (
              <button type="button" className="wds-btn wds-btn--danger" onClick={handleDeleteAllNotes}>
                <Trash2 size={15} aria-hidden="true" />
                <span>Delete all saved notes ({Object.keys(privateNotes).length})</span>
              </button>
            )}
          </div>

          {shareFeedback && (
            <p role="status" aria-live="polite" style={{ margin: '0.6rem 0 0', fontSize: '0.88rem' }}>
              {shareFeedback}
            </p>
          )}

          {noteFeedback && (
            <p role="status" aria-live="polite" style={{ margin: '0.6rem 0 0', fontSize: '0.88rem' }}>
              {noteFeedback}
            </p>
          )}

          {exportPreview && (
            <div style={{ marginTop: '0.85rem' }}>
              <div className="wds-actions-row" style={{ marginTop: 0, marginBottom: '0.45rem' }}>
                <strong style={{ fontSize: '0.9rem' }}>Exported private notes preview (device-local only)</strong>
                <button type="button" className="wds-btn" onClick={() => setExportPreview('')}>
                  Hide JSON preview
                </button>
              </div>
              <pre className="wds-export-preview" aria-label="Exported private notes JSON preview">
                {exportPreview}
              </pre>
            </div>
          )}
        </section>

        {/* Duplicate-benefit safeguard panel */}
        <section
          id="wds-duplicate-checker"
          className="wds-panel"
          aria-labelledby="wds-duplicate-heading"
        >
          <h2 id="wds-duplicate-heading">
            Duplicate-benefit &amp; non-stacking safeguard ({duplicateCheck.selectedCount} selected)
          </h2>
          <p role="status" aria-live="polite" style={{ margin: 0 }}>
            {duplicateCheck.hasConflicts ? (
              <ShieldAlert size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
            ) : (
              <CheckCircle2 size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
            )}
            {duplicateCheck.guidance}
          </p>

          {duplicateCheck.conflicts.length > 0 && (
            <ul className="wds-conflict-list">
              {duplicateCheck.conflicts.map((conflict) => {
                const sourceHref = safeHttpUrl(conflict.officialSourceUrl);
                return (
                  <li key={conflict.pairIds.join('-')}>
                    <strong>{conflict.titles.join(' + ')}:</strong>{' '}
                    {isPlainLanguage ? conflict.plainLanguage : conflict.reason}{' '}
                    {sourceHref && (
                      <a
                        href={sourceHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="wds-link"
                      >
                        Source rule
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {duplicateCheck.individualSafeguards?.length >= 2 && !duplicateCheck.hasConflicts && (
            <ul className="wds-conflict-list">
              {duplicateCheck.individualSafeguards.map((item) => (
                <li key={item.id}>
                  <strong>{item.title}:</strong>{' '}
                  {isPlainLanguage ? item.plainLanguage : item.summary}
                </li>
              ))}
            </ul>
          )}

          {compareIds.length > 0 && (
            <div className="wds-actions-row">
              <button type="button" className="wds-btn" onClick={() => setCompareIds([])}>
                Clear overlap selection
              </button>
            </div>
          )}
        </section>

        {missingStateCoverage && (
          <div className="wds-banner wds-banner--offline" role="status" aria-live="polite">
            <strong>State coverage note ({selectedState}):</strong> State-specific cash assistance for{' '}
            {selectedState} is currently unavailable / not yet verified in this directory. Zero state-specific entries here does not mean no state benefit exists — check {selectedState}&apos;s Social Welfare / Differently Abled Department portal or central NSAP guidance.
          </div>
        )}

        {/* Main Results / Loading / Service-Unavailable / Empty */}
        <div
          ref={resultsRegionRef}
          tabIndex={-1}
          role="region"
          aria-label="Financial support directory results"
        >
          {directoryState === 'loading' ? (
            <section className="wds-panel" role="status" aria-live="polite" aria-busy="true">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <Loader2 size={20} className="animate-spin" aria-hidden="true" />
                <h2 style={{ margin: 0 }}>Loading financial support directory…</h2>
              </div>
              <p style={{ margin: '0.5rem 0 0' }}>
                Preparing verified government schemes, facilities, and provenance details.
              </p>
            </section>
          ) : directoryState === 'error' ? (
            <section className="wds-banner wds-banner--error" role="alert" aria-live="assertive">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
                <AlertTriangle size={20} aria-hidden="true" />
                <div>
                  <h2 style={{ margin: '0 0 0.35rem' }}>Directory service temporarily unavailable</h2>
                  <p style={{ margin: '0 0 0.65rem' }}>
                    {loadError ||
                      'We could not load the directory records right now. This does not mean official benefits are unavailable.'}
                  </p>
                  <button type="button" className="wds-btn wds-btn--primary" onClick={handleRetryLoad}>
                    <RefreshCw size={15} aria-hidden="true" />
                    <span>Retry loading directory</span>
                  </button>
                  <ul className="wds-portal-list">
                    {OFFICIAL_PORTAL_FALLBACKS.map((portal) => (
                      <li key={portal.url}>
                        <a
                          href={portal.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="wds-link"
                        >
                          {portal.name}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>{' '}
                        — {portal.scope}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          ) : filteredRecords.length === 0 ? (
            <section className="wds-panel" role="status" aria-live="polite">
              <h2>No matching schemes or facilities in this view</h2>
              <p>
                Zero matches in this filtered view does not mean no official benefit exists in your state. Check your State Social Welfare / Differently Abled Department portal or reset filters below.
              </p>
              <div className="wds-actions-row">
                {hasActiveFilters && (
                  <button type="button" className="wds-btn wds-btn--primary" onClick={handleResetFilters}>
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>Reset all filters</span>
                  </button>
                )}
                {query && (
                  <button type="button" className="wds-btn" onClick={() => handleQueryChange('')}>
                    Clear search
                  </button>
                )}
              </div>
            </section>
          ) : (
            <>
              {(classification === 'all' || classification === 'disability_specific') && (
                <section
                  id="wds-disability-specific-section"
                  aria-labelledby="wds-disability-heading"
                >
                  <div className="wds-section-heading">
                    <h2 id="wds-disability-heading">
                      Disability-specific benefits &amp; facilities ({disabilitySpecificRecords.length})
                    </h2>
                    <p>
                      Programs designed specifically for persons with disabilities (including dedicated or inclusive provisions for girls and women).
                    </p>
                  </div>
                  {disabilitySpecificRecords.length > 0 ? (
                    <div className="wds-cards-grid">
                      {disabilitySpecificRecords.map(renderCard)}
                    </div>
                  ) : (
                    <p role="status">No disability-specific entries match the active filters.</p>
                  )}
                </section>
              )}

              {(classification === 'all' || classification === 'general_women_inclusive') && (
                <section
                  id="wds-general-women-section"
                  aria-labelledby="wds-general-women-heading"
                >
                  <div className="wds-section-heading">
                    <h2 id="wds-general-women-heading">
                      General women schemes &amp; services (inclusive of disabled applicants) ({generalWomenRecords.length})
                    </h2>
                    <p>
                      Broader women and girl schemes that disabled applicants may use. Always check physical/communication accessibility and scholarship non-stacking rules.
                    </p>
                  </div>
                  {generalWomenRecords.length > 0 ? (
                    <div className="wds-cards-grid">
                      {generalWomenRecords.map(renderCard)}
                    </div>
                  ) : (
                    <p role="status">No general women entries match the active filters.</p>
                  )}
                </section>
              )}
            </>
          )}
        </div>

        <section className="wds-panel" aria-labelledby="wds-related-guides-heading">
          <h2 id="wds-related-guides-heading">Related Civic Help Setu directories &amp; grievance tools</h2>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.92rem' }}>
            Use these existing Civic Help Setu guides for Niramaya health coverage, Samarth centres, caregiver assistance, or disability commissioner escalation without duplicating work:
          </p>
          <ul className="wds-related-guides">
            {RELATED_CIVIC_GUIDES.map((guide) => (
              <li key={guide.to}>
                <Link to={guide.to} className="wds-link">
                  {guide.title}
                </Link>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.86rem' }}>{guide.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
      </div>
    </div>
  );
}
