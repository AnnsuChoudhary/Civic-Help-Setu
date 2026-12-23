import React, { useState } from 'react';

export default function NSOC26GuideWorkflow({ guide }) {
  const workflow = guide.workflow;
  const [values, setValues] = useState({});
  const [message, setMessage] = useState('');
  const [plan, setPlan] = useState('');

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function prepare(event) {
    event.preventDefault();
    const missing = workflow.fields.filter(
      (field) => field.required && !String(values[field.name] || '').trim()
    );

    if (missing.length) {
      setMessage(
        'Complete required fields: ' +
          missing.map((field) => field.label).join(', ')
      );
      return;
    }

    const lines = [
      guide.title,
      '',
      ...workflow.fields.map(
        (field) => field.label + ': ' + (values[field.name] || 'Not provided')
      ),
      '',
      'Next steps:',
      ...workflow.nextSteps.map((step, index) => (index + 1) + '. ' + step),
      '',
      'Prepared locally only. This does not submit an application or confirm eligibility, availability or official status.'
    ];

    setPlan(lines.join('\n'));
    setMessage('Preparation plan created in this page session.');
  }

  function download() {
    const blob = new Blob([plan], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'service-preparation-plan.txt';
    link.click();
    URL.revokeObjectURL(url);
  }

  function clearForm() {
    setValues({});
    setPlan('');
    setMessage('Form cleared.');
  }

  return (
    <section className="ng-panel" aria-labelledby="ng-feature-workflow-title">
      <h2 id="ng-feature-workflow-title">{workflow.heading}</h2>
      <p className="ng-muted">{workflow.description}</p>

      <form onSubmit={prepare}>
        <div className="ng-fields">
          {workflow.fields.map((field) => (
            <label key={field.name}>
              {field.label}
              {field.required ? ' *' : ''}

              {field.type === 'select' ? (
                <select
                  required={Boolean(field.required)}
                  value={values[field.name] || ''}
                  onChange={(event) => update(field.name, event.target.value)}
                >
                  <option value="">Choose an option</option>
                  {field.options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              ) : field.type === 'textarea' ? (
                <textarea
                  required={Boolean(field.required)}
                  maxLength={600}
                  value={values[field.name] || ''}
                  onChange={(event) => update(field.name, event.target.value)}
                  placeholder={field.placeholder || ''}
                />
              ) : (
                <input
                  type={field.type || 'text'}
                  required={Boolean(field.required)}
                  maxLength={160}
                  value={values[field.name] || ''}
                  onChange={(event) => update(field.name, event.target.value)}
                  placeholder={field.placeholder || ''}
                />
              )}
            </label>
          ))}
        </div>

        <div className="ng-actions">
          <button type="submit">Prepare action plan</button>
          <button type="button" className="ng-secondary" onClick={clearForm}>
            Clear
          </button>
        </div>
      </form>

      <p className="ng-status" role="status" aria-live="polite">
        {message ||
          'Session-only preparation. Do not enter passwords, OTPs, bank credentials or unnecessary personal records.'}
      </p>

      {plan && (
        <div className="ng-workflow-result">
          <h3>Prepared action plan</h3>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{plan}</pre>
          <button type="button" onClick={download}>
            Download plan
          </button>
        </div>
      )}

      <h3>Official follow-up steps</h3>
      <ol>
        {workflow.nextSteps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}
