import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

const NotFound = () => {
  const { t } = useLanguage();
  const headingRef = useRef(null);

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
    </section>
  );
};

export default NotFound;
