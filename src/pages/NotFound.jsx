import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

const RECOVERY_DESTINATIONS = [
  {
    to: '/services',
    title: 'Browse civic services',
    description: 'Search guides by service, department or category.',
    action: 'Open the service directory'
  },
  {
    to: '/nearby',
    title: 'Find nearby centres',
    description: 'Explore public-service offices and available facilities.',
    action: 'Find a service centre'
  },
  {
    to: '/eligibility',
    title: 'Check indicative eligibility',
    description: 'Review general guidance and verify conditions with the authority.',
    action: 'Open eligibility guidance'
  },
  {
    to: '/assistant',
    title: 'Ask the civic assistant',
    description: 'Get help finding the right guide to continue.',
    action: 'Open the assistant'
  },
  {
    to: '/track',
    title: 'Track an application',
    description: 'Return to the application journey and available status guidance.',
    action: 'Open application tracking'
  },
  {
    to: '/',
    title: 'Return to the home page',
    description: 'Start again with the main civic service discovery page.',
    action: 'Go to home'
  }
];

const NotFound = () => {
  const { t } = useLanguage();
  const headingRef = useRef(null);
  const navigate = useNavigate();
  const canReturn = typeof window !== 'undefined' && window.history.length > 1;

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const handleGoBack = () => {
    if (canReturn) {
      navigate(-1);
      return;
    }
    navigate('/services');
  };

  return (
    <section
      className="container pt-20 pb-24"
      aria-labelledby="not-found-title"
      aria-describedby="not-found-message"
      style={{ textAlign: 'center', maxWidth: '52rem' }}
    >
      <p
        style={{
          fontSize: '4rem',
          fontWeight: 700,
          color: 'var(--accent-main)',
          margin: 0
        }}
        aria-hidden="true"
      >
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

      <p
        id="not-found-message"
        className="mb-4"
        style={{ color: 'var(--text-secondary)' }}
      >
        {t('notFound.message')}
      </p>

      <p className="mb-8" style={{ color: 'var(--text-secondary)' }}>
        An old bookmark, moved guide or mistyped address may lead here.
        Choose a destination below to continue without losing your way.
      </p>

      <nav
        aria-label="Suggested civic destinations"
        className="mb-8 grid gap-3 text-left sm:grid-cols-2"
      >
        {RECOVERY_DESTINATIONS.map((destination) => (
          <Link
            key={destination.to}
            to={destination.to}
            className="rounded-xl border border-slate-200 p-4 no-underline transition hover:border-blue-400 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <strong className="block text-slate-900">
              {destination.title}
            </strong>
            <span className="mt-1 block text-sm text-slate-600">
              {destination.description}
            </span>
            <span className="mt-3 inline-flex text-xs font-semibold text-blue-700">
              {destination.action}
            </span>
          </Link>
        ))}
      </nav>

      <div
        className="flex flex-wrap justify-center gap-3"
        aria-label="Page recovery actions"
      >
        <Link to="/" className="btn btn-primary">
          {t('notFound.home')}
        </Link>
        <Link to="/services" className="btn">
          {t('notFound.services')}
        </Link>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleGoBack}
        >
          Return to previous page
        </button>
      </div>

      <p className="mt-6 text-xs text-slate-500">
        If you followed an old bookmark, use the service directory to locate
        the current guide. This page does not change an application or saved work.
      </p>
    </section>
  );
};

export default NotFound;
