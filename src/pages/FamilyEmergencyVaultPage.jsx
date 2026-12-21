import { useContext, useEffect, useMemo, useState } from 'react';
import {
  ALLOWED_RETENTION_DAYS,
  AUTHORITATIVE_BOUNDARY_NOTICE,
  CONSENT_STATUS,
  CONTACT_CHANNELS,
  COUNTRY_MODELS,
  DEFAULT_REFERENCE_DATE,
  DEFAULT_RETENTION_DAYS,
  DOCUMENT_HINT_CATEGORIES,
  LANGUAGE_MODELS,
  MAX_NOTE_LENGTH,
  POLICY_TYPES,
  PRIVACY_MINIMISATION_NOTICE,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPES,
  RULE_LAYERS,
  SHARE_EXPIRY_PRESETS,
  SHARE_SCOPES,
  TRANSLATION_PROVENANCE_STATUS,
} from '../data/familyEmergencyVaultData';
import {
  ALLOWED_REVIEWER_ROLES,
  addDocumentLocationHint,
  addFamilyContactHint,
  addPolicyReferenceHint,
  buildPrintableEmergencyBrief,
  buildPublicShareUrlQueryString,
  createDefaultEmergencyProfile,
  defaultFamilyVaultSourceStore,
  exportVaultGuidanceJson,
  exportVaultGuidanceMarkdown,
  routeFamilyEmergencyVault,
  validateNoCredentialsOrSensitiveData,
  validateVaultPassphrase,
} from '../services/familyEmergencyVaultService';
import {
  accessStoredFamilyShareBrief,
  cacheOfflineGuidanceContext,
  deleteAndPurgeFamilyEmergencyVault,
  getFamilyVaultStateSummary,
  getUnlockedSessionProfile,
  issueStoredFamilyShareGrant,
  lockFamilyEmergencyVault,
  revokeStoredFamilyShareGrant,
  saveEncryptedFamilyVaultProfile,
  setFamilyVaultConsent,
  unlockFamilyEmergencyVault,
} from '../services/familyEmergencyVaultStorage';
import { purgeCitizenStorageOnConsentWithdrawal } from '../services/sensitiveStorageGuardService';
import { LanguageContext } from '../context/LanguageContext';
import { useOptionalAuth } from '../context/AuthContext';
import './FamilyEmergencyVaultPage.css';

const TABS = [
  { id: 'vault', labelKey: 'tabVault' },
  { id: 'rules', labelKey: 'tabRules' },
  { id: 'sharing', labelKey: 'tabSharing' },
  { id: 'sources', labelKey: 'tabSources' },
];

function resolveBrowserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function triggerFileDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return;
  const blob = new Blob([content], { type: mimeType });
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(href);
}

function translationBadgeClass(status) {
  if (status === TRANSLATION_PROVENANCE_STATUS.REVIEWED) return 'fev-badge fev-badge--verified';
  if (status === TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW) {
    return 'fev-badge fev-badge--warn';
  }
  return 'fev-badge fev-badge--info';
}

function freshnessBadgeClass(freshness) {
  if (!freshness || freshness.suppressed) return 'fev-badge fev-badge--danger';
  if (freshness.freshnessStatus === 'EXPIRING_SOON') return 'fev-badge fev-badge--warn';
  return 'fev-badge fev-badge--verified';
}

function renderRuleCard(rule, copy, lowBandwidthMode) {
  const { freshness, sourceCitation, issuingAuthority } = rule;
  const translationLabel =
    rule.translationStatus === TRANSLATION_PROVENANCE_STATUS.REVIEWED
      ? copy.translationReviewed
      : rule.translationStatus === TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW
        ? copy.translationMachine
        : copy.translationFallback;

  return (
    <article
      key={rule.id}
      className={`fev-card ${freshness.suppressed ? 'fev-card--suppressed' : ''}`}
      data-testid={`vault-rule-${rule.id}`}
    >
      <div className="fev-card-header">
        <h3>{rule.title}</h3>
        <div className="fev-badges">
          <span className={freshnessBadgeClass(freshness)}>
            {freshness.suppressed
              ? `SUPPRESSED (${freshness.suppressionReasons.join(', ')})`
              : `${freshness.freshnessStatus} • Verified`}
          </span>
          <span className="fev-badge fev-badge--info">Impact: {rule.impactLevel}</span>
          <span className={translationBadgeClass(rule.translationStatus)}>{translationLabel}</span>
        </div>
      </div>

      <p>{rule.explanation}</p>
      {!lowBandwidthMode && rule.transliteration && (
        <p>
          <strong>Transliteration:</strong> {rule.transliteration}
        </p>
      )}
      <p>
        <strong>Canonical Term:</strong> {rule.legalTermPreserved}
      </p>

      <div
        className={`fev-actionable-box ${
          freshness.suppressed ? 'fev-actionable-box--suppressed' : ''
        }`}
        data-testid={`vault-actionable-${rule.id}`}
      >
        {rule.actionableNotice}
      </div>

      {sourceCitation && (
        <div className="fev-meta-grid">
          <div>
            <strong>Issuing Authority:</strong> {issuingAuthority?.name || sourceCitation.issuingAuthorityId}
          </div>
          <div>
            <strong>Effective Date:</strong> {sourceCitation.effectiveDate}
          </div>
          <div>
            <strong>Last Verified:</strong> {sourceCitation.lastVerifiedAt}
          </div>
          <div>
            <strong>Version:</strong> {sourceCitation.version}
          </div>
          <div>
            <strong>Official Portal:</strong>{' '}
            <a href={sourceCitation.canonicalUrl} target="_blank" rel="noopener noreferrer">
              {sourceCitation.canonicalUrl}
            </a>
          </div>
        </div>
      )}
    </article>
  );
}

export default function FamilyEmergencyVaultPage({
  store = defaultFamilyVaultSourceStore,
  storage: propStorage,
  initialCountry = 'AE',
  initialLanguage,
  referenceDate = DEFAULT_REFERENCE_DATE,
  cryptoOptions,
} = {}) {
  const langCtx = useContext(LanguageContext);
  const auth = useOptionalAuth();
  const actorId = auth?.user?.id || null;
  const activeStorage = propStorage ?? resolveBrowserStorage();

  const initialSummary = useMemo(
    () => getFamilyVaultStateSummary({ storage: activeStorage, actorId }),
    [activeStorage, actorId]
  );

  const [countryCode, setCountryCode] = useState(
    initialSummary.offlineCachedContext?.countryCode || initialCountry
  );
  const [languageCode, setLanguageCode] = useState(
    initialLanguage || initialSummary.offlineCachedContext?.languageCode || langCtx?.language || 'en'
  );
  const [lowBandwidthMode, setLowBandwidthMode] = useState(false);
  const [plainLanguageMode, setPlainLanguageMode] = useState(true);
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [browserOffline, setBrowserOffline] = useState(() =>
    typeof navigator !== 'undefined' && navigator.onLine === false
  );
  const [activeTab, setActiveTab] = useState('vault');

  const [consent, setConsent] = useState(initialSummary.consent);
  const [retentionDays, setRetentionDays] = useState(
    initialSummary.consent.retentionDays || DEFAULT_RETENTION_DAYS
  );
  const [shareOptIn, setShareOptIn] = useState(Boolean(initialSummary.consent.shareOptIn));
  const [hasEncryptedProfile, setHasEncryptedProfile] = useState(initialSummary.hasEncryptedProfile);
  const [isLocked, setIsLocked] = useState(initialSummary.isLocked);
  const [accessLogs, setAccessLogs] = useState(initialSummary.accessLogs);
  const [profile, setProfile] = useState(() => {
    const unlocked = getUnlockedSessionProfile({ actorId });
    return unlocked || createDefaultEmergencyProfile({ countryCode: initialCountry });
  });

  // Passphrase inputs live only in component state during active user interaction
  const [vaultPassphrase, setVaultPassphrase] = useState('');
  const [unlockPassphraseInput, setUnlockPassphraseInput] = useState('');
  const [isWorking, setIsWorking] = useState(false);

  // Form states for emergency profile items
  const [contactLabel, setContactLabel] = useState('');
  const [contactRelation, setContactRelation] = useState('');
  const [contactChannel, setContactChannel] = useState(CONTACT_CHANNELS.FAMILY_CALL_HINT);
  const [contactHint, setContactHint] = useState('');

  const [policyProvider, setPolicyProvider] = useState('');
  const [policyType, setPolicyType] = useState(POLICY_TYPES.PBBY_OVERSEAS_INSURANCE);
  const [policyRefHint, setPolicyRefHint] = useState('');
  const [policyLocHint, setPolicyLocHint] = useState('');

  const [docCategory, setDocCategory] = useState(DOCUMENT_HINT_CATEGORIES.PASSPORT_BOOKLET_HINT);
  const [docLocHint, setDocLocHint] = useState('');
  const [docCustodian, setDocCustodian] = useState('');
  const [docBackupNote, setDocBackupNote] = useState('');

  // Share grant form
  const [shareRecipient, setShareRecipient] = useState('');
  const [shareExpiryHours, setShareExpiryHours] = useState(72);
  const [shareScopes, setShareScopes] = useState([
    SHARE_SCOPES.MISSIONS_AND_RULES,
    SHARE_SCOPES.DOCUMENT_HINTS,
  ]);
  const [activeBrief, setActiveBrief] = useState(null);

  // Export & print states
  const [includeHintsInExport, setIncludeHintsInExport] = useState(false);
  const [printablePreview, setPrintablePreview] = useState('');

  // Source governance & review queue
  const [storeVersion, setStoreVersion] = useState(0);
  const [flagSourceId, setFlagSourceId] = useState('src-in-mea-madad');
  const [flagSummary, setFlagSummary] = useState('');
  const [reviewerRole, setReviewerRole] = useState('consular_reviewer');
  const [reviewRationale, setReviewRationale] = useState('');

  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOffline = () => setBrowserOffline(true);
    const onOnline = () => setBrowserOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  const isOffline = simulateOffline || browserOffline;

  const routed = useMemo(
    () =>
      routeFamilyEmergencyVault({
        countryCode,
        languageCode,
        isOffline,
        hasConsent: consent.status === CONSENT_STATUS.ACTIVE,
        isEncrypted: true,
        isLocked,
        profile,
        referenceDate,
        store,
      }),
    // storeVersion invalidates memo when review queue mutations occur
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [countryCode, languageCode, isOffline, consent.status, isLocked, profile, referenceDate, store, storeVersion]
  );

  const copy = routed.language.uiCopy;
  const safeShareUrlPreview = useMemo(
    () =>
      `/family-emergency-vault${buildPublicShareUrlQueryString({
        country: countryCode,
        lang: languageCode,
        lowBw: lowBandwidthMode,
        plain: plainLanguageMode,
        tab: activeTab,
      })}`,
    [countryCode, languageCode, lowBandwidthMode, plainLanguageMode, activeTab]
  );

  const sourcesList = useMemo(() => store.listSources(), [store, storeVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const reviewQueue = useMemo(() => store.listReviewQueue(), [store, storeVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  function refreshFromStorageSummary() {
    const summary = getFamilyVaultStateSummary({ storage: activeStorage, actorId });
    setConsent(summary.consent);
    setHasEncryptedProfile(summary.hasEncryptedProfile);
    setIsLocked(summary.isLocked);
    setAccessLogs(summary.accessLogs);
  }

  function handleConsentToggle(granted, nextRetention = retentionDays, nextShareOptIn = shareOptIn) {
    setErrorMessage('');
    if (!granted) {
      deleteAndPurgeFamilyEmergencyVault({ storage: activeStorage, actorId });
      purgeCitizenStorageOnConsentWithdrawal(activeStorage);
      setProfile(createDefaultEmergencyProfile({ countryCode, languageCode }));
      setVaultPassphrase('');
      setUnlockPassphraseInput('');
      setActiveBrief(null);
      refreshFromStorageSummary();
      setStatusMessage('All encrypted emergency vault records and share grants were purged.');
      return;
    }

    const res = setFamilyVaultConsent({
      granted: true,
      shareOptIn: nextShareOptIn,
      retentionDays: nextRetention,
      storage: activeStorage,
      actorId,
    });
    setConsent(res.consent);
    setRetentionDays(res.consent.retentionDays);
    setShareOptIn(res.consent.shareOptIn);
    refreshFromStorageSummary();
    setStatusMessage(`Local encrypted storage consent enabled (${res.consent.retentionDays} days).`);
  }

  async function handleSaveEncryptedVault(e) {
    if (e) e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    if (consent.status !== CONSENT_STATUS.ACTIVE) {
      setErrorMessage('Enable opt-in local storage consent before saving your encrypted vault.');
      return;
    }

    const safety = validateNoCredentialsOrSensitiveData(profile);
    if (!safety.safe) {
      setErrorMessage(`Blocked by privacy guard (${safety.violations.join(', ')}).`);
      return;
    }

    const passToUse = vaultPassphrase || undefined;
    if (!hasEncryptedProfile || passToUse) {
      const check = validateVaultPassphrase(passToUse || '');
      if (!check.valid) {
        setErrorMessage(check.error);
        return;
      }
    }

    setIsWorking(true);
    try {
      const res = await saveEncryptedFamilyVaultProfile({
        profile: { ...profile, countryCode, languageCode },
        passphrase: passToUse,
        storage: activeStorage,
        actorId,
        cryptoOptions,
      });
      if (!res.saved) {
        setErrorMessage(res.error || `Could not save encrypted vault (${res.reason}).`);
        return;
      }
      setProfile(res.profile);
      setAccessLogs(res.accessLogs);
      setHasEncryptedProfile(true);
      setIsLocked(false);
      setVaultPassphrase('');
      setStatusMessage('Emergency profile encrypted (AES-256-GCM) and saved locally.');
    } finally {
      setIsWorking(false);
    }
  }

  async function handleUnlockVault(e) {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    setIsWorking(true);
    try {
      const res = await unlockFamilyEmergencyVault({
        passphrase: unlockPassphraseInput,
        storage: activeStorage,
        actorId,
      });
      if (!res.unlocked) {
        setAccessLogs(res.accessLogs || accessLogs);
        setErrorMessage('Incorrect passphrase or tampered encrypted vault payload.');
        return;
      }
      setProfile(res.profile);
      setCountryCode(res.profile.countryCode);
      setAccessLogs(res.accessLogs);
      setIsLocked(false);
      setUnlockPassphraseInput('');
      setStatusMessage('Encrypted emergency vault unlocked in memory.');
    } finally {
      setIsWorking(false);
    }
  }

  function handleLockVault() {
    const res = lockFamilyEmergencyVault({ storage: activeStorage, actorId });
    setIsLocked(true);
    setVaultPassphrase('');
    setUnlockPassphraseInput('');
    setActiveBrief(null);
    setProfile(createDefaultEmergencyProfile({ countryCode, languageCode }));
    setAccessLogs(res.accessLogs);
    setStatusMessage('Emergency vault locked and in-memory key cleared.');
  }

  function handleAddContact(e) {
    e.preventDefault();
    setErrorMessage('');
    const res = addFamilyContactHint(profile, {
      displayLabel: contactLabel,
      relationship: contactRelation,
      preferredChannel: contactChannel,
      reachabilityHint: contactHint,
    });
    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }
    setProfile(res.profile);
    setContactLabel('');
    setContactRelation('');
    setContactHint('');
    setStatusMessage('Trusted family contact hint staged in profile.');
  }

  function handleAddPolicy(e) {
    e.preventDefault();
    setErrorMessage('');
    const res = addPolicyReferenceHint(profile, {
      providerName: policyProvider,
      policyType,
      referenceHint: policyRefHint,
      storageLocationHint: policyLocHint,
    });
    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }
    setProfile(res.profile);
    setPolicyProvider('');
    setPolicyRefHint('');
    setPolicyLocHint('');
    setStatusMessage('Insurance policy reference hint staged in profile.');
  }

  function handleAddDocHint(e) {
    e.preventDefault();
    setErrorMessage('');
    const res = addDocumentLocationHint(profile, {
      documentCategory: docCategory,
      physicalOrDigitalLocationHint: docLocHint,
      custodianRole: docCustodian,
      backupNote: docBackupNote,
    });
    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }
    setProfile(res.profile);
    setDocLocHint('');
    setDocCustodian('');
    setDocBackupNote('');
    setStatusMessage('Document-location hint staged (zero passport scans stored).');
  }

  function handleToggleChecklist(itemId) {
    setProfile((prev) => ({
      ...prev,
      checklistProgress: {
        ...prev.checklistProgress,
        [itemId]: !prev.checklistProgress?.[itemId],
      },
    }));
  }

  async function handleIssueShareGrant(e) {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    if (!hasEncryptedProfile || isLocked) {
      setErrorMessage('Save and unlock your encrypted vault before issuing a family share grant.');
      return;
    }
    if (!shareOptIn) {
      setErrorMessage('Enable opt-in family sharing consent first.');
      return;
    }

    setIsWorking(true);
    try {
      const res = await issueStoredFamilyShareGrant({
        recipientLabel: shareRecipient,
        allowedScopes: shareScopes,
        expiryHours: shareExpiryHours,
        storage: activeStorage,
        actorId,
        cryptoOptions,
      });
      if (!res.issued) {
        setErrorMessage(`Could not issue family share grant (${res.reason}).`);
        return;
      }
      setProfile(res.profile);
      setAccessLogs(res.accessLogs);
      setShareRecipient('');
      setStatusMessage(`Issued time-bounded share grant ${res.grant.grantId}.`);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsWorking(false);
    }
  }

  async function handlePreviewShareBrief(grantId) {
    setErrorMessage('');
    setIsWorking(true);
    try {
      const res = await accessStoredFamilyShareBrief({
        grantId,
        routedResult: routed,
        storage: activeStorage,
        actorId,
        cryptoOptions,
      });
      if (!res.allowed) {
        setAccessLogs(res.accessLogs || accessLogs);
        setActiveBrief(null);
        setErrorMessage(`Family brief access denied: ${res.reason}`);
        return;
      }
      setProfile(res.profile);
      setAccessLogs(res.accessLogs);
      setActiveBrief(res.brief);
      setStatusMessage(`Generated scoped family brief for ${res.grant.recipientLabel}.`);
    } finally {
      setIsWorking(false);
    }
  }

  async function handleRevokeShareGrant(grantId) {
    setErrorMessage('');
    setIsWorking(true);
    try {
      const res = await revokeStoredFamilyShareGrant({
        grantId,
        storage: activeStorage,
        actorId,
        cryptoOptions,
      });
      if (!res.revoked) {
        setErrorMessage(`Could not revoke share grant (${res.reason}).`);
        return;
      }
      setProfile(res.profile);
      setAccessLogs(res.accessLogs);
      if (activeBrief?.grantId === grantId) setActiveBrief(null);
      setStatusMessage(`Revoked family share grant ${grantId} immediately.`);
    } finally {
      setIsWorking(false);
    }
  }

  function handleCacheOffline() {
    const res = cacheOfflineGuidanceContext({
      countryCode,
      languageCode,
      storage: activeStorage,
      actorId,
    });
    if (!res.cached) {
      setErrorMessage('Enable opt-in consent before caching your selected country & language offline.');
      return;
    }
    setStatusMessage('Cached verified offline context preference locally.');
  }

  function handlePrintBrief() {
    const text = buildPrintableEmergencyBrief({
      routed,
      profile: isLocked ? null : profile,
      includePersonalVaultHints: includeHintsInExport && !isLocked,
    });
    setPrintablePreview(text);
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      try {
        window.print();
      } catch {
        // Ignore print failures in headless environments
      }
    }
    setStatusMessage('Prepared printable emergency checklist and brief.');
  }

  function handleExportJson() {
    const json = exportVaultGuidanceJson({
      routed,
      profile: isLocked ? null : profile,
      includePersonalVaultHints: includeHintsInExport && !isLocked,
    });
    triggerFileDownload(
      `family-emergency-vault-${countryCode.toLowerCase()}.json`,
      json,
      'application/json'
    );
    setStatusMessage('Exported sanitized JSON brief.');
  }

  function handleExportMarkdown() {
    const md = exportVaultGuidanceMarkdown({
      routed,
      profile: isLocked ? null : profile,
      includePersonalVaultHints: includeHintsInExport && !isLocked,
    });
    triggerFileDownload(
      `family-emergency-vault-${countryCode.toLowerCase()}.md`,
      md,
      'text/markdown'
    );
    setStatusMessage('Exported Markdown brief.');
  }

  function handleSubmitSourceFlag(e) {
    e.preventDefault();
    setErrorMessage('');
    try {
      store.submitSourceFlag({
        sourceId: flagSourceId,
        type: REVIEW_QUEUE_TYPES.CORRECTION_REPORT,
        summary: flagSummary,
      });
      setFlagSummary('');
      setStoreVersion((v) => v + 1);
      setStatusMessage('Submitted source freshness / correction flag to human review queue.');
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  function handleReviewDecision(reviewId, decision) {
    setErrorMessage('');
    try {
      store.decideReviewItem({
        reviewId,
        decision,
        reviewerRole,
        rationale: reviewRationale,
      });
      setReviewRationale('');
      setStoreVersion((v) => v + 1);
      setStatusMessage(`Recorded human review decision (${decision}) for ${reviewId}.`);
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  const profileIsEmpty =
    profile.selectedContacts.length === 0 &&
    profile.policyReferences.length === 0 &&
    profile.documentLocationHints.length === 0;

  return (
    <main
      id="family-vault-main"
      className={`fev-page ${lowBandwidthMode ? 'fev-page--low-bw' : ''}`}
      lang={routed.language.resolvedLanguageCode}
    >
      <div className="fev-container">
        <header className="fev-header">
          <span className="fev-eyebrow">{copy.eyebrow}</span>
          <h1>{copy.pageTitle}</h1>
          <p className="fev-subtitle">{copy.pageSubtitle}</p>

          <div className="fev-toolbar fev-no-print" role="region" aria-label="Jurisdiction and accessibility controls">
            <div className="fev-field-inline">
              <label htmlFor="fev-country-select">{copy.countryLabel}</label>
              <select
                id="fev-country-select"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
              >
                {Object.values(COUNTRY_MODELS).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.nativeNames?.[routed.language.resolvedLanguageCode] || c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="fev-field-inline">
              <label htmlFor="fev-language-select">{copy.languageLabel}</label>
              <select
                id="fev-language-select"
                value={languageCode}
                onChange={(e) => setLanguageCode(e.target.value)}
              >
                {Object.values(LANGUAGE_MODELS).map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.code})
                  </option>
                ))}
              </select>
            </div>

            <label className="fev-checkbox-inline" htmlFor="fev-low-bw">
              <input
                id="fev-low-bw"
                type="checkbox"
                checked={lowBandwidthMode}
                onChange={(e) => setLowBandwidthMode(e.target.checked)}
              />
              <span>{copy.lowBandwidthLabel}</span>
            </label>

            <label className="fev-checkbox-inline" htmlFor="fev-plain-lang">
              <input
                id="fev-plain-lang"
                type="checkbox"
                checked={plainLanguageMode}
                onChange={(e) => setPlainLanguageMode(e.target.checked)}
              />
              <span>{copy.plainLanguageLabel}</span>
            </label>

            <label className="fev-checkbox-inline" htmlFor="fev-offline-sim">
              <input
                id="fev-offline-sim"
                type="checkbox"
                checked={simulateOffline}
                onChange={(e) => setSimulateOffline(e.target.checked)}
              />
              <span>{copy.offlineSimLabel}</span>
            </label>
          </div>

          <div className="fev-status-row">
            <span className={`fev-pill ${isOffline ? 'fev-pill--offline' : 'fev-pill--online'}`}>
              {isOffline ? 'OFFLINE MODE' : 'ONLINE / LOCAL-FIRST'}
            </span>
            <span className="fev-pill fev-pill--state" data-testid="fev-workflow-state">
              Workflow: {routed.workflow.state}
            </span>
            {isLocked && (
              <span className="fev-pill fev-pill--locked" data-testid="fev-locked-badge">
                ENCRYPTED VAULT LOCKED
              </span>
            )}
            <span className="fev-pill fev-pill--state">
              Safe Route URL: <code>{safeShareUrlPreview}</code>
            </span>
          </div>

          <div className="fev-actions-row fev-no-print">
            <label className="fev-checkbox-inline" htmlFor="fev-include-hints-export">
              <input
                id="fev-include-hints-export"
                type="checkbox"
                checked={includeHintsInExport}
                onChange={(e) => setIncludeHintsInExport(e.target.checked)}
                disabled={isLocked}
              />
              <span>Include unlocked emergency hints in print/export (opt-in)</span>
            </label>

            <button type="button" className="fev-btn" onClick={handlePrintBrief}>
              {copy.printButton}
            </button>
            <button type="button" className="fev-btn" onClick={handleExportJson}>
              {copy.exportJsonButton}
            </button>
            <button type="button" className="fev-btn" onClick={handleExportMarkdown}>
              {copy.exportMdButton}
            </button>
            <button type="button" className="fev-btn" onClick={handleCacheOffline}>
              Cache offline context
            </button>
          </div>
        </header>

        <section className="fev-banners" aria-label="Safety, legal boundary, and status notices">
          <div className="fev-alert fev-alert--info">{AUTHORITATIVE_BOUNDARY_NOTICE}</div>
          <div className="fev-alert fev-alert--privacy">{PRIVACY_MINIMISATION_NOTICE}</div>

          <div className="fev-alert fev-alert--info" data-testid="fev-translation-banner">
            <strong>Translation Provenance:</strong> {routed.language.disclosureNotice}
          </div>

          {routed.workflow.notices.map((notice, idx) => (
            <div key={`n-${idx}`} className="fev-alert fev-alert--warn" role="status">
              {notice}
            </div>
          ))}

          {routed.workflow.warnings.map((warning, idx) => (
            <div key={`w-${idx}`} className="fev-alert fev-alert--danger" role="alert">
              {warning}
            </div>
          ))}

          {statusMessage && (
            <div className="fev-alert fev-alert--privacy" role="status" aria-live="polite" data-testid="fev-status-msg">
              {statusMessage}
            </div>
          )}

          {errorMessage && (
            <div className="fev-alert fev-alert--danger" role="alert" data-testid="fev-error-msg">
              {errorMessage}
            </div>
          )}
        </section>

        <nav className="fev-tabs fev-no-print" role="tablist" aria-label="Emergency vault sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`fev-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              aria-controls={`fev-panel-${t.id}`}
              className="fev-tab"
              onClick={() => setActiveTab(t.id)}
            >
              {copy[t.labelKey]}
            </button>
          ))}
        </nav>

        {activeTab === 'vault' && (
          <section id="fev-panel-vault" role="tabpanel" aria-labelledby="fev-tab-vault">
            <div className="fev-card">
              <div className="fev-card-header">
                <h2>Opt-In Encrypted Storage Consent & Retention</h2>
                <span className="fev-badge fev-badge--info">Status: {consent.status}</span>
              </div>

              <div className="fev-form-grid">
                <div className="fev-form-field">
                  <label htmlFor="fev-retention-select">Access Expiry / Retention Window</label>
                  <select
                    id="fev-retention-select"
                    className="fev-select"
                    value={retentionDays}
                    onChange={(e) => {
                      const days = Number(e.target.value);
                      setRetentionDays(days);
                      if (consent.status === CONSENT_STATUS.ACTIVE) {
                        handleConsentToggle(true, days, shareOptIn);
                      }
                    }}
                  >
                    {ALLOWED_RETENTION_DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d} days (auto-expires & purges)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fev-form-field">
                  <label className="fev-checkbox-inline" htmlFor="fev-share-optin">
                    <input
                      id="fev-share-optin"
                      type="checkbox"
                      checked={shareOptIn}
                      onChange={(e) => {
                        const next = e.target.checked;
                        setShareOptIn(next);
                        if (consent.status === CONSENT_STATUS.ACTIVE) {
                          handleConsentToggle(true, retentionDays, next);
                        }
                      }}
                    />
                    <span>Opt-in to generate revocable family emergency briefs (off by default)</span>
                  </label>
                </div>
              </div>

              <div className="fev-actions-row">
                {consent.status !== CONSENT_STATUS.ACTIVE ? (
                  <button
                    type="button"
                    className="fev-btn fev-btn--primary"
                    data-testid="fev-grant-consent-btn"
                    onClick={() => handleConsentToggle(true, retentionDays, shareOptIn)}
                  >
                    Enable Local Encrypted Vault Consent
                  </button>
                ) : (
                  <button
                    type="button"
                    className="fev-btn fev-btn--danger"
                    data-testid="fev-delete-purge-btn"
                    onClick={() => handleConsentToggle(false)}
                  >
                    Delete Vault & Withdraw All Consent
                  </button>
                )}

                {hasEncryptedProfile && !isLocked && (
                  <button
                    type="button"
                    className="fev-btn"
                    data-testid="fev-lock-btn"
                    onClick={handleLockVault}
                  >
                    Lock Vault (Clear Memory Key)
                  </button>
                )}
              </div>
              {consent.expiresAt && (
                <p>
                  <strong>Scheduled Access Expiry:</strong> {consent.expiresAt}
                </p>
              )}
            </div>

            {isLocked ? (
              <form className="fev-card" onSubmit={handleUnlockVault} data-testid="fev-unlock-form">
                <h2>Unlock Encrypted Emergency Profile</h2>
                <p>
                  Your emergency profile is encrypted at rest with AES-256-GCM. Enter your local
                  passphrase to decrypt it in memory, or use &ldquo;Delete Vault & Withdraw All
                  Consent&rdquo; above to wipe it permanently.
                </p>
                <div className="fev-form-grid">
                  <div className="fev-form-field">
                    <label htmlFor="fev-unlock-passphrase">Local Vault Passphrase</label>
                    <input
                      id="fev-unlock-passphrase"
                      type="password"
                      className="fev-input"
                      value={unlockPassphraseInput}
                      onChange={(e) => setUnlockPassphraseInput(e.target.value)}
                      autoComplete="off"
                      required
                    />
                  </div>
                </div>
                <button type="submit" className="fev-btn fev-btn--primary" disabled={isWorking}>
                  Unlock Encrypted Vault
                </button>
              </form>
            ) : (
              <>
                {profileIsEmpty && (
                  <div className="fev-alert fev-alert--info" data-testid="fev-empty-state">
                    <strong>Empty Vault Profile:</strong> Add at least one trusted family contact
                    hint, insurance policy reference, or document-location hint below, then save
                    with a strong local passphrase.
                  </div>
                )}

                <form className="fev-card" onSubmit={handleSaveEncryptedVault}>
                  <div className="fev-card-header">
                    <h2>Trip Profile & Local Encryption Passphrase</h2>
                    <span className="fev-badge fev-badge--verified">
                      Passport Scans: Disabled • Financial Credentials: Disabled
                    </span>
                  </div>
                  <div className="fev-form-grid">
                    <div className="fev-form-field">
                      <label htmlFor="fev-trip-label">Non-PII Trip Label</label>
                      <input
                        id="fev-trip-label"
                        type="text"
                        className="fev-input"
                        placeholder="e.g. Dubai Work Assignment Q1"
                        value={profile.travellerLabel}
                        onChange={(e) =>
                          setProfile((prev) => ({ ...prev, travellerLabel: e.target.value }))
                        }
                      />
                    </div>
                    <div className="fev-form-field">
                      <label htmlFor="fev-vault-passphrase">
                        {hasEncryptedProfile
                          ? 'New Passphrase (optional to re-key)'
                          : 'Set Local Encryption Passphrase (min 8 chars, never stored)'}
                      </label>
                      <input
                        id="fev-vault-passphrase"
                        type="password"
                        className="fev-input"
                        value={vaultPassphrase}
                        onChange={(e) => setVaultPassphrase(e.target.value)}
                        autoComplete="off"
                      />
                    </div>
                  </div>
                  <div className="fev-form-field">
                    <label htmlFor="fev-prep-notes">
                      Emergency Readiness Notes (max {MAX_NOTE_LENGTH} chars; zero IDs or credentials)
                    </label>
                    <textarea
                      id="fev-prep-notes"
                      className="fev-textarea"
                      rows={2}
                      maxLength={MAX_NOTE_LENGTH}
                      value={profile.prepNotes}
                      onChange={(e) =>
                        setProfile((prev) => ({ ...prev, prepNotes: e.target.value }))
                      }
                    />
                  </div>
                  <div className="fev-actions-row">
                    <button
                      type="submit"
                      className="fev-btn fev-btn--primary"
                      data-testid="fev-save-encrypted-btn"
                      disabled={isWorking}
                    >
                      Encrypt & Save Emergency Profile
                    </button>
                  </div>
                </form>

                <div className="fev-grid-2">
                  <form className="fev-card" onSubmit={handleAddContact}>
                    <h3>1. Selected Trusted Family Contacts</h3>
                    <div className="fev-form-field">
                      <label htmlFor="fev-contact-label">Contact Label</label>
                      <input
                        id="fev-contact-label"
                        type="text"
                        className="fev-input"
                        placeholder="e.g. Amma (Home)"
                        value={contactLabel}
                        onChange={(e) => setContactLabel(e.target.value)}
                      />
                    </div>
                    <div className="fev-form-field">
                      <label htmlFor="fev-contact-rel">Relationship</label>
                      <input
                        id="fev-contact-rel"
                        type="text"
                        className="fev-input"
                        placeholder="e.g. Mother"
                        value={contactRelation}
                        onChange={(e) => setContactRelation(e.target.value)}
                      />
                    </div>
                    <div className="fev-form-field">
                      <label htmlFor="fev-contact-channel">Preferred Channel</label>
                      <select
                        id="fev-contact-channel"
                        className="fev-select"
                        value={contactChannel}
                        onChange={(e) => setContactChannel(e.target.value)}
                      >
                        {Object.values(CONTACT_CHANNELS).map((ch) => (
                          <option key={ch} value={ch}>
                            {ch}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="fev-form-field">
                      <label htmlFor="fev-contact-hint">
                        Masked Reachability Hint (no raw phone/email)
                      </label>
                      <input
                        id="fev-contact-hint"
                        type="text"
                        className="fev-input"
                        placeholder="e.g. Family phonebook entry ending ••88"
                        value={contactHint}
                        onChange={(e) => setContactHint(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="fev-btn" style={{ marginTop: '0.5rem' }}>
                      Add Contact Hint
                    </button>

                    <ul className="fev-list" data-testid="fev-contacts-list">
                      {profile.selectedContacts.map((c) => (
                        <li key={c.id} className="fev-list-item">
                          <div>
                            <strong>{c.displayLabel}</strong> ({c.relationship}) — {c.reachabilityHint}
                          </div>
                          <button
                            type="button"
                            className="fev-btn"
                            onClick={() =>
                              setProfile((prev) => ({
                                ...prev,
                                selectedContacts: prev.selectedContacts.filter((x) => x.id !== c.id),
                              }))
                            }
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  </form>

                  <form className="fev-card" onSubmit={handleAddPolicy}>
                    <h3>2. Insurance & Policy References</h3>
                    <div className="fev-form-field">
                      <label htmlFor="fev-policy-provider">Insurer / Policy Provider</label>
                      <input
                        id="fev-policy-provider"
                        type="text"
                        className="fev-input"
                        placeholder="e.g. PBBY / Overseas Health Insurer"
                        value={policyProvider}
                        onChange={(e) => setPolicyProvider(e.target.value)}
                      />
                    </div>
                    <div className="fev-form-field">
                      <label htmlFor="fev-policy-type">Policy Category</label>
                      <select
                        id="fev-policy-type"
                        className="fev-select"
                        value={policyType}
                        onChange={(e) => setPolicyType(e.target.value)}
                      >
                        {Object.values(POLICY_TYPES).map((pt) => (
                          <option key={pt} value={pt}>
                            {pt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="fev-form-field">
                      <label htmlFor="fev-policy-ref">
                        Masked Policy Reference Hint (never card/bank credentials)
                      </label>
                      <input
                        id="fev-policy-ref"
                        type="text"
                        className="fev-input"
                        placeholder="e.g. Policy ending ••419 (2026–2027)"
                        value={policyRefHint}
                        onChange={(e) => setPolicyRefHint(e.target.value)}
                      />
                    </div>
                    <div className="fev-form-field">
                      <label htmlFor="fev-policy-loc">Policy Document Location Hint</label>
                      <input
                        id="fev-policy-loc"
                        type="text"
                        className="fev-input"
                        placeholder="e.g. Printed copy in blue emergency binder"
                        value={policyLocHint}
                        onChange={(e) => setPolicyLocHint(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="fev-btn" style={{ marginTop: '0.5rem' }}>
                      Add Policy Reference
                    </button>

                    <ul className="fev-list" data-testid="fev-policies-list">
                      {profile.policyReferences.map((p) => (
                        <li key={p.id} className="fev-list-item">
                          <div>
                            <strong>{p.providerName}</strong> ({p.policyType}): {p.referenceHint} —{' '}
                            {p.storageLocationHint}
                          </div>
                          <button
                            type="button"
                            className="fev-btn"
                            onClick={() =>
                              setProfile((prev) => ({
                                ...prev,
                                policyReferences: prev.policyReferences.filter((x) => x.id !== p.id),
                              }))
                            }
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  </form>
                </div>

                <form className="fev-card" onSubmit={handleAddDocHint}>
                  <h3>3. Document-Location Hints (Zero Passport Scans Stored)</h3>
                  <div className="fev-form-grid">
                    <div className="fev-form-field">
                      <label htmlFor="fev-doc-cat">Document Category</label>
                      <select
                        id="fev-doc-cat"
                        className="fev-select"
                        value={docCategory}
                        onChange={(e) => setDocCategory(e.target.value)}
                      >
                        {Object.values(DOCUMENT_HINT_CATEGORIES).map((dc) => (
                          <option key={dc} value={dc}>
                            {dc}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="fev-form-field">
                      <label htmlFor="fev-doc-loc">Physical or DigiLocker Location Hint</label>
                      <input
                        id="fev-doc-loc"
                        type="text"
                        className="fev-input"
                        placeholder="e.g. Steel almirah top drawer + DigiLocker family folder"
                        value={docLocHint}
                        onChange={(e) => setDocLocHint(e.target.value)}
                      />
                    </div>
                    <div className="fev-form-field">
                      <label htmlFor="fev-doc-custodian">Trusted Custodian Role</label>
                      <input
                        id="fev-doc-custodian"
                        type="text"
                        className="fev-input"
                        placeholder="e.g. Father / Spouse"
                        value={docCustodian}
                        onChange={(e) => setDocCustodian(e.target.value)}
                      />
                    </div>
                    <div className="fev-form-field">
                      <label htmlFor="fev-doc-note">Backup Note (optional)</label>
                      <input
                        id="fev-doc-note"
                        type="text"
                        className="fev-input"
                        placeholder="e.g. Notarised copy attested for emergency ID"
                        value={docBackupNote}
                        onChange={(e) => setDocBackupNote(e.target.value)}
                      />
                    </div>
                  </div>
                  <button type="submit" className="fev-btn">
                    Add Document-Location Hint
                  </button>

                  <ul className="fev-list" data-testid="fev-doc-hints-list">
                    {profile.documentLocationHints.map((d) => (
                      <li key={d.id} className="fev-list-item">
                        <div>
                          <strong>{d.documentCategory}</strong>: {d.physicalOrDigitalLocationHint} (Custodian:{' '}
                          {d.custodianRole})
                        </div>
                        <button
                          type="button"
                          className="fev-btn"
                          onClick={() =>
                            setProfile((prev) => ({
                              ...prev,
                              documentLocationHints: prev.documentLocationHints.filter(
                                (x) => x.id !== d.id
                              ),
                            }))
                          }
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                </form>

                <div className="fev-card">
                  <h3>4. Emergency Readiness Checklist (Save & Resume)</h3>
                  <ul className="fev-list">
                    {routed.checklist.map((item) => (
                      <li key={item.id} className="fev-list-item">
                        <label className="fev-checkbox-inline" htmlFor={`fev-chk-${item.id}`}>
                          <input
                            id={`fev-chk-${item.id}`}
                            type="checkbox"
                            checked={Boolean(profile.checklistProgress?.[item.id])}
                            onChange={() => handleToggleChecklist(item.id)}
                          />
                          <span>{item.text}</span>
                        </label>
                        {item.sourceUrl && (
                          <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                            Official source ({item.lastVerifiedAt})
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </section>
        )}

        {activeTab === 'rules' && (
          <section id="fev-panel-rules" role="tabpanel" aria-labelledby="fev-tab-rules">
            <div className="fev-card">
              <h2>
                {routed.country.nativeNames?.[routed.language.resolvedLanguageCode] ||
                  routed.country.name}
              </h2>
              <p>{routed.country.missionGuidance}</p>
              <p>{routed.country.portalDisclaimer}</p>
            </div>

            <div data-testid="vault-layer-indian">
              <h2>Layer 1: Indian Authority & Consular Mission Rules</h2>
              {routed.layers[RULE_LAYERS.INDIAN_AUTHORITY].map((rule) =>
                renderRuleCard(rule, copy, lowBandwidthMode)
              )}
            </div>

            <div data-testid="vault-layer-destination">
              <h2>Layer 2: Destination-Country Government Rules</h2>
              {routed.layers[RULE_LAYERS.DESTINATION_GOVERNMENT].length === 0 ? (
                <div className="fev-alert fev-alert--warn">
                  No destination-country government rules are mapped for this selection. Refer to
                  official MEA / Indian Mission portals directly.
                </div>
              ) : (
                routed.layers[RULE_LAYERS.DESTINATION_GOVERNMENT].map((rule) =>
                  renderRuleCard(rule, copy, lowBandwidthMode)
                )
              )}
            </div>

            <div data-testid="vault-layer-third-party">
              <h2>Layer 3: Third-Party Provider Policies (Commercial Logistics / Insurance)</h2>
              {routed.layers[RULE_LAYERS.THIRD_PARTY_PROVIDER].map((rule) =>
                renderRuleCard(rule, copy, lowBandwidthMode)
              )}
            </div>

            {plainLanguageMode && (
              <div className="fev-card">
                <h2>Plain-Language Consular & Vault Glossary</h2>
                <ul className="fev-list">
                  {routed.glossary.map((g) => (
                    <li key={g.term} className="fev-list-item">
                      <div>
                        <strong>{g.term}:</strong> {g.definition}
                      </div>
                      {g.sourceUrl && (
                        <a href={g.sourceUrl} target="_blank" rel="noopener noreferrer">
                          Primary source
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {activeTab === 'sharing' && (
          <section id="fev-panel-sharing" role="tabpanel" aria-labelledby="fev-tab-sharing">
            <form className="fev-card" onSubmit={handleIssueShareGrant}>
              <h2>Issue Revocable, Time-Bounded Family Emergency Share Grant</h2>
              <p>
                Grants remain disabled unless you opt in to family sharing and explicitly select
                which scopes to expose. Grants expire automatically and can be revoked immediately.
              </p>

              <div className="fev-form-grid">
                <div className="fev-form-field">
                  <label htmlFor="fev-share-recipient">Trusted Family Recipient Label</label>
                  <input
                    id="fev-share-recipient"
                    type="text"
                    className="fev-input"
                    placeholder="e.g. Parents — Bengaluru"
                    value={shareRecipient}
                    onChange={(e) => setShareRecipient(e.target.value)}
                  />
                </div>
                <div className="fev-form-field">
                  <label htmlFor="fev-share-expiry">Access Expiry Window</label>
                  <select
                    id="fev-share-expiry"
                    className="fev-select"
                    value={shareExpiryHours}
                    onChange={(e) => setShareExpiryHours(Number(e.target.value))}
                  >
                    {SHARE_EXPIRY_PRESETS.map((p) => (
                      <option key={p.hours} value={p.hours}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <fieldset className="fev-card" style={{ marginBottom: '0.75rem' }}>
                <legend>Permitted Emergency Brief Scopes</legend>
                <div className="fev-actions-row">
                  {Object.values(SHARE_SCOPES).map((scopeKey) => (
                    <label key={scopeKey} className="fev-checkbox-inline" htmlFor={`fev-scope-${scopeKey}`}>
                      <input
                        id={`fev-scope-${scopeKey}`}
                        type="checkbox"
                        checked={shareScopes.includes(scopeKey)}
                        onChange={(e) =>
                          setShareScopes((prev) =>
                            e.target.checked
                              ? [...prev, scopeKey]
                              : prev.filter((s) => s !== scopeKey)
                          )
                        }
                      />
                      <span>{scopeKey}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <button
                type="submit"
                className="fev-btn fev-btn--primary"
                data-testid="fev-issue-share-btn"
                disabled={isWorking || isLocked}
              >
                Create Scoped Family Share Grant
              </button>
            </form>

            <div className="fev-card">
              <h3>Issued Family Share Grants</h3>
              {(profile.shareGrants || []).length === 0 ? (
                <p>No family share grants created yet.</p>
              ) : (
                <ul className="fev-list" data-testid="fev-share-grants-list">
                  {profile.shareGrants.map((g) => (
                    <li key={g.grantId} className="fev-list-item">
                      <div>
                        <strong>{g.recipientLabel}</strong> • <code>{g.grantId}</code> • Status:{' '}
                        <strong>{g.status}</strong> • Expires: {g.expiresAt} • Scopes:{' '}
                        {g.allowedScopes.join(', ')} • Views: {g.accessCount}
                      </div>
                      <div className="fev-actions-row" style={{ marginTop: 0 }}>
                        <button
                          type="button"
                          className="fev-btn"
                          onClick={() => handlePreviewShareBrief(g.grantId)}
                          disabled={isWorking || isLocked}
                        >
                          Generate Family Brief
                        </button>
                        {g.status === 'ACTIVE' && (
                          <button
                            type="button"
                            className="fev-btn fev-btn--danger"
                            onClick={() => handleRevokeShareGrant(g.grantId)}
                            disabled={isWorking || isLocked}
                          >
                            Revoke Access
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {activeBrief && (
              <div className="fev-card" data-testid="fev-active-brief">
                <h3>Scoped Family Emergency Brief ({activeBrief.recipientLabel})</h3>
                <pre className="fev-pre">{JSON.stringify(activeBrief, null, 2)}</pre>
              </div>
            )}

            <div className="fev-card">
              <h3>Sanitized Local Vault Access Logs</h3>
              <p>
                Access logs track local lock/unlock, save, export, brief generation, and revocation
                events without ever recording passphrases, contact hints, or sensitive identifiers.
              </p>
              {accessLogs.length === 0 ? (
                <p>No vault access events recorded yet.</p>
              ) : (
                <ul className="fev-list" data-testid="fev-access-logs-list">
                  {accessLogs.map((log) => (
                    <li key={log.id} className="fev-list-item">
                      <div>
                        <strong>{log.action}</strong> ({log.outcome}) — {log.summary}
                      </div>
                      <span>{log.timestamp}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {activeTab === 'sources' && (
          <section id="fev-panel-sources" role="tabpanel" aria-labelledby="fev-tab-sources">
            <div className="fev-card">
              <h2>Official Source Registry, Version History & Reviewer Notes</h2>
              {sourcesList.map((src) => (
                <article key={src.id} className="fev-card">
                  <div className="fev-card-header">
                    <h3>{src.title}</h3>
                    <span className="fev-badge fev-badge--info">
                      v{src.version} • {src.reviewerStatus}
                    </span>
                  </div>
                  <p>
                    <strong>Canonical URL:</strong>{' '}
                    <a href={src.canonicalUrl} target="_blank" rel="noopener noreferrer">
                      {src.canonicalUrl}
                    </a>{' '}
                    | <strong>Effective:</strong> {src.effectiveDate} |{' '}
                    <strong>Last Verified:</strong> {src.lastVerifiedAt} |{' '}
                    <strong>Link Health:</strong> {src.linkHealth}
                  </p>
                  <div>
                    <strong>Version History:</strong>
                    <ul>
                      {(src.versionHistory || []).map((v) => (
                        <li key={`${src.id}-${v.version}`}>
                          v{v.version} ({v.effectiveDate}, {v.reviewerStatus}): {v.changeSummary}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <strong>Reviewer Notes:</strong>
                    <ul>
                      {(src.reviewerNotes || []).map((n, i) => (
                        <li key={`${src.id}-note-${i}`}>
                          [{n.reviewedAt} • {n.authorRole}] {n.note}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>

            <div className="fev-grid-2">
              <form className="fev-card" onSubmit={handleSubmitSourceFlag}>
                <h3>Flag Stale or Changed Official Source</h3>
                <div className="fev-form-field">
                  <label htmlFor="fev-flag-source">Source</label>
                  <select
                    id="fev-flag-source"
                    className="fev-select"
                    value={flagSourceId}
                    onChange={(e) => setFlagSourceId(e.target.value)}
                  >
                    {sourcesList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="fev-form-field">
                  <label htmlFor="fev-flag-summary">Issue / Circular Observation (no PII)</label>
                  <textarea
                    id="fev-flag-summary"
                    className="fev-textarea"
                    rows={2}
                    value={flagSummary}
                    onChange={(e) => setFlagSummary(e.target.value)}
                  />
                </div>
                <button type="submit" className="fev-btn">
                  Submit to Review Queue
                </button>
              </form>

              <div className="fev-card">
                <h3>Human Reviewer Verification Queue</h3>
                <div className="fev-form-grid">
                  <div className="fev-form-field">
                    <label htmlFor="fev-reviewer-role">Reviewer Role</label>
                    <select
                      id="fev-reviewer-role"
                      className="fev-select"
                      value={reviewerRole}
                      onChange={(e) => setReviewerRole(e.target.value)}
                    >
                      {ALLOWED_REVIEWER_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="fev-form-field">
                    <label htmlFor="fev-review-rationale">Review Rationale (min 8 chars)</label>
                    <input
                      id="fev-review-rationale"
                      type="text"
                      className="fev-input"
                      value={reviewRationale}
                      onChange={(e) => setReviewRationale(e.target.value)}
                    />
                  </div>
                </div>

                <ul className="fev-list">
                  {reviewQueue.map((item) => (
                    <li key={item.id} className="fev-list-item">
                      <div>
                        <strong>{item.sourceId}</strong> [{item.status}] — {item.summary}
                      </div>
                      {item.status === REVIEW_QUEUE_STATUS.PENDING && (
                        <div className="fev-actions-row" style={{ marginTop: 0 }}>
                          <button
                            type="button"
                            className="fev-btn fev-btn--primary"
                            onClick={() =>
                              handleReviewDecision(item.id, REVIEW_QUEUE_STATUS.APPROVED)
                            }
                          >
                            Approve & Verify
                          </button>
                          <button
                            type="button"
                            className="fev-btn fev-btn--danger"
                            onClick={() =>
                              handleReviewDecision(item.id, REVIEW_QUEUE_STATUS.REJECTED)
                            }
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {printablePreview && (
          <section className="fev-card" aria-label="Printable emergency brief preview">
            <h2>Printable Emergency Checklist & Brief</h2>
            <pre className="fev-pre" data-testid="fev-printable-preview">
              {printablePreview}
            </pre>
          </section>
        )}
      </div>
    </main>
  );
}
