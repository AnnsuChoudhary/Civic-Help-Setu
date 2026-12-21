// Checklist Component
// Displays the medicine compliance checklist based on rule matching results.
import React from 'react'
import { generateChecklist } from '../../../../utils/route-engine'

/**
 * ChecklistComponent - Displays the compliance checklist
 * Props: ruleMatchingResult - result from matchRules(), onRuleToggle - callback for rule interactions
 */
export function ChecklistComponent({ ruleMatchingResult, onRuleToggle }) {
  const checklist = generateChecklist({ ruleMatchingResult })

  const toggleRuleStatus = (ruleId, newStatus) => {
    if (onRuleToggle) {
      onRuleToggle(ruleId, newStatus)
    }
  }

  return (
    <div
      className="checklist"
      aria-label="Medicine compliance checklist"
    >
      <h2>Medicine Compliance Checklist</h2>

      {checklist.title && <h3>{checklist.title}</h3>}

      <p className="disclaimer">
        {checklist.disclaimer || 'This checklist is for guidance only and does not constitute a legal customs declaration.'}
      </p>

      <div className="summary-bar">
        <div className="summary-item">
          <span>Total Rules:</span>
          <span>{checklist.summary.totalApplicable || 0}</span>
        </div>
        <div className="summary-item">
          <span>Satisfied:</span>
          <span>{checklist.summary.totalSatisfied || 0}</span>
        </div>
        <div className="summary-item">
          <span>Flagged:</span>
          <span>{checklist.summary.totalFlagged || 0}</span>
        </div>
        <div className="summary-item">
          <span>Conflicting:</span>
          <span>{checklist.summary.totalConflicting || 0}</span>
        </div>
        <div className={`summary-item status-${checklist.summary.overallStatus}`}>
          <span>Status:</span>
          <span>{checklist.summary.overallStatus}</span>
        </div>
      </div>

      {checklist.checklistItems && checklist.checklistItems.length > 0 ? (
        checklist.checklistItems.map((section, si) => (
          <div
            key={si}
            className="checklist-section"
            aria-labelledby=`section-title-${si}`
          >
            <h3 id={`section-title-${si}`}>{section.section || 'Section'}</h3>
            <ul className="checklist-items">
              {section.items && section.items.length > 0 ? (
                section.items.map((item, ii) => (
                  <li
                    key={ii}
                    className="checklist-item"
                    aria-label={item.rule}
                  >
                    <span className="rule-text">{item.rule}</span>
                    {item.status === 'conflicting' && (
                      <span className="status conflicting">
                        ⚠️ Conflicting
                      </span>
                    )}
                    {item.status === 'flagged' && (
                      <span className="status flagged">
                        ⚠️ Flagged
                      </span>
                    )}
                    {item.status === 'satisfied' && (
                      <span className="status satisfied">
                        ✅ Satisfied
                      </span>
                    )}
                    {item.note && (
                      <span className="note">{item.note}</span>
                    )}
                  </li>
                ))
              ) : (
                ''
              )}
            </ul>
          </div>
        ))
      ) : (
        ''
      )}

      {checklist.importantNotes && checklist.importantNotes.length > 0 ? (
        <div className="important-notes">
          <h3>Important Notes</h3>
          <ul>
            {checklist.importantNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      ) : (
        ''
      )}

      <div className="checklist-actions">
        <button
          className="btn-print"
          onClick={() => window.print()}
          aria-label="Print Checklist"
        >
          Print Checklist
        </button>
        <button
          className="btn-export"
          onClick={() => {
            const {
              ruleMatchingResult: { need, journeySegment, airlineIataCode },
            } = checklist
            const {
              ruleMatchingResult: {
                need: n,
                journeySegment: js,
                airlineIataCode: aic,
              },
            } = checklist
            exportItinerary({
              ruleMatchingResult: {
                need: n || {},
                journeySegment: js || { origin: { name: 'India' }, destination: { name: 'Unknown' }, carrier: { name: 'Unknown' } },
                airlineIataCode,
              },
              format: 'text',
            })
          }}
          aria-label="Export Itinerary"
        >
          Export Itinerary
        </button>
      </div>
    </div>
  )
}