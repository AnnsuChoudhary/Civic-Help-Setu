import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronRight } from 'lucide-react';
import { FARE_REVISION_GLOSSARY } from '../../data/fareRevisionRecords';

export default function ContextualGlossaryPanel({ title = 'Contextual Plain-Language Glossary' }) {
  const [openIds, setOpenIds] = useState(() => new Set([FARE_REVISION_GLOSSARY[0]?.id]));

  const toggleTerm = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section className="fre-panel" aria-labelledby="fre-glossary-heading">
      <div className="fre-panel-header">
        <h3 id="fre-glossary-heading" className="fre-panel-title-inline">
          <BookOpen size={18} aria-hidden="true" />
          <span>{title}</span>
        </h3>
      </div>
      <div className="fre-glossary-list">
        {FARE_REVISION_GLOSSARY.map((item) => {
          const isOpen = openIds.has(item.id);
          return (
            <div key={item.id} className="fre-glossary-item">
              <button
                type="button"
                className="fre-glossary-trigger"
                aria-expanded={isOpen}
                aria-controls={`glossary-body-${item.id}`}
                onClick={() => toggleTerm(item.id)}
              >
                {isOpen ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
                <span>{item.term}</span>
              </button>
              {isOpen && (
                <div id={`glossary-body-${item.id}`} className="fre-glossary-body">
                  <p>
                    <strong>Plain meaning:</strong> {item.plainMeaning}
                  </p>
                  <p>
                    <strong>Why it matters:</strong> {item.whyItMatters}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
