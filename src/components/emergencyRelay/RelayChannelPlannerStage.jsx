import { CheckCircle2, Radio, Users } from 'lucide-react';
import {
  REQUIRED_RELAY_CHANNELS,
  selectPlainOrStandard,
} from '../../services/emergencyRelayGameService.js';

export default function RelayChannelPlannerStage({
  scenario,
  channelPlan,
  channelEval,
  onToggleChannel,
  onChangeLanguage,
  onChangeAccessibility,
  onChangeTiming,
  isPlainLanguage = false,
}) {
  const cfg = scenario?.channelPlanConfig || {};
  const channels = cfg.channels || {};
  const timingWindows = cfg.timingWindows || [];
  const selectedChannels = channelPlan?.selectedChannels || [];

  return (
    <section className="erg-card" aria-labelledby="erg-channels-heading">
      <h2 id="erg-channels-heading" className="erg-section-title" tabIndex={-1}>
        {isPlainLanguage
          ? 'Stage 2: Choose Channels, Languages, and Timing'
          : 'Stage 2: Configure Multilingual & Accessible Relay Channels'}
      </h2>
      <p className="erg-muted">
        {isPlainLanguage
          ? 'Turn on SMS, voice audio, visual signs, and local volunteers so nobody in the community is left out.'
          : 'Activate SMS, audio, public signage, and community networks. Choose language variants, accessibility features, and release timing to maximize inclusive reach without sparking panic.'}
      </p>

      <div className="erg-grid-2">
        {REQUIRED_RELAY_CHANNELS.map((channelId) => {
          const chCfg = channels[channelId];
          if (!chCfg) return null;
          const isSelected = selectedChannels.includes(channelId);
          const langValue =
            channelPlan?.languageChoices?.[channelId] || chCfg.recommendedLanguages[0]?.id || '';
          const accValue =
            channelPlan?.accessibilityChoices?.[channelId] ||
            chCfg.accessibilityOptions[0]?.id ||
            '';
          const selectedLangObj =
            chCfg.recommendedLanguages.find((l) => l.id === langValue) ||
            chCfg.recommendedLanguages[0];

          return (
            <div
              key={channelId}
              className={`erg-subcard ${isSelected ? 'erg-subcard--active' : ''}`}
            >
              <label className="erg-checkbox-label" htmlFor={`chk-ch-${channelId}`}>
                <input
                  id={`chk-ch-${channelId}`}
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleChannel(channelId)}
                />
                <span>
                  <strong>
                    {selectPlainOrStandard(chCfg.label, chCfg.plainLabel, isPlainLanguage)}
                  </strong>
                  <span className="erg-block-muted">
                    {selectPlainOrStandard(
                      chCfg.description,
                      chCfg.plainDescription,
                      isPlainLanguage
                    )}
                  </span>
                </span>
              </label>

              {isSelected && (
                <div className="erg-channel-controls">
                  <div className="erg-field">
                    <label htmlFor={`lang-${channelId}`}>Language &amp; wording mix</label>
                    <select
                      id={`lang-${channelId}`}
                      className="erg-select"
                      value={langValue}
                      onChange={(e) => onChangeLanguage(channelId, e.target.value)}
                    >
                      {chCfg.recommendedLanguages.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {selectPlainOrStandard(opt.label, opt.plainLabel, isPlainLanguage)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="erg-field">
                    <label htmlFor={`acc-${channelId}`}>Accessibility adaptation</label>
                    <select
                      id={`acc-${channelId}`}
                      className="erg-select"
                      value={accValue}
                      onChange={(e) => onChangeAccessibility(channelId, e.target.value)}
                    >
                      {chCfg.accessibilityOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {selectPlainOrStandard(opt.label, opt.plainLabel, isPlainLanguage)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedLangObj?.samplePreview && (
                    <div className="erg-preview-box" aria-label={`Simulated ${channelId} preview`}>
                      <div className="erg-preview-tag">
                        <Radio size={13} aria-hidden="true" />
                        SIMULATION PREVIEW (NOT TRANSMITTED)
                      </div>
                      <p style={{ margin: '0.25rem 0 0' }}>{selectedLangObj.samplePreview}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="erg-subcard" style={{ marginTop: '1rem' }}>
        <fieldset className="erg-fieldset">
          <legend className="erg-legend">
            {isPlainLanguage
              ? 'When should you send the alerts?'
              : 'Release Timing & Verification Window'}
          </legend>
          {timingWindows.map((win) => {
            const inputId = `timing-${win.id}`;
            return (
              <label key={win.id} htmlFor={inputId} className="erg-option-label">
                <input
                  id={inputId}
                  type="radio"
                  name="relay-timing-window"
                  value={win.id}
                  checked={channelPlan?.timingId === win.id}
                  onChange={() => onChangeTiming(win.id)}
                />
                <span>
                  {selectPlainOrStandard(win.label, win.plainLabel, isPlainLanguage)}
                </span>
              </label>
            );
          })}
        </fieldset>
      </div>

      {channelEval && (
        <div
          className="erg-subcard"
          aria-live="polite"
          aria-label="Simulated audience coverage preview"
        >
          <h3 className="erg-subheading">
            <Users size={16} aria-hidden="true" />
            Simulated Community Coverage Preview
          </h3>
          <div className="erg-metrics-mini">
            <span>Reach: <strong>{channelEval.reachScore}%</strong></span>
            <span>Clarity: <strong>{channelEval.clarityScore}%</strong></span>
            <span>Timing: <strong>{channelEval.timingScore}%</strong></span>
          </div>
          <ul className="erg-audience-list">
            {channelEval.audienceCoverage.map((aud) => (
              <li key={aud.id} className="erg-audience-item">
                <span
                  className={`erg-badge ${aud.reached ? 'erg-badge--verified' : 'erg-badge--stale'}`}
                >
                  {aud.reached && <CheckCircle2 size={12} aria-hidden="true" />}
                  {aud.reached ? 'Reached' : 'At risk of gap'}
                </span>
                <span>
                  {selectPlainOrStandard(aud.label, aud.plainLabel, isPlainLanguage)} ({aud.populationSharePct}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
