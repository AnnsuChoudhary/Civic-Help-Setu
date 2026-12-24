import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

const NotFound = () => {
  const { t } = useLanguage();
  const headingRef = useRef(null);
  const navigate = useNavigate();
  const canReturn = typeof window !== 'undefined' && window.history.length > 1;

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section
      className="container pt-20 pb-24"
      aria-labelledby="not-found-title"
      aria-describedby="not-found-message"
      style={{ textAlign: 'center', maxWidth: '40rem' }}
    >
      <p style={{ fontSize: '4rem', fontWeight: 700, color: 'var(--accent-main)', margin: 0 }} aria-hidden="true">
        404
      </p>
      <h1
        id="not-found-title"
        ref={headingRef}
        tabIndex={-1}
        className="text-4xl font-bold mb-4"
      >
        {t('notFound.title')}
      </h1>
      <p id="not-found-message" className="mb-8" style={{ color: 'var(--text-secondary)' }}>
        {t('notFound.message')}
      </p>
      <p className="mb-6" style={{ color: 'var(--text-secondary)' }}>An old bookmark or mistyped address may lead here. Choose one of the destinations below to continue.</p>
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to="/" className="btn btn-primary">{t('notFound.home')}</Link>
        <Link to="/services" className="btn">{t('notFound.services')}</Link>
      </div>
      <nav aria-label="Suggested civic destinations" className="mb-8 grid gap-3 text-left sm:grid-cols-2">
        <Link to="/services" className="rounded-xl border border-slate-200 p-4 no-underline"><strong className="block">Browse civic services</strong><span className="mt-1 block text-sm">Search guides by service, department or category.</span></Link>
        <Link to="/nearby" className="rounded-xl border border-slate-200 p-4 no-underline"><strong className="block">Find nearby centres</strong><span className="mt-1 block text-sm">Explore offices and public-service locations.</span></Link>
        <Link to="/eligibility" className="rounded-xl border border-slate-200 p-4 no-underline"><strong className="block">Check indicative eligibility</strong><span className="mt-1 block text-sm">Review guidance and verify conditions with the authority.</span></Link>
        <Link to="/assistant" className="rounded-xl border border-slate-200 p-4 no-underline"><strong className="block">Ask the civic assistant</strong><span className="mt-1 block text-sm">Get help finding the right guide to continue.</span></Link>
      </nav>
      {canReturn && <button type="button" className="btn btn-secondary mt-4" onClick={() => navigate(-1)}>Return to previous page</button>}
      <p className="mt-6 text-xs text-slate-500">If you followed an old bookmark, use the service directory to locate the current guide. This page does not change an application or saved work.</p>
    </section>
  );
};

export default NotFound;
