import { useState } from 'react';
import './ServiceUsefulnessPrompt.css';
import { CheckCircle2, MessageSquare, ThumbsDown, ThumbsUp, X } from 'lucide-react';

/**
 * Optional, dismissible usefulness prompt shown after the service guide.
 * Feedback is kept in this component's state only; no submission is implied.
 */
export default function ServiceUsefulnessPrompt({ serviceId, onFeedback }) {
  const [choice, setChoice] = useState('');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const submit = () => {
    if (!choice) return;
    onFeedback?.({
      serviceId,
      helpful: choice === 'yes',
      note: note.trim(),
    });
    setSubmitted(true);
  };

  return (
    <section
      className="service-usefulness-prompt"
      aria-labelledby="service-usefulness-title"
    >
      <div className="service-usefulness-prompt__top">
        <div className="service-usefulness-prompt__intro">
          <MessageSquare size={18} aria-hidden="true" />
          <div>
            <h3 id="service-usefulness-title">Was this service guide useful?</h3>
            <p>Your optional feedback can help improve the clarity of this page.</p>
          </div>
        </div>
        <button
          type="button"
          className="service-usefulness-prompt__dismiss"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss usefulness question"
        >
          <X size={17} aria-hidden="true" />
        </button>
      </div>

      {submitted ? (
        <p className="service-usefulness-prompt__thanks" role="status">
          <CheckCircle2 size={17} aria-hidden="true" />
          Thank you for sharing your feedback.
        </p>
      ) : (
        <>
          <div className="service-usefulness-prompt__choices" role="group" aria-label="Was this guide useful?">
            <button
              type="button"
              aria-pressed={choice === 'yes'}
              className={choice === 'yes' ? 'is-selected' : ''}
              onClick={() => setChoice('yes')}
            >
              <ThumbsUp size={16} aria-hidden="true" /> Yes, it helped
            </button>
            <button
              type="button"
              aria-pressed={choice === 'no'}
              className={choice === 'no' ? 'is-selected' : ''}
              onClick={() => setChoice('no')}
            >
              <ThumbsDown size={16} aria-hidden="true" /> Not yet
            </button>
          </div>
          {choice === 'no' && (
            <label className="service-usefulness-prompt__note">
              What was missing? (optional)
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={2}
                maxLength={500}
                placeholder="For example, eligibility details or clearer application steps"
              />
            </label>
          )}
          <button
            type="button"
            className="btn btn-primary service-usefulness-prompt__submit"
            disabled={!choice}
            onClick={submit}
          >
            Send feedback
          </button>
          <p className="service-usefulness-prompt__privacy">
            This prompt is optional. Do not include personal or sensitive information.
          </p>
        </>
      )}
    </section>
  );
}
