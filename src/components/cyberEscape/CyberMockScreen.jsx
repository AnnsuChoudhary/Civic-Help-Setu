import {
  CheckCircle2,
  ClipboardCheck,
  Globe,
  MessageSquareWarning,
  PhoneCall,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { resolveTextVariant } from '../../data/cyberSafetySchema';

const KIND_META = {
  mock_sms: {
    badge: 'MOCK SMS SCREEN',
    Icon: MessageSquareWarning,
  },
  mock_portal: {
    badge: 'MOCK PORTAL BROWSER',
    Icon: Globe,
  },
  mock_call_transcript: {
    badge: 'MOCK CALL TRANSCRIPT',
    Icon: PhoneCall,
  },
  mock_chat: {
    badge: 'MOCK MESSAGE / EMAIL',
    Icon: ShieldAlert,
  },
  mock_report_checklist: {
    badge: 'MOCK SECURITY LOG',
    Icon: ClipboardCheck,
  },
};

/**
 * Renders read-only fictional mock screens for inspection.
 * Never renders real password, OTP, Aadhaar, or bank input fields.
 */
export default function CyberMockScreen({
  mockScreen,
  inspectedClueIds = [],
  onInspectClue,
  isPlainLanguage = false,
  t = (_k, fb) => fb,
}) {
  if (!mockScreen) return null;
  const meta = KIND_META[mockScreen.kind] || KIND_META.mock_sms;
  const KindIcon = meta.Icon;

  return (
    <section
      className="cse-mock-screen"
      aria-label={resolveTextVariant(mockScreen.title, isPlainLanguage, t)}
    >
      <div className="cse-mock-screen__topbar">
        <span className="cse-pill cse-pill--accent">
          <KindIcon size={14} aria-hidden="true" />
          <span>{meta.badge}</span>
        </span>
        <span className="cse-mock-screen__safety">
          {t(
            'cyberEscape.mockScreenSafetyTag',
            'Synthetic Display Only • No Credentials Collected'
          )}
        </span>
      </div>

      <h3 className="cse-mock-screen__title">
        {resolveTextVariant(mockScreen.title, isPlainLanguage, t)}
      </h3>
      <div className="cse-mock-screen__headerline">{mockScreen.headerLine}</div>

      <div className="cse-mock-screen__body">
        {(mockScreen.lines || []).map((line, index) => (
          <p key={`${mockScreen.id}-line-${index}`} className="cse-mock-screen__line">
            {resolveTextVariant(line, isPlainLanguage, t)}
          </p>
        ))}
      </div>

      {Array.isArray(mockScreen.clues) && mockScreen.clues.length > 0 && (
        <div className="cse-clues-box">
          <div className="cse-clues-heading">
            <Search size={15} aria-hidden="true" />
            <span>
              {t(
                'cyberEscape.inspectCluesHeading',
                'Inspect Red-Flag Clues on This Mock Screen (Optional)'
              )}
            </span>
          </div>
          <div className="cse-clues-list">
            {mockScreen.clues.map((clue) => {
              const isInspected = inspectedClueIds.includes(clue.id);
              return (
                <div key={clue.id} className="cse-clue-item">
                  <button
                    type="button"
                    className={`cse-clue-btn ${isInspected ? 'cse-clue-btn--active' : ''}`}
                    aria-pressed={isInspected}
                    onClick={() => onInspectClue?.(clue.id)}
                  >
                    {isInspected && <CheckCircle2 size={14} aria-hidden="true" />}
                    <span>{resolveTextVariant(clue.label, isPlainLanguage, t)}</span>
                  </button>
                  {isInspected && (
                    <p className="cse-clue-finding" role="status">
                      {resolveTextVariant(clue.finding, isPlainLanguage, t)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
